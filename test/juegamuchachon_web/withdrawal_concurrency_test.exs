defmodule JuegamuchachonWeb.WithdrawalConcurrencyTest do
  use ExUnit.Case, async: false
  import Phoenix.ConnTest
  import Ecto.Query
  import JuegamuchachonWeb.ConnCase, only: [log_in_user: 2]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Repo, Accounts, Payments, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation}
  alias Ecto.Adapters.SQL.Sandbox
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    users = for _ <- 1..2, do: user_fixture()

    for user <- users do
      {:ok, _} =
        Wallets.recharge(Scope.for_user(user), %{
          "amount" => "10,00",
          "operation_id" => Ecto.UUID.generate()
        })
    end

    ids = Enum.map(users, & &1.id)

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Repo.delete_all(from op in Operation, where: op.user_id in ^ids)
          Repo.delete_all(from w in Wallet, where: w.user_id in ^ids)
          Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
          {:ok, :cleaned}
        end)
      end)
    end)

    %{users: users, conns: Enum.map(users, &log_in_user(build_conn(), &1))}
  end

  test "duplicate concurrent requests reserve exactly once", %{
    users: [user | _],
    conns: [conn | _]
  } do
    id = Ecto.UUID.generate()
    race(for _ <- 1..4, do: fn -> withdraw(conn, id) end)
    assert %{available_minor: 400, reserved_minor: 600} = Repo.get!(Wallet, user.id)
  end

  test "distinct concurrent requests cannot spend the same funds", %{
    users: [user | _],
    conns: [conn | _]
  } do
    race(for _ <- 1..4, do: fn -> withdraw(conn, Ecto.UUID.generate()) end)
    assert %{available_minor: 400, reserved_minor: 600} = Repo.get!(Wallet, user.id)

    assert Repo.aggregate(
             from(op in Operation, where: op.user_id == ^user.id and op.kind == "withdrawal"),
             :count
           ) == 1
  end

  test "different owners racing one identity create only one reservation", %{
    users: users,
    conns: conns
  } do
    id = Ecto.UUID.generate()
    race(for conn <- conns ++ conns, do: fn -> withdraw(conn, id) end)
    wallets = Repo.all(from w in Wallet, where: w.user_id in ^Enum.map(users, & &1.id))
    assert Enum.sum(Enum.map(wallets, & &1.available_minor)) == 1400
    assert Enum.sum(Enum.map(wallets, & &1.reserved_minor)) == 600
  end

  test "concurrent backend delivery and HTTP replay settle one child operation", %{
    users: [user | _],
    conns: [conn | _]
  } do
    id = Ecto.UUID.generate()
    withdraw(conn, id)

    race([
      fn -> Payments.process(id) end,
      fn -> Payments.process(id) end,
      fn -> withdraw(conn, id) end,
      fn -> Payments.process(id) end
    ])

    assert %{available_minor: 400, reserved_minor: 0} = Repo.get!(Wallet, user.id)
    assert Repo.aggregate(from(op in Operation, where: op.parent_id == ^id), :count) == 1
  end

  defp withdraw(conn, id),
    do:
      post(conn, "/saldo/retiros", %{"withdrawal" => %{"amount" => "6,00", "operation_id" => id}}).status

  defp race(functions) do
    parent = self()

    tasks =
      for fun <- functions do
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go -> fun.()
            after
              5_000 -> raise "withdrawal concurrency barrier timed out"
            end
          end)
        end)
      end

    ready =
      for _ <- functions do
        assert_receive {:ready, pid, backend}, 5_000
        {pid, backend}
      end

    assert ready |> Enum.map(&elem(&1, 1)) |> Enum.uniq() |> length() == length(functions)
    Enum.each(ready, fn {pid, _} -> send(pid, :go) end)
    Enum.map(tasks, &Task.await(&1, 10_000))
  end
end
