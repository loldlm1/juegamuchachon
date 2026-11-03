defmodule Juegamuchachon.WalletsFixtures do
  @moduledoc "Persisted pre-policy payment setup; ordinary new funding must use the public boundary."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Operation, Wallet}

  def historical_recharge_fixture(scope, amount_minor, id \\ Ecto.UUID.generate()) do
    {:ok, _} = Wallets.overview(scope)
    %Scope{user: %{id: user_id}} = scope

    {:ok, operation} =
      Repo.transact(fn ->
        wallet = Repo.one!(from w in Wallet, where: w.user_id == ^user_id, lock: "FOR UPDATE")

        operation =
          Repo.insert!(%Operation{
            id: id,
            user_id: user_id,
            amount_minor: amount_minor,
            kind: "recharge",
            status: "pending",
            inserted_at: ~U[2026-01-01 00:00:00Z]
          })

        wallet
        |> Ecto.Changeset.change(
          incoming_capacity_minor: wallet.incoming_capacity_minor + amount_minor
        )
        |> Repo.update!()

        {:ok, operation}
      end)

    operation
  end
end
