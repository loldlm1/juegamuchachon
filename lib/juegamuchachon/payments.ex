defmodule Juegamuchachon.Payments do
  @moduledoc "Durable owner-scoped simulated withdrawals. Only definitive failure releases a hold."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Money, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  def request_withdrawal(%Scope{user: %{id: user_id}} = scope, attrs) when is_map(attrs) do
    with {:ok, amount} <- Money.parse(attrs["amount"]),
         {:ok, id} <- Ecto.UUID.cast(attrs["operation_id"]),
         {:ok, _} <- Wallets.overview(scope) do
      result =
        Repo.transact(fn ->
          wallet = Repo.one!(from w in Wallet, where: w.user_id == ^user_id, lock: "FOR UPDATE")

          case Repo.get(Operation, id) do
            nil ->
              reserve(wallet, id, amount)

            %Operation{user_id: ^user_id, kind: "withdrawal", amount_minor: ^amount} = op ->
              {:ok, op}

            _ ->
              {:error, :operation_conflict}
          end
        end)

      if match?({:ok, _}, result), do: notify(user_id)
      result
    else
      {:error, :invalid_amount} -> {:error, :invalid_amount}
      {:error, :ineligible} -> {:error, :ineligible}
      _ -> {:error, :invalid_operation}
    end
  end

  def request_withdrawal(_, _), do: {:error, :ineligible}

  defp reserve(wallet, id, amount) do
    if wallet.available_minor >= amount do
      op = %Operation{
        id: id,
        user_id: wallet.user_id,
        amount_minor: amount,
        kind: "withdrawal",
        status: "pending"
      }

      changeset =
        Ecto.Changeset.change(op)
        |> Ecto.Changeset.unique_constraint(:id, name: :wallet_operations_pkey)

      with {:ok, operation} <- Repo.insert(changeset) do
        wallet
        |> Ecto.Changeset.change(
          available_minor: wallet.available_minor - amount,
          reserved_minor: wallet.reserved_minor + amount
        )
        |> Repo.update!()

        record(id, [
          {"user:#{wallet.user_id}:available", -amount},
          {"user:#{wallet.user_id}:reserved", amount}
        ])

        {:ok, operation}
      else
        {:error, _} -> {:error, :operation_conflict}
      end
    else
      {:error, :insufficient_funds}
    end
  end

  @doc "Backend-only delivery using the durable operation identity, never a browser-supplied outcome."
  def process(operation_id) do
    with {:ok, id} <- Ecto.UUID.cast(operation_id) do
      result =
        Repo.transact(fn ->
          case Repo.one(
                 from op in Operation,
                   where: op.id == ^id and op.kind == "withdrawal",
                   lock: "FOR UPDATE"
               ) do
            %Operation{status: "pending"} = op ->
              op = Repo.update!(Ecto.Changeset.change(op, last_attempt_at: DateTime.utc_now()))

              adapter =
                Application.get_env(
                  :juegamuchachon,
                  :payment_adapter,
                  Juegamuchachon.Payments.Mock
                )

              case submit(adapter, op) do
                {:ok, reference} when reference == op.id -> finish(op, "completed")
                {:error, :definitive_failure} -> finish(op, "failed")
                _ -> {:ok, op}
              end

            %Operation{} = op ->
              {:ok, op}

            nil ->
              {:error, :not_found}
          end
        end)

      case result do
        {:ok, op} -> notify(op.user_id)
        _ -> :ok
      end

      result
    else
      _ -> {:error, :not_found}
    end
  end

  # An adapter exception/timeout is uncertainty, not proof that no payment happened.
  defp submit(adapter, op) do
    adapter.submit(op)
  rescue
    _ -> {:pending, op.id}
  catch
    :exit, _ -> {:pending, op.id}
  end

  defp finish(op, status) do
    wallet = Repo.one!(from w in Wallet, where: w.user_id == ^op.user_id, lock: "FOR UPDATE")
    success? = status == "completed"

    child = %Operation{
      id: Ecto.UUID.generate(),
      user_id: op.user_id,
      parent_id: op.id,
      amount_minor: op.amount_minor,
      kind: if(success?, do: "withdrawal_completion", else: "withdrawal_release"),
      status: "completed"
    }

    Repo.insert!(child)

    wallet
    |> Ecto.Changeset.change(
      reserved_minor: wallet.reserved_minor - op.amount_minor,
      available_minor: wallet.available_minor + if(success?, do: 0, else: op.amount_minor)
    )
    |> Repo.update!()

    destination = if success?, do: "system:test_withdrawal", else: "user:#{op.user_id}:available"

    record(child.id, [
      {"user:#{op.user_id}:reserved", -op.amount_minor},
      {destination, op.amount_minor}
    ])

    {:ok, Repo.update!(Ecto.Changeset.change(op, status: status))}
  end

  def process_pending do
    ids =
      Repo.all(
        from op in Operation,
          where: op.kind == "withdrawal" and op.status == "pending",
          order_by: [asc_nulls_first: op.last_attempt_at, asc: op.inserted_at, asc: op.id],
          limit: 10,
          select: op.id
      )

    Enum.each(ids, &process/1)
    :ok
  end

  defp record(id, legs) do
    now = DateTime.utc_now(:second)

    Repo.insert_all(
      Entry,
      Enum.map(legs, fn {account, delta} ->
        %{operation_id: id, account: account, delta_minor: delta, inserted_at: now}
      end)
    )
  end

  defp notify(id),
    do: Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "wallet:#{id}", :wallet_updated)
end
