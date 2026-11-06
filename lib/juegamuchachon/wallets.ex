defmodule Juegamuchachon.Wallets do
  @moduledoc "Owner-scoped exact simulated balances, with durable balanced operation identities."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Accounts}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation}

  def activity(token, cursor \\ nil, watch \\ []),
    do: Juegamuchachon.Wallets.Activity.read(token, cursor, watch)

  def current_activity(token, context, watch),
    do: Juegamuchachon.Wallets.Activity.read_current(token, context, watch)

  def overview(%Scope{user: %{id: id}}) do
    with %Accounts.User{} = user <- Repo.get(Accounts.User, id),
         true <- Accounts.User.eligible?(user) do
      wallet = ensure_wallet!(id)

      operations =
        Repo.all(
          from op in Operation,
            where: op.user_id == ^id,
            order_by: [desc: op.inserted_at, desc: op.id],
            limit: 100
        )

      {:ok,
       %{
         wallet: wallet,
         operations: operations,
         settlements: Juegamuchachon.Settlements.history(id, Enum.map(operations, & &1.id))
       }}
    else
      _ -> {:error, :ineligible}
    end
  end

  def overview(_), do: {:error, :ineligible}

  def recharge(scope, attrs), do: Juegamuchachon.Payments.request_recharge(scope, attrs)

  defp ensure_wallet!(id) do
    Repo.get(Wallet, id) ||
      (
        Repo.insert!(%Wallet{user_id: id}, on_conflict: :nothing, conflict_target: :user_id)
        Repo.get!(Wallet, id)
      )
  end
end
