defmodule Juegamuchachon.Rooms.Snapshot do
  @moduledoc "A bounded room read; no admission, lease, clock or financial commands."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Clock, Repo, Rooms}
  alias Juegamuchachon.Games.Integration
  alias Juegamuchachon.Rooms.{Connection, Match, Participation, Room, Settings}
  alias Juegamuchachon.Wallets.Wallet

  @terms ~w(game_key game_release rules_version fee_version duration_seconds min_players max_players entry_minor fee_basis_points start_after_seconds)a
  @member_states ~w(waiting running finished refunded)

  def read(token, room_id, expected) do
    with true <- Rooms.enabled?(),
         {:ok, _} <- Ecto.UUID.cast(room_id),
         {:ok, identity} <- session(token) do
      Repo.transact(fn ->
        # Commands/policy already take this gate exclusively before account,
        # wallet and room locks. A shared read holds their coherent committed state
        # without invoking reconciliation or taking a financial write lock.
        if Repo.one(from s in Settings, where: s.id == 1, lock: "FOR SHARE") do
          Repo.one(
            from u in Accounts.User, where: u.id == ^identity.user.id, lock: "FOR KEY SHARE"
          )

          Repo.one(
            from t in Accounts.UserToken, where: t.id == ^identity.token_id, lock: "FOR KEY SHARE"
          )

          with {:ok, fresh} <- session(token),
               %Room{} = room <- Repo.get(Room, room_id),
               true <- Integration.enabled?(room) do
            snapshot(room, fresh.user, expected)
          else
            nil -> {:error, :not_found}
            false -> {:error, :not_found}
            error -> error
          end
        else
          {:error, :invalid_state}
        end
      end)
    else
      false -> {:error, :not_found}
      :error -> {:error, :invalid_request}
      error -> error
    end
  rescue
    _ in [DBConnection.ConnectionError, Postgrex.Error] -> {:error, :temporarily_unavailable}
  end

  defp snapshot(room, user, expected) do
    user_id = user.id
    cutoff = Clock.utc_now()
    match = Repo.get_by(Match, room_id: room.id)

    members =
      Repo.all(
        from p in Participation,
          join: u in Accounts.User,
          on: u.id == p.user_id,
          where: p.room_id == ^room.id and p.status in @member_states,
          order_by: p.user_id,
          limit: 13,
          select: {p, u.username}
      )

    connected = connected_members(room.id, cutoff)
    own = Enum.find_value(members, fn {p, _} -> if p.user_id == user_id, do: p end)

    retained =
      Enum.filter(members, fn {p, _} ->
        if room.status == "waiting" do
          p.status == "waiting" and
            if(p.connected_once,
              do: MapSet.member?(connected, p.id),
              else: DateTime.after?(p.connect_by, cutoff)
            )
        else
          match && p.match_id == match.id
        end
      end)

    cond do
      own && not Accounts.User.username_complete?(user) ->
        {:error, :ineligible}

      length(members) > room.max_players ->
        {:error, :invalid_state}

      true ->
        access = access(own, retained, expected)

        rows =
          Enum.map(retained, fn {p, name} ->
            %{
              row_key: opaque({:row, room.id, p.id}),
              name: name || "Jugador",
              is_self: p.user_id == user_id,
              connected: MapSet.member?(connected, p.id),
              ready: if(room.status == "waiting", do: p.ready)
            }
          end)

        counts = %{
          occupied: length(rows),
          connected: Enum.count(rows, & &1.connected),
          ready: Enum.count(rows, &(&1.ready == true))
        }

        roster =
          if access == :admitted do
            content = %{
              version: 1,
              scope: opaque({:scope, room.id, own.id}),
              phase: room.status,
              own_state: own.status,
              connect_by:
                if(own.status == "waiting" and not own.connected_once, do: own.connect_by),
              rows: rows,
              counts: counts,
              terms: Map.take(room, @terms),
              deadline: room.countdown_deadline,
              completeness: "complete"
            }

            Map.merge(content, %{
              revision: opaque({:revision, content}),
              cutoff_at: cutoff,
              read_at: Clock.utc_now()
            })
          end

        {:ok,
         %{
           room: room,
           quote_id: room.id,
           wallet: Repo.get(Wallet, user_id) || %Wallet{user_id: user_id},
           participation: own,
           current_participation:
             Repo.one(
               from p in Participation,
                 where: p.user_id == ^user_id and p.status in ["waiting", "running"]
             ),
           occupancy: counts.occupied,
           connected_count: counts.connected,
           ready_count: counts.ready,
           roster_size: if(match, do: length(rows), else: 0),
           match: match,
           roster: roster,
           roster_access: access,
           availability: Rooms.availability(room.game_key)
         }}
    end
  end

  defp access(own, retained, expected) do
    cond do
      expected != :any and (own && own.id) != expected -> :obsolete
      is_nil(own) -> :outside
      not Enum.any?(retained, fn {p, _} -> p.id == own.id end) -> :expired
      true -> :admitted
    end
  end

  defp connected_members(room_id, cutoff) do
    Repo.all(
      from c in Connection,
        join: p in Participation,
        on: p.id == c.participation_id,
        join: t in Accounts.UserToken,
        on: t.id == c.session_token_id,
        join: u in subquery(Accounts.User.verified_users_query()),
        on: u.id == t.user_id,
        where:
          p.room_id == ^room_id and u.id == p.user_id and
            c.expires_at > ^cutoff and t.context == "session" and
            t.inserted_at > ^DateTime.add(cutoff, -14 * 86400, :second) and
            not is_nil(u.username) and not is_nil(u.terms_accepted_at) and
            not is_nil(u.terms_version) and u.terms_version != "",
        distinct: true,
        select: p.id
    )
    |> MapSet.new()
  end

  defp session(token) when is_binary(token) and byte_size(token) == 32 do
    with {user, _} <- Accounts.get_user_by_session_token(token),
         true <- Accounts.User.eligible?(user),
         %{id: id} <- Repo.get_by(Accounts.UserToken, token: token, context: "session") do
      {:ok, %{user: user, token_id: id}}
    else
      _ -> {:error, :ineligible}
    end
  end

  defp session(_), do: {:error, :ineligible}

  # Keys are opaque within the room/admission; raw account, connection, operation
  # and participation identifiers and the private reconciliation signature stay private.
  defp opaque(value) do
    key = JuegamuchachonWeb.Endpoint.config(:secret_key_base)

    :crypto.mac(:hmac, :sha256, key, :erlang.term_to_binary(value))
    |> Base.url_encode64(padding: false)
  end
end
