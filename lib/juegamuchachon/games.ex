defmodule Juegamuchachon.Games do
  @moduledoc "Authenticated frozen-roster access and durable validated outcomes; never financial settlement."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Clock, Repo, Rooms}
  alias Juegamuchachon.Games.{Contracts, Integration}
  alias Rooms.{Match, Participation, Room}

  def authenticate(token) when is_binary(token) and byte_size(token) == 32 do
    with true <- Integration.enabled?(),
         {user, _} <- Accounts.get_user_by_session_token(token),
         true <- Accounts.User.eligible?(user),
         true <- Accounts.User.username_complete?(user),
         %Accounts.UserToken{id: id} <-
           Repo.get_by(Accounts.UserToken, token: token, context: "session") do
      {:ok, %{user_id: user.id, session_id: id}}
    else
      _ -> {:error, :unauthorized}
    end
  end

  def authenticate(_), do: {:error, :unauthorized}

  def authorize(%{user_id: user_id, session_id: session_id}, match_id) do
    with true <- Integration.enabled?(),
         {:ok, _} <- Ecto.UUID.cast(match_id),
         {%Match{} = match, %Room{} = room} <- authorization_read(user_id, session_id, match_id),
         true <- Integration.enabled?(room),
         true <- Contracts.valid?(match.contract, room) do
      {:ok, match}
    else
      _ -> {:error, :unauthorized}
    end
  end

  def authorize(_, _), do: {:error, :unauthorized}

  defp authorization_read(user, session, match) do
    Repo.one(
      from m in Match,
        join: p in Participation,
        on: p.match_id == m.id,
        join: r in Room,
        on: r.id == m.room_id,
        join: identity in subquery(eligible_session_query(user, session)),
        on: identity.user_id == p.user_id,
        where: m.id == ^match,
        select: {m, r}
    )
  end

  def valid_session?(user, session), do: Repo.exists?(eligible_session_query(user, session))

  defp eligible_session_query(user, session) do
    cutoff = DateTime.add(Clock.utc_now(), -14, :day)

    from t in Accounts.UserToken,
      join: u in subquery(Accounts.User.verified_users_query()),
      on: u.id == t.user_id,
      where:
        t.id == ^session and t.user_id == ^user and t.context == "session" and
          t.inserted_at > ^cutoff and
          not is_nil(u.terms_version) and u.terms_version != "" and
          not is_nil(u.terms_accepted_at) and
          not is_nil(u.username),
      select: %{user_id: t.user_id}
  end

  def roster(match_id),
    do:
      Repo.all(
        from p in Participation,
          where: p.match_id == ^match_id,
          order_by: p.user_id,
          select: p.user_id
      )

  @doc "Public labels for an already-authorized match; private account fields are never selected."
  def public_roster(match_id) do
    Repo.all(
      from p in Participation,
        join: u in Accounts.User,
        on: u.id == p.user_id,
        where: p.match_id == ^match_id,
        order_by: p.user_id,
        select: {u.id, u.username}
    )
    |> Map.new(fn {id, name} -> {id, name || "Jugador"} end)
  end

  @doc false
  def claim(match_id, boot) do
    Repo.transact(fn ->
      match = Repo.one(from m in Match, where: m.id == ^match_id, lock: "FOR UPDATE")

      with %Match{status: "running", runtime_boot_id: ^boot, runtime_instance_id: nil} <- match,
           true <- not is_nil(boot),
           room <- Repo.get!(Room, match.room_id),
           true <- Integration.enabled?(room),
           true <- Contracts.valid?(match.contract, room),
           roster = roster(match.id),
           true <- length(roster) in 2..12 do
        {:ok,
         Repo.update!(Ecto.Changeset.change(match, runtime_instance_id: Ecto.UUID.generate()))}
      else
        _ -> {:error, :not_launchable}
      end
    end)
  end

  @doc false
  def start_runtime(match_id, instance, %DateTime{} = started_at) do
    # The ordinary wall clock has second precision; normalize storage precision
    # without sampling a later time or changing the captured instant.
    started_at = DateTime.from_unix!(DateTime.to_unix(started_at, :microsecond), :microsecond)

    Repo.transact(fn ->
      match = Repo.one(from m in Match, where: m.id == ^match_id, lock: "FOR UPDATE")

      case match do
        %Match{status: "running", runtime_instance_id: ^instance, runtime_started_at: nil}
        when not is_nil(instance) ->
          {:ok, Repo.update!(Ecto.Changeset.change(match, runtime_started_at: started_at))}

        _ ->
          {:error, :not_launchable}
      end
    end)
  end

  @doc "Only the claimed server instance may freeze a terminal result. Replays return the saved result."
  def save_outcome(match_id, instance, outcome) do
    result =
      Repo.transact(fn ->
        match = Repo.one(from m in Match, where: m.id == ^match_id, lock: "FOR UPDATE")

        with %Match{runtime_instance_id: ^instance} <- match,
             true <- not is_nil(instance),
             room <- Repo.get!(Room, match.room_id),
             true <- Integration.enabled?(room),
             true <- Contracts.valid?(match.contract, room),
             :ok <- Contracts.validate_outcome(outcome, match.contract, roster(match.id)) do
          case match.status do
            "running" ->
              {:ok,
               Repo.update!(
                 Ecto.Changeset.change(match,
                   status: "pending_settlement",
                   outcome: outcome,
                   finished_at: finite_finish(match),
                   outcome_saved_at: Clock.utc_now()
                 )
               )}

            status when status in ["pending_settlement", "settled"] ->
              if match.outcome == outcome, do: {:ok, match}, else: {:error, :outcome_conflict}

            _ ->
              {:error, :not_running}
          end
        else
          _ -> {:error, :invalid_outcome}
        end
      end)

    if match?({:ok, %{status: "pending_settlement"}}, result),
      do: Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "match:#{match_id}", :match_updated)

    result
  end

  # This becomes a finish fact only alongside a validated terminal outcome.
  # Ordinary ticks clamp to this exact finite duration, even when persistence or
  # the scheduler runs late. A pre-upgrade runtime has no trustworthy wall pair.
  defp finite_finish(%Match{runtime_started_at: nil}), do: nil

  defp finite_finish(match),
    do: DateTime.add(match.runtime_started_at, match.contract["duration_ms"], :millisecond)

  @doc false
  def interrupted(match_id, instance) do
    Repo.update_all(
      from(m in Match,
        where: m.id == ^match_id and m.runtime_instance_id == ^instance and m.status == "running"
      ),
      set: [status: "interrupted"]
    )

    :ok
  end

  def session_topic(id) when is_integer(id) do
    secret = JuegamuchachonWeb.Endpoint.config(:secret_key_base)

    "game_sessions:" <>
      Base.url_encode64(:crypto.mac(:hmac, :sha256, secret, "game-session-v1:#{id}"),
        padding: false
      )
  end

  def disconnect_token(token) when is_binary(token) do
    case Repo.get_by(Accounts.UserToken, token: token, context: "session") do
      nil -> :ok
      row -> disconnect_session(row.id)
    end
  end

  def disconnect_token(_), do: :ok

  def disconnect_session(id),
    do: JuegamuchachonWeb.Endpoint.broadcast(session_topic(id), "disconnect", %{})

  @doc false
  def unclaimed_interrupted(id) do
    with {:ok, id} <- Ecto.UUID.cast(id) do
      Repo.update_all(
        from(m in Match,
          where: m.id == ^id and m.status == "running" and is_nil(m.runtime_instance_id)
        ),
        set: [status: "interrupted"]
      )
    end

    :ok
  end
end
