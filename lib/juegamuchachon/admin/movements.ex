defmodule Juegamuchachon.Admin.Movements do
  @moduledoc "Bounded financial facts for administrator support; never initializes or settles funds."
  import Ecto.Query
  alias Juegamuchachon.{Admin, Repo, Settlements}
  alias Juegamuchachon.Accounts.User
  alias Juegamuchachon.Rooms.{Match, Participation, Room}
  alias Juegamuchachon.Wallets.{Operation, Entry}

  @page_size 20
  @kinds ~w(recharge withdrawal withdrawal_completion withdrawal_release room_reservation room_commit room_release room_cancellation match_settlement match_refund)
  @statuses ~w(pending completed failed)

  def list(session_id, account_id, params) do
    authorized(session_id, account_id, fn user_id ->
      with {:ok, filters} <- filters(params) do
        operations =
          owned_operations(user_id)
          |> filter(:kind, filters.kind)
          |> filter(:status, filters.status)
          |> before(filters.before)
          |> order_by([o], desc: o.inserted_at, desc: o.id)
          |> limit(@page_size + 1)
          |> Repo.all()

        page = Enum.take(operations, @page_size)
        next = if length(operations) > @page_size, do: cursor(List.last(page))
        {:ok, Map.merge(filters, %{movements: enrich(user_id, page), next: next})}
      end
    end)
  end

  def operation(session_id, account_id, operation_id) do
    authorized(session_id, account_id, fn user_id ->
      with {:ok, id} <- uuid(operation_id),
           %Operation{} = operation <-
             Repo.one(where(owned_operations(user_id), [o], o.id == ^id)) do
        [movement] = enrich(user_id, [operation])
        ids = participation_operation_ids(movement.participation)
        ids = Enum.reject([operation.parent_id | ids], &is_nil/1)

        related =
          owned_operations(user_id)
          |> where([o], o.id != ^id and (o.id in ^ids or o.parent_id == ^id))
          |> order_by([o], asc: o.inserted_at, asc: o.id)
          |> limit(@page_size)
          |> Repo.all()

        {:ok, %{movement: movement, related: related}}
      else
        _ -> {:error, :not_found}
      end
    end)
  end

  def result(session_id, account_id, match_id) do
    authorized(session_id, account_id, fn user_id ->
      with {:ok, id} <- uuid(match_id),
           {p, match, room} <-
             Repo.one(
               from p in Participation,
                 join: m in Match,
                 on: m.id == p.match_id,
                 join: r in Room,
                 on: r.id == p.room_id and r.id == m.room_id,
                 where: p.user_id == ^user_id and m.id == ^id,
                 select: {p, m, r}
             ) do
        ids = participation_operation_ids(p)

        operations =
          Repo.all(
            from o in owned_operations(user_id),
              where: o.id in ^ids,
              order_by: [asc: o.inserted_at, asc: o.id],
              limit: 4
          )

        {:ok,
         %{
           match: match,
           room: room,
           participation: p,
           receipt: Settlements.owner_receipt(match, user_id),
           operations: operations
         }}
      else
        _ -> {:error, :not_found}
      end
    end)
  end

  defp enrich(_user_id, []), do: []

  defp enrich(user_id, operations) do
    ids = Enum.map(operations, & &1.id)
    available = "user:#{user_id}:available"
    reserved = "user:#{user_id}:reserved"

    effects =
      Repo.all(
        from e in Entry,
          where:
            e.operation_id in ^ids and
              e.account in ^[available, reserved, "system:test_house_fee"],
          group_by: [e.operation_id, e.account],
          select: {e.operation_id, e.account, type(sum(e.delta_minor), :integer)}
      )
      |> Map.new(fn {id, account, amount} -> {{id, account}, amount} end)

    participations =
      Repo.all(
        from p in Participation,
          left_join: m in Match,
          on: m.id == p.match_id,
          where:
            p.user_id == ^user_id and
              (p.join_operation_id in ^ids or p.leave_operation_id in ^ids or
                 p.commit_operation_id in ^ids or p.settlement_operation_id in ^ids),
          limit: @page_size,
          select: {p, m}
      )

    # Source identities are also scoped to this account before producing links.
    source_ids =
      Enum.map(operations, & &1.parent_id) ++
        Enum.flat_map(participations, fn {p, _} -> participation_operation_ids(p) end)

    source_ids = Enum.reject(source_ids, &is_nil/1)

    owned_sources =
      Repo.all(from o in owned_operations(user_id), where: o.id in ^source_ids, select: o.id)
      |> MapSet.new()

    Enum.map(operations, fn op ->
      {p, match} =
        Enum.find(participations, {nil, nil}, fn {p, _} ->
          op.id in participation_operation_ids(p)
        end)

      source = op.parent_id || reservation_source(op, p)

      receipt =
        if match && p.settlement_operation_id == op.id,
          do: Settlements.owner_receipt(match, user_id)

      %{
        operation: op,
        participation: p,
        match_id: p && p.match_id,
        receipt: receipt,
        source_id: if(MapSet.member?(owned_sources, source), do: source),
        available_minor: Map.get(effects, {op.id, available}, 0),
        reserved_minor: Map.get(effects, {op.id, reserved}, 0),
        house_fee_minor: Map.get(effects, {op.id, "system:test_house_fee"}, 0)
      }
    end)
  end

  defp reservation_source(%{kind: kind}, p)
       when not is_nil(p) and kind in ["room_commit", "room_release", "room_cancellation"],
       do: p.join_operation_id

  defp reservation_source(_, _), do: nil

  defp participation_operation_ids(nil), do: []

  defp participation_operation_ids(p),
    do:
      Enum.reject(
        [
          p.join_operation_id,
          p.leave_operation_id,
          p.commit_operation_id,
          p.settlement_operation_id
        ],
        &is_nil/1
      )

  defp owned_operations(user_id), do: from(o in Operation, where: o.user_id == ^user_id)
  defp filter(query, _field, ""), do: query
  defp filter(query, name, value), do: where(query, [o], field(o, ^name) == ^value)
  defp before(query, nil), do: query

  defp before(query, {time, id}),
    do: where(query, [o], o.inserted_at < ^time or (o.inserted_at == ^time and o.id < ^id))

  defp cursor(op), do: DateTime.to_iso8601(op.inserted_at) <> "~" <> op.id

  defp filters(params) when is_map(params) do
    with kind when kind in ["" | @kinds] <- Map.get(params, "kind", ""),
         status when status in ["" | @statuses] <- Map.get(params, "status", ""),
         {:ok, before} <- parse_cursor(Map.get(params, "before")) do
      {:ok, %{kind: kind, status: status, before: before}}
    else
      _ -> {:error, :invalid_filters}
    end
  end

  defp filters(_), do: {:error, :invalid_filters}

  defp parse_cursor(nil), do: {:ok, nil}

  defp parse_cursor(cursor) when is_binary(cursor) and byte_size(cursor) <= 64 do
    with true <- String.valid?(cursor),
         [stamp, id] <- String.split(cursor, "~", parts: 2),
         {:ok, time, 0} <- DateTime.from_iso8601(stamp),
         {:ok, id} <- uuid(id) do
      {:ok, {time, id}}
    else
      _ -> {:error, :invalid_cursor}
    end
  end

  defp parse_cursor(_), do: {:error, :invalid_cursor}

  defp uuid(id) when is_binary(id) and byte_size(id) == 36, do: Ecto.UUID.cast(id)
  defp uuid(_), do: :error

  defp authorized(session_id, account_id, fun) do
    Repo.transact(fn ->
      Admin.with_verified_session(session_id, fn _session ->
        with id when is_binary(id) and byte_size(id) in 1..19 <- account_id,
             {id, ""} when id > 0 and id <= 9_223_372_036_854_775_807 <- Integer.parse(id),
             true <- Repo.exists?(from u in User, where: u.id == ^id) do
          fun.(id)
        else
          _ -> {:error, :not_found}
        end
      end)
    end)
  end
end
