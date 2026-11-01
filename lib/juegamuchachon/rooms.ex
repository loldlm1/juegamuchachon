defmodule Juegamuchachon.Rooms do
  @moduledoc "Durable manual admission and pre-start release for the private integration contract."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Wallets, Money}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Games.InternalFixture
  alias Juegamuchachon.Rooms.{Settings, Room, Participation}
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  def enabled?, do: InternalFixture.enabled?()

  # Operator/test integration boundary, deliberately absent from public/admin HTTP.
  def configure_fixture(attrs) when is_map(attrs) do
    gated(fn ->
      Repo.transact(fn ->
        settings = lock_settings!()
        settings |> Settings.changeset(attrs) |> Repo.update()
      end)
    end)
  end

  def open_fixture_room do
    gated(fn ->
      Repo.transact(fn ->
        settings = lock_settings!()
        count = Repo.aggregate(from(r in Room, where: r.status in ["waiting", "running"]), :count)

        if count < settings.max_active_rooms,
          do: Repo.insert(struct(Room, InternalFixture.quote(settings))),
          else: {:error, :room_capacity}
      end)
    end)
  end

  def lobby(scope) do
    with :ok <- enabled(), {:ok, overview} <- eligible(scope) do
      rows =
        Repo.all(
          from r in Room,
            where: r.status in ["waiting", "running"],
            order_by: [asc: r.inserted_at, asc: r.id]
        )

      {:ok,
       %{
         rooms: Enum.map(rows, &%{room: &1, occupancy: occupancy(&1.id)}),
         wallet: overview.wallet,
         participation: active(scope.user.id),
         current_participation: active(scope.user.id)
       }}
    end
  end

  def quote(scope, room_id) do
    with :ok <- enabled(),
         {:ok, _} <- uuid(room_id),
         {:ok, overview} <- eligible(scope),
         %Room{} = room <- Repo.get(Room, room_id) do
      own =
        Repo.one(
          from p in Participation,
            where:
              p.room_id == ^room_id and p.user_id == ^scope.user.id and
                p.status in ["waiting", "running"]
        )

      {:ok,
       %{
         room: room,
         quote_id: room.id,
         occupancy: occupancy(room.id),
         wallet: overview.wallet,
         participation: own,
         current_participation: active(scope.user.id)
       }}
    else
      nil -> {:error, :not_found}
      error -> error
    end
  end

  def join(scope, room_id, attrs) do
    command(scope, room_id, attrs, ~w(operation_id quote_id), fn wallet, room, operation_id ->
      cond do
        attrs["quote_id"] != room.id ->
          {:error, :quote_mismatch}

        op = Repo.get(Operation, operation_id) ->
          replay(op, wallet, room, "room_reservation", :join_operation_id)

        room.status != "waiting" ->
          {:error, :room_unavailable}

        active(wallet.user_id) ->
          {:error, :already_participating}

        occupancy(room.id) >= room.max_players ->
          {:error, :room_full}

        wallet.available_minor < room.entry_minor ->
          {:error, :insufficient_funds}

        total(wallet) + room.entry_minor * (room.max_players - 1) > Money.max_minor() ->
          {:error, :insufficient_capacity}

        true ->
          reserve(wallet, room, operation_id)
      end
    end)
  end

  def leave(scope, room_id, attrs) do
    command(scope, room_id, attrs, ~w(operation_id), fn wallet, room, operation_id ->
      case Repo.get(Operation, operation_id) do
        nil when room.status == "running" ->
          {:error, :already_started}

        nil ->
          case Repo.one(
                 from p in Participation,
                   where: p.room_id == ^room.id and p.user_id == ^wallet.user_id,
                   order_by: [desc: p.sequence],
                   limit: 1
               ) do
            nil ->
              {:error, :not_participant}

            %Participation{status: "running"} ->
              {:error, :already_started}

            %Participation{status: status} when status in ["left", "cancelled"] ->
              {:error, :already_left}

            participation ->
              release(wallet, room, participation, operation_id, "left", "room_release")
          end

        op ->
          replay(op, wallet, room, "room_release", :leave_operation_id)
      end
    end)
  end

  def cancel_fixture_room(room_id) do
    with :ok <- enabled(), {:ok, _} <- uuid(room_id) do
      result =
        Repo.transact(fn ->
          lock_settings!()

          case Repo.get(Room, room_id) do
            nil ->
              {:error, :not_found}

            %Room{status: "cancelled"} = room ->
              {:ok, room}

            %Room{status: "waiting"} = room ->
              participants =
                Repo.all(
                  from p in Participation,
                    where: p.room_id == ^room.id and p.status == "waiting",
                    order_by: p.user_id
                )

              Enum.each(participants, fn participant ->
                wallet = lock_wallet!(participant.user_id)

                {:ok, _} =
                  release(
                    wallet,
                    room,
                    participant,
                    Ecto.UUID.generate(),
                    "cancelled",
                    "room_cancellation"
                  )
              end)

              Repo.update(Ecto.Changeset.change(room, status: "cancelled"))

            _ ->
              {:error, :already_started}
          end
        end)

      if match?({:ok, _}, result) do
        Repo.all(
          from p in Participation, where: p.room_id == ^room_id, distinct: true, select: p.user_id
        )
        |> Enum.each(
          &Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "wallet:#{&1}", :wallet_updated)
        )
      end

      notify(result)
    end
  end

  defp command(scope, room_id, attrs, keys, action) do
    with :ok <- enabled(),
         :ok <- shape(attrs, keys),
         {:ok, _} <- uuid(room_id),
         {:ok, operation_id} <- uuid(attrs["operation_id"]),
         {:ok, _} <- eligible(scope) do
      result =
        Repo.transact(fn ->
          lock_settings!()

          with {:ok, _} <- eligible(scope), %Room{} = room <- Repo.get(Room, room_id) do
            action.(lock_wallet!(scope.user.id), room, operation_id)
          else
            nil -> {:error, :not_found}
            error -> error
          end
        end)

      notify(result, scope.user.id)
    end
  end

  defp reserve(wallet, room, id) do
    with {:ok, _} <- operation(wallet.user_id, id, "room_reservation", room.entry_minor) do
      wallet =
        Repo.update!(
          Ecto.Changeset.change(wallet,
            available_minor: wallet.available_minor - room.entry_minor,
            reserved_minor: wallet.reserved_minor + room.entry_minor,
            incoming_capacity_minor:
              wallet.incoming_capacity_minor + room.entry_minor * (room.max_players - 1)
          )
        )

      participation =
        Repo.insert!(%Participation{
          room_id: room.id,
          user_id: wallet.user_id,
          join_operation_id: id
        })

      ledger(id, wallet.user_id, -room.entry_minor)
      {:ok, %{participation: participation, wallet: wallet}}
    end
  end

  defp release(wallet, room, participation, id, status, kind) do
    with {:ok, _} <- operation(wallet.user_id, id, kind, room.entry_minor) do
      wallet =
        Repo.update!(
          Ecto.Changeset.change(wallet,
            available_minor: wallet.available_minor + room.entry_minor,
            reserved_minor: wallet.reserved_minor - room.entry_minor,
            incoming_capacity_minor:
              wallet.incoming_capacity_minor - room.entry_minor * (room.max_players - 1)
          )
        )

      participation =
        Repo.update!(Ecto.Changeset.change(participation, status: status, leave_operation_id: id))

      ledger(id, wallet.user_id, room.entry_minor)
      {:ok, %{participation: participation, wallet: wallet}}
    end
  end

  defp operation(user_id, id, kind, amount) do
    %Operation{id: id, user_id: user_id, kind: kind, status: "completed", amount_minor: amount}
    |> Ecto.Changeset.change()
    |> Ecto.Changeset.unique_constraint(:id, name: :wallet_operations_pkey)
    |> Repo.insert()
    |> case do
      {:ok, op} -> {:ok, op}
      {:error, _} -> {:error, :operation_conflict}
    end
  end

  defp replay(
         %Operation{user_id: owner, kind: kind, id: id},
         %{user_id: owner} = wallet,
         room,
         kind,
         field
       ) do
    case Repo.one(
           from p in Participation,
             where: field(p, ^field) == ^id and p.room_id == ^room.id and p.user_id == ^owner
         ) do
      nil -> {:error, :operation_conflict}
      participation -> {:ok, %{participation: participation, wallet: wallet}}
    end
  end

  defp replay(_, _, _, _, _), do: {:error, :operation_conflict}

  defp ledger(id, user_id, available_delta) do
    now = DateTime.utc_now(:second)

    Repo.insert_all(Entry, [
      %{
        operation_id: id,
        account: "user:#{user_id}:available",
        delta_minor: available_delta,
        inserted_at: now
      },
      %{
        operation_id: id,
        account: "user:#{user_id}:reserved",
        delta_minor: -available_delta,
        inserted_at: now
      }
    ])
  end

  defp active(id),
    do:
      Repo.one(
        from p in Participation, where: p.user_id == ^id and p.status in ["waiting", "running"]
      )

  defp occupancy(id),
    do:
      Repo.aggregate(
        from(p in Participation, where: p.room_id == ^id and p.status in ["waiting", "running"]),
        :count
      )

  defp total(w), do: w.available_minor + w.reserved_minor + w.incoming_capacity_minor

  defp lock_wallet!(id),
    do: Repo.one!(from w in Wallet, where: w.user_id == ^id, lock: "FOR UPDATE")

  defp lock_settings! do
    Repo.insert!(%Settings{id: 1}, on_conflict: :nothing, conflict_target: :id)
    Repo.one!(from s in Settings, where: s.id == 1, lock: "FOR UPDATE")
  end

  defp eligible(%Scope{user: %{id: id}} = scope) when is_integer(id), do: Wallets.overview(scope)
  defp eligible(_), do: {:error, :ineligible}
  defp enabled, do: if(enabled?(), do: :ok, else: {:error, :fixture_disabled})
  defp gated(fun), do: with(:ok <- enabled(), do: fun.())

  defp uuid(value) do
    case Ecto.UUID.cast(value) do
      {:ok, value} -> {:ok, value}
      _ -> {:error, :invalid_request}
    end
  end

  defp shape(attrs, keys) when is_map(attrs) do
    if Map.keys(attrs) |> Enum.sort() == Enum.sort(keys) and
         Enum.all?(Map.values(attrs), &(is_binary(&1) and byte_size(&1) <= 64)),
       do: :ok,
       else: {:error, :invalid_request}
  end

  defp shape(_, _), do: {:error, :invalid_request}

  defp notify(result, user_id \\ nil) do
    if match?({:ok, _}, result) do
      Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "rooms:integration", :rooms_updated)

      if user_id,
        do: Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "wallet:#{user_id}", :wallet_updated)
    end

    result
  end
end
