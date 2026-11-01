defmodule JuegamuchachonWeb.WalletIntegrityTest do
  use ExUnit.Case, async: false
  import Plug.Conn
  import Phoenix.ConnTest
  import Ecto.Query
  import JuegamuchachonWeb.ConnCase, only: [log_in_user: 2]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Repo, Accounts}
  alias Juegamuchachon.Wallets.{Wallet, Operation}
  alias Ecto.Adapters.SQL.Sandbox
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    user = user_fixture()
    conn = log_in_user(build_conn(), user)

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Repo.delete_all(from operation in Operation, where: operation.user_id == ^user.id)
          Repo.delete_all(from wallet in Wallet, where: wallet.user_id == ^user.id)
          Repo.delete!(Repo.get!(Accounts.User, user.id))
          {:ok, :cleaned}
        end)
      end)
    end)

    {:ok, conn: conn}
  end

  test "duplicate HTTP requests on separate concurrent database connections credit once", %{
    conn: conn
  } do
    id = Ecto.UUID.generate()
    assert concurrent_requests(conn, fn -> id end) == [302, 302, 302, 302]
    assert get(conn, "/saldo") |> html_response(200) =~ "Bs 9,99"
  end

  test "distinct concurrent HTTP recharges conserve all credits without lost updates", %{
    conn: conn
  } do
    assert concurrent_requests(conn, &Ecto.UUID.generate/0) == [302, 302, 302, 302]
    assert get(conn, "/saldo") |> html_response(200) =~ "Bs 39,96"
  end

  test "database rejects a change that balances a new operation but corrupts its previous one", %{
    conn: conn
  } do
    first = Ecto.UUID.generate()
    second = Ecto.UUID.generate()

    for {id, amount} <- [{first, "10,00"}, {second, "20,00"}] do
      assert post(conn, "/saldo/recargas", %{
               "recharge" => %{"operation_id" => id, "amount" => amount}
             }).status == 302
    end

    assert_raise Postgrex.Error, fn ->
      Repo.transact(fn ->
        Repo.query!(
          "UPDATE ledger_entries SET operation_id = $2 WHERE operation_id = $1 AND delta_minor > 0",
          [Ecto.UUID.dump!(first), Ecto.UUID.dump!(second)]
        )

        Repo.query!(
          "UPDATE ledger_entries SET delta_minor = -3000 WHERE operation_id = $1 AND delta_minor < 0",
          [Ecto.UUID.dump!(second)]
        )

        {:ok, :attempted}
      end)
    end

    assert [[0], [0]] =
             Repo.query!(
               "SELECT SUM(delta_minor)::bigint FROM ledger_entries WHERE operation_id IN ($1,$2) GROUP BY operation_id",
               [Ecto.UUID.dump!(first), Ecto.UUID.dump!(second)]
             ).rows
  end

  defp concurrent_requests(conn, id_fun) do
    parent = self()

    tasks =
      for _ <- 1..4 do
        id = id_fun.()

        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go -> :ok
            after
              5_000 -> raise "concurrency barrier timed out"
            end

            post(conn, "/saldo/recargas", %{
              "recharge" => %{"operation_id" => id, "amount" => "9,99"}
            }).status
          end)
        end)
      end

    ready =
      for _ <- 1..4 do
        assert_receive {:ready, pid, backend}, 5_000
        {pid, backend}
      end

    assert ready |> Enum.map(&elem(&1, 1)) |> Enum.uniq() |> length() == 4
    Enum.each(ready, fn {pid, _} -> send(pid, :go) end)
    Enum.map(tasks, &Task.await(&1, 10_000))
  end
end
