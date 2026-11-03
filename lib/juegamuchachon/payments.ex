defmodule Juegamuchachon.Payments do
  @moduledoc "Durable simulated payments. Uncertain debit holds and credit capacity remain pending."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Money, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  def request_withdrawal(scope, attrs), do: request(scope, attrs, "withdrawal")

  def request_recharge(scope, attrs) do
    with {:ok, operation} <- request(scope, attrs, "recharge"),
         {:ok, operation} <- process(operation.id),
         {:ok, %{wallet: wallet}} <- Wallets.overview(scope) do
      {:ok, %{wallet: wallet, operation: operation}}
    end
  end

  defp request(%Scope{user: %{id: user_id}} = scope, attrs, kind) when is_map(attrs) do
    with {:ok, amount} <- Money.parse(attrs["amount"]),
         {:ok, id} <- Ecto.UUID.cast(attrs["operation_id"]),
         {:ok, _} <- Wallets.overview(scope) do
      result =
        Repo.transact(fn ->
          wallet = lock_wallet!(user_id)

          case Repo.get(Operation, id) do
            nil -> reserve(wallet, id, amount, kind)
            %Operation{user_id: ^user_id, kind: ^kind, amount_minor: ^amount} = op -> {:ok, op}
            _ -> {:error, :operation_conflict}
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

  defp request(_, _, _), do: {:error, :ineligible}

  defp reserve(wallet, id, amount, kind) do
    cond do
      # Existing identities are checked before this new-operation policy. Saved
      # fractional payments keep their exact amount through retries/reconciliation.
      kind == "recharge" and not Money.whole?(amount) ->
        {:error, :invalid_amount}

      kind == "withdrawal" and wallet.available_minor < amount ->
        {:error, :insufficient_funds}

      kind == "recharge" and
          wallet.available_minor + wallet.reserved_minor + wallet.incoming_capacity_minor >
            Money.max_minor() - amount ->
        {:error, :invalid_amount}

      true ->
        changeset =
          Ecto.Changeset.change(%Operation{
            id: id,
            user_id: wallet.user_id,
            amount_minor: amount,
            kind: kind,
            status: "pending"
          })
          |> Ecto.Changeset.unique_constraint(:id, name: :wallet_operations_pkey)

        with {:ok, op} <- Repo.insert(changeset) do
          if kind == "withdrawal" do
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
          else
            wallet
            |> Ecto.Changeset.change(
              incoming_capacity_minor: wallet.incoming_capacity_minor + amount
            )
            |> Repo.update!()
          end

          {:ok, op}
        else
          {:error, _} -> {:error, :operation_conflict}
        end
    end
  end

  @doc "Backend delivery/reconciliation using the original identity, never a browser-supplied outcome."
  def process(operation_id) do
    with {:ok, id} <- Ecto.UUID.cast(operation_id) do
      result =
        Repo.transact(fn ->
          case Repo.one(
                 from op in Operation,
                   where: op.id == ^id and op.kind in ["withdrawal", "recharge"],
                   lock: "FOR UPDATE"
               ) do
            %Operation{status: "pending"} = op ->
              action = if is_nil(op.last_attempt_at), do: :submit, else: :reconcile
              op = Repo.update!(Ecto.Changeset.change(op, last_attempt_at: DateTime.utc_now()))

              adapter =
                Application.get_env(
                  :juegamuchachon,
                  :payment_adapter,
                  Juegamuchachon.Payments.Mock
                )

              case provider_call(adapter, action, op) do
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

  # Transport failure is uncertainty. An indeterminate attempt is looked up,
  # never submitted again with a fresh identity or labelled a definitive failure.
  defp provider_call(adapter, action, op) do
    apply(adapter, action, [op])
  rescue
    _ -> {:pending, op.id}
  catch
    _, _ -> {:pending, op.id}
  end

  defp finish(%Operation{kind: "recharge"} = op, status) do
    wallet = lock_wallet!(op.user_id)
    success? = status == "completed"

    wallet
    |> Ecto.Changeset.change(
      incoming_capacity_minor: wallet.incoming_capacity_minor - op.amount_minor,
      available_minor: wallet.available_minor + if(success?, do: op.amount_minor, else: 0)
    )
    |> Repo.update!()

    if success?,
      do:
        record(op.id, [
          {"user:#{op.user_id}:available", op.amount_minor},
          {"system:test_issuance", -op.amount_minor}
        ])

    {:ok, Repo.update!(Ecto.Changeset.change(op, status: status))}
  end

  defp finish(op, status) do
    wallet = lock_wallet!(op.user_id)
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
          where: op.kind in ["withdrawal", "recharge"] and op.status == "pending",
          order_by: [asc_nulls_first: op.last_attempt_at, asc: op.inserted_at, asc: op.id],
          limit: 10,
          select: op.id
      )

    Enum.each(ids, &process/1)
    :ok
  end

  defp lock_wallet!(id),
    do: Repo.one!(from w in Wallet, where: w.user_id == ^id, lock: "FOR UPDATE")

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
