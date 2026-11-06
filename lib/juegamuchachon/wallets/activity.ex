defmodule Juegamuchachon.Wallets.Activity do
  @moduledoc "Private, bounded owner activity. History membership and current funds have separate freshness."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Repo, Settlements}
  alias Juegamuchachon.Wallets.{Operation, Wallet}
  @page_size 25
  @status_limit 25
  @watch_limit 2 * @status_limit
  @salt "wallet-activity-v1"
  @max_age 86_400

  def read(token, cursor, watch) do
    guarded(fn ->
      with {:ok, owner} <- owner(token),
           {:ok, position} <- position(cursor, owner.id, token),
           {:ok, watch} <- watch_ids(watch) do
        Repo.transact(fn ->
          wallet = locked_wallet(owner.id)
          scope = from o in Operation, where: o.user_id == ^owner.id

          position =
            position ||
              %{
                owner_id: owner.id,
                session: fingerprint(token),
                bound:
                  if(wallet,
                    do: Repo.aggregate(scope, :max, :history_sequence, opts()) || 0,
                    else: 0
                  ),
                total: if(wallet, do: Repo.aggregate(scope, :count, :id, opts()), else: 0),
                offset: 0,
                after: nil,
                cohort_at: DateTime.utc_now()
              }

          cohort = from o in scope, where: o.history_sequence <= ^position.bound
          total = if(wallet, do: Repo.aggregate(cohort, :count, :id, opts()), else: 0)

          if total != position.total do
            {:error, :unavailable}
          else
            page =
              if wallet do
                cohort
                |> after_key(position.after)
                |> order_by([o], desc: o.inserted_at, desc: o.id)
                |> limit(@page_size)
                |> Repo.all(opts())
              else
                []
              end

            last = position.offset + length(page)

            page_watch =
              for o <- page, o.kind in ["recharge", "withdrawal"], o.status == "pending", do: o.id

            watch = Enum.take(Enum.uniq(page_watch ++ watch), @watch_limit)
            context = sign(%{position | offset: 0, after: nil})

            next =
              if last < total, do: sign(%{position | offset: last, after: key(List.last(page))})

            {:ok,
             %{
               history: %{
                 owner_id: owner.id,
                 operations: page,
                 settlements: Settlements.history(owner.id, Enum.map(page, & &1.id)),
                 page_size: @page_size,
                 page_number: div(position.offset, @page_size) + 1,
                 total: total,
                 first: if(total == 0, do: 0, else: position.offset + 1),
                 last: last,
                 has_more: not is_nil(next),
                 complete: is_nil(next),
                 cohort_at: position.cohort_at,
                 read_at: DateTime.utc_now(),
                 cursor: sign(position),
                 next_cursor: next,
                 context: context
               },
               current: current(owner.id, wallet, position.bound, watch)
             }}
          end
        end)
      end
    end)
  end

  def read_current(token, context, watch) do
    guarded(fn ->
      with {:ok, owner} <- owner(token),
           {:ok, %{bound: bound}} <- position(context, owner.id, token),
           {:ok, watch} <- watch_ids(watch) do
        Repo.transact(fn -> {:ok, current(owner.id, locked_wallet(owner.id), bound, watch)} end)
      else
        {:ok, nil} -> {:error, :invalid_cursor}
        error -> error
      end
    end)
  end

  # Every production operation insertion follows this owner's FOR UPDATE wallet
  # lock (Payments, Rooms, Settlements). Under READ COMMITTED this SHARE fence
  # waits for prior writers before capturing MAX, and prevents later allocation
  # until the short read commits. The sequence is membership, never display order.
  defp locked_wallet(id),
    do: Repo.one(from(w in Wallet, where: w.user_id == ^id, lock: "FOR SHARE"), opts())

  defp current(id, nil, _, _),
    do: %{
      owner_id: id,
      wallet: %Wallet{user_id: id},
      statuses: [],
      recent_pending_ids: [],
      pending_count: 0,
      pending_has_more: false,
      status_limit: @status_limit,
      watch_limit: @watch_limit,
      new_count: 0,
      read_at: DateTime.utc_now()
    }

  defp current(id, wallet, bound, watch) do
    payments =
      from o in Operation, where: o.user_id == ^id and o.kind in ["recharge", "withdrawal"]

    pending = from o in payments, where: o.status == "pending"
    pending_count = Repo.aggregate(pending, :count, :id, opts())

    newest_pending =
      Repo.all(
        from(o in pending, order_by: [desc: o.inserted_at, desc: o.id], limit: @status_limit),
        opts()
      )

    watched =
      Repo.all(
        from(o in payments, where: o.id in ^watch, order_by: [desc: o.inserted_at, desc: o.id]),
        opts()
      )

    statuses = Enum.uniq_by(newest_pending ++ watched, & &1.id)

    %{
      owner_id: id,
      wallet: wallet,
      statuses: statuses,
      recent_pending_ids: Enum.map(newest_pending, & &1.id),
      pending_count: pending_count,
      pending_has_more: pending_count > Enum.count(statuses, &(&1.status == "pending")),
      status_limit: @status_limit,
      watch_limit: @watch_limit,
      new_count:
        Repo.aggregate(
          from(o in Operation, where: o.user_id == ^id and o.history_sequence > ^bound),
          :count,
          :id,
          opts()
        ),
      read_at: DateTime.utc_now()
    }
  end

  defp owner(token) when is_binary(token) and byte_size(token) == 32 do
    case Accounts.get_user_by_session_token(token) do
      {%Accounts.User{} = user, _} ->
        if Accounts.User.eligible?(user), do: {:ok, user}, else: {:error, :ineligible}

      _ ->
        {:error, :ineligible}
    end
  end

  defp owner(_), do: {:error, :ineligible}

  defp position(nil, _, _), do: {:ok, nil}

  defp position(cursor, id, token) when is_binary(cursor) and byte_size(cursor) <= 4096 do
    case Phoenix.Token.verify(JuegamuchachonWeb.Endpoint, @salt, cursor, max_age: @max_age) do
      {:ok,
       %{
         owner_id: ^id,
         session: session,
         bound: bound,
         total: total,
         offset: offset,
         after: key,
         cohort_at: %DateTime{}
       } = position}
      when is_integer(bound) and bound >= 0 and is_integer(total) and total >= 0 and
             is_integer(offset) and offset >= 0 and offset <= total ->
        if session == fingerprint(token) and valid_key?(key),
          do: {:ok, position},
          else: {:error, :invalid_cursor}

      _ ->
        {:error, :invalid_cursor}
    end
  end

  defp position(_, _, _), do: {:error, :invalid_cursor}
  defp valid_key?(nil), do: true
  defp valid_key?({%DateTime{}, id}), do: match?({:ok, _}, Ecto.UUID.cast(id))
  defp valid_key?(_), do: false
  defp fingerprint(token), do: :crypto.hash(:sha256, token)
  defp sign(position), do: Phoenix.Token.sign(JuegamuchachonWeb.Endpoint, @salt, position)
  defp key(o), do: {o.inserted_at, o.id}
  defp after_key(query, nil), do: query

  defp after_key(query, {time, id}),
    do: from(o in query, where: o.inserted_at < ^time or (o.inserted_at == ^time and o.id < ^id))

  defp watch_ids(ids) when is_list(ids) and length(ids) <= @watch_limit do
    if Enum.all?(ids, &match?({:ok, _}, Ecto.UUID.cast(&1))),
      do: {:ok, ids},
      else: {:error, :invalid_cursor}
  end

  defp watch_ids(_), do: {:error, :invalid_cursor}
  defp opts, do: [mode: :savepoint]

  defp guarded(fun) do
    fun.()
  rescue
    _ in [Postgrex.Error, DBConnection.ConnectionError] -> {:error, :unavailable}
  end
end
