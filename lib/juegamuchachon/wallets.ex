defmodule Juegamuchachon.Wallets do
  @moduledoc "Owner-scoped exact simulated balances, with durable balanced operation identities."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Money, Accounts}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  def overview(%Scope{user: %{id: id}}) do
    with %Accounts.User{confirmed_at: confirmed} when not is_nil(confirmed) <-
           Repo.get(Accounts.User, id) do
      wallet = ensure_wallet!(id)

      operations =
        Repo.all(
          from op in Operation,
            where: op.user_id == ^id,
            order_by: [desc: op.inserted_at, desc: op.id],
            limit: 100
        )

      {:ok, %{wallet: wallet, operations: operations}}
    else
      _ -> {:error, :ineligible}
    end
  end

  def overview(_), do: {:error, :ineligible}

  def recharge(%Scope{user: %{id: id}} = scope, attrs) when is_map(attrs) do
    with {:ok, amount} <- Money.parse(attrs["amount"]),
         {:ok, operation_id} <- Ecto.UUID.cast(attrs["operation_id"]),
         {:ok, _} <- overview(scope) do
      result =
        Repo.transact(fn ->
          wallet =
            Repo.one!(from wallet in Wallet, where: wallet.user_id == ^id, lock: "FOR UPDATE")

          case Repo.get(Operation, operation_id) do
            nil ->
              credit(wallet, amount, operation_id)

            %Operation{user_id: ^id, kind: "recharge", amount_minor: ^amount} = op ->
              {:ok, %{wallet: wallet, operation: op}}

            _ ->
              {:error, :operation_conflict}
          end
        end)

      if match?({:ok, _}, result),
        do: Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "wallet:#{id}", :wallet_updated)

      result
    else
      {:error, :invalid_amount} -> {:error, :invalid_amount}
      {:error, :ineligible} -> {:error, :ineligible}
      _ -> {:error, :invalid_operation}
    end
  end

  def recharge(_, _), do: {:error, :ineligible}

  defp credit(wallet, amount, operation_id) do
    if wallet.available_minor + wallet.reserved_minor + wallet.incoming_capacity_minor <=
         Money.max_minor() - amount do
      changeset =
        Ecto.Changeset.change(%Operation{
          id: operation_id,
          user_id: wallet.user_id,
          kind: "recharge",
          status: "completed",
          amount_minor: amount
        })
        |> Ecto.Changeset.unique_constraint(:id, name: :wallet_operations_pkey)

      with {:ok, op} <- Repo.insert(changeset) do
        updated =
          wallet
          |> Ecto.Changeset.change(available_minor: wallet.available_minor + amount)
          |> Repo.update!()

        now = DateTime.utc_now(:second)

        Repo.insert_all(Entry, [
          %{
            operation_id: operation_id,
            account: "user:#{wallet.user_id}:available",
            delta_minor: amount,
            inserted_at: now
          },
          %{
            operation_id: operation_id,
            account: "system:test_issuance",
            delta_minor: -amount,
            inserted_at: now
          }
        ])

        {:ok, %{wallet: updated, operation: op}}
      else
        {:error, _} -> {:error, :operation_conflict}
      end
    else
      {:error, :invalid_amount}
    end
  end

  defp ensure_wallet!(id) do
    Repo.get(Wallet, id) ||
      (
        Repo.insert!(%Wallet{user_id: id}, on_conflict: :nothing, conflict_target: :user_id)
        Repo.get!(Wallet, id)
      )
  end
end
