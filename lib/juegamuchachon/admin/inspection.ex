defmodule Juegamuchachon.Admin.Inspection do
  @moduledoc "Bounded, read-only account inspection behind fresh administrator MFA authorization."
  import Ecto.Query
  alias Juegamuchachon.{Admin, Repo}
  alias Juegamuchachon.Accounts.User
  alias Juegamuchachon.Rooms.Match
  alias Juegamuchachon.Wallets.{Operation, Wallet}

  @page_size 20
  @user_fields ~w(id username email role inserted_at terms_version terms_accepted_at email_verified_at email_verified_address email_verification_source)a

  def summary(session_id) do
    authorized(session_id, fn ->
      balances =
        Repo.one(
          from w in Wallet,
            select: %{
              available_minor: type(coalesce(sum(w.available_minor), 0), :integer),
              reserved_minor: type(coalesce(sum(w.reserved_minor), 0), :integer)
            }
        )

      {:ok,
       Map.merge(balances, %{
         users: Repo.aggregate(User, :count),
         verified: Repo.aggregate(User.verified_users_query(), :count),
         payments:
           counts(
             from o in Operation,
               where: o.kind in ["recharge", "withdrawal"] and is_nil(o.parent_id)
           ),
         matches: counts(Match)
       })}
    end)
  end

  def game_summary(session_id, key) do
    authorized(session_id, fn ->
      if Juegamuchachon.Rooms.GameSettings.supported?(key) do
        alias Juegamuchachon.Rooms.{Room, Participation}

        matches =
          from m in Match, join: r in Room, on: r.id == m.room_id, where: r.game_key == ^key

        money =
          Repo.one(
            from [m, _r] in matches,
              where:
                m.status in ["settled", "refunded"] and
                  fragment("?->>'decision'", m.financial_receipt) == m.status,
              select: %{
                fee_minor:
                  type(
                    fragment("COALESCE(SUM((?->>'fee_minor')::numeric),0)", m.financial_receipt),
                    :integer
                  ),
                prize_minor:
                  type(
                    fragment("COALESCE(SUM((?->>'pool_minor')::numeric),0)", m.financial_receipt),
                    :integer
                  ),
                refund_minor:
                  type(
                    fragment(
                      "COALESCE(SUM((?->>'refund_minor')::numeric),0)",
                      m.financial_receipt
                    ),
                    :integer
                  )
              }
          )

        {:ok,
         Map.merge(money, %{
           rooms: Repo.aggregate(from(r in Room, where: r.game_key == ^key), :count),
           participations:
             Repo.aggregate(
               from(p in Participation,
                 join: r in Room,
                 on: r.id == p.room_id,
                 where: r.game_key == ^key
               ),
               :count
             ),
           results: Repo.aggregate(where(matches, [m, _r], not is_nil(m.outcome)), :count),
           settled: Repo.aggregate(where(matches, [m, _r], m.status == "settled"), :count),
           voided: Repo.aggregate(where(matches, [m, _r], m.status == "refunded"), :count),
           committed_minor:
             Repo.one(
               from p in Participation,
                 join: r in Room,
                 on: r.id == p.room_id,
                 where: r.game_key == ^key and not is_nil(p.commit_operation_id),
                 select: type(coalesce(sum(r.entry_minor), 0), :integer)
             )
         })}
      else
        {:error, :invalid_request}
      end
    end)
  end

  def users(session_id, params) do
    authorized(session_id, fn ->
      with {:ok, q, after_id} <- search_params(params) do
        users =
          accounts()
          |> search(q)
          |> where([u, _w], u.id > ^after_id)
          |> order_by([u, _w], asc: u.id)
          |> limit(@page_size + 1)
          |> Repo.all()

        page = Enum.take(users, @page_size)
        next = if length(users) > @page_size, do: List.last(page).user.id
        {:ok, %{users: page, q: q, after: after_id, next: next}}
      end
    end)
  end

  def user(session_id, id) do
    authorized(session_id, fn ->
      with {:ok, id} <- account_id(id),
           account when not is_nil(account) <- Repo.one(where(accounts(), [u, _w], u.id == ^id)) do
        {:ok, account}
      else
        _ -> {:error, :not_found}
      end
    end)
  end

  defp accounts do
    from u in User,
      left_join: w in Wallet,
      on: w.user_id == u.id,
      select: %{
        user: struct(u, ^@user_fields),
        wallet?: not is_nil(w.user_id),
        available_minor: coalesce(w.available_minor, 0),
        reserved_minor: coalesce(w.reserved_minor, 0)
      }
  end

  defp counts(query) do
    query
    |> group_by([r], r.status)
    |> select([r], {r.status, count()})
    |> Repo.all()
    |> Map.new()
  end

  defp search(query, ""), do: query

  defp search(query, term) do
    pattern =
      "%" <>
        (term
         |> String.replace("\\", "\\\\")
         |> String.replace("%", "\\%")
         |> String.replace("_", "\\_")) <> "%"

    id =
      case account_id(term) do
        {:ok, id} -> id
        _ -> 0
      end

    where(query, [u, _w], ilike(u.username, ^pattern) or ilike(u.email, ^pattern) or u.id == ^id)
  end

  defp search_params(params) when is_map(params) do
    with q when is_binary(q) and byte_size(q) <= 640 <- Map.get(params, "q", ""),
         true <- String.valid?(q) and not String.contains?(q, <<0>>) and String.length(q) <= 160,
         {:ok, after_id} <- cursor(Map.get(params, "after")) do
      {:ok, String.trim(q), after_id}
    else
      _ -> {:error, :invalid_search}
    end
  end

  defp search_params(_), do: {:error, :invalid_search}

  defp cursor(nil), do: {:ok, 0}
  defp cursor(id), do: account_id(id)

  defp account_id(id) when is_binary(id) and byte_size(id) in 1..19 do
    case Integer.parse(id) do
      {number, ""} when number > 0 and number <= 9_223_372_036_854_775_807 -> {:ok, number}
      _ -> {:error, :invalid_id}
    end
  end

  defp account_id(_), do: {:error, :invalid_id}

  defp authorized(session_id, fun) do
    # Hold only the existing authorization rows while reading. No wallet,
    # financial-context or settings accessor here may initialize or settle state.
    Repo.transact(fn -> Admin.with_verified_session(session_id, fn _session -> fun.() end) end)
  end
end
