defmodule JuegamuchachonWeb.PaymentReconciliationTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  import Juegamuchachon.WalletsFixtures
  alias Juegamuchachon.{Accounts, Repo, Payments, Wallets, Rooms, Money}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  defmodule Provider do
    use Agent

    def start_link(_),
      do:
        Agent.start_link(fn -> %{responses: %{}, submits: %{}, lookups: %{}} end,
          name: __MODULE__
        )

    def set(id, response), do: Agent.update(__MODULE__, &put_in(&1, [:responses, id], response))

    def counts(id),
      do: Agent.get(__MODULE__, &{Map.get(&1.submits, id, 0), Map.get(&1.lookups, id, 0)})

    def submit(op), do: reply(op, :submits)
    def reconcile(op), do: reply(op, :lookups)

    defp reply(op, field) do
      response =
        Agent.get_and_update(__MODULE__, fn state ->
          {Map.get(state.responses, op.id, :pending),
           update_in(state[field], &Map.update(&1, op.id, 1, fn n -> n + 1 end))}
        end)

      case response do
        :success -> {:ok, op.id}
        :failure -> {:error, :definitive_failure}
        :timeout -> exit(:timeout)
        :exception -> raise "simulated provider error"
        :throw -> throw(:unknown_provider_outcome)
        :wrong_identity -> {:ok, Ecto.UUID.generate()}
        :bad_shape -> %{"status" => "completed", "amount" => 999_999}
        _ -> {:pending, op.id}
      end
    end
  end

  setup %{conn: conn} do
    previous = Application.get_env(:juegamuchachon, :payment_adapter)
    Application.delete_env(:juegamuchachon, :payment_adapter)
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "20,00", "operation_id" => Ecto.UUID.generate()})

    start_supervised!(Provider)
    Application.put_env(:juegamuchachon, :payment_adapter, Provider)

    on_exit(fn ->
      if is_nil(previous),
        do: Application.delete_env(:juegamuchachon, :payment_adapter),
        else: Application.put_env(:juegamuchachon, :payment_adapter, previous)

      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
    end)

    %{user: user, scope: scope, authed: log_in_user(conn, user)}
  end

  defp recharge(conn, id, amount \\ "5,00"),
    do:
      post(conn, "/saldo/recargas", %{"recharge" => %{"operation_id" => id, "amount" => amount}})

  defp withdraw(conn, id, amount \\ "6,00"),
    do:
      post(conn, "/saldo/retiros", %{"withdrawal" => %{"operation_id" => id, "amount" => amount}})

  test "saved fractional recharge retries reconcile once and cannot lend their historical exception",
       %{
         authed: conn,
         scope: scope,
         user: user
       } do
    id = historical_recharge_fixture(scope, 1234).id
    assert %{available_minor: 2000, incoming_capacity_minor: 1234} = Repo.get!(Wallet, user.id)
    assert Phoenix.Flash.get(recharge(conn, id, "12,34").assigns.flash, :info) =~ "pendiente"
    assert Provider.counts(id) == {1, 0}
    Provider.set(id, :success)
    assert Phoenix.Flash.get(recharge(conn, id, "12.34").assigns.flash, :info) =~ "completada"
    assert Provider.counts(id) == {1, 1}
    for _ <- 1..2, do: recharge(conn, id, "12,34")
    assert Provider.counts(id) == {1, 1}
    assert %{available_minor: 3234, incoming_capacity_minor: 0} = Repo.get!(Wallet, user.id)
    assert Repo.aggregate(from(e in Entry, where: e.operation_id == ^id), :count) == 2

    other = log_in_user(build_conn(), user_fixture())

    for {requester, operation_id, amount} <- [
          {other, id, "12,34"},
          {conn, id, "12,35"},
          {conn, id, "12"},
          {conn, Ecto.UUID.generate(), "12,34"}
        ] do
      assert Phoenix.Flash.get(recharge(requester, operation_id, amount).assigns.flash, :error)
    end

    assert %{available_minor: 3234, incoming_capacity_minor: 0} = Repo.get!(Wallet, user.id)
    assert Repo.get!(Operation, id).amount_minor == 1234
    assert_balanced(user.id)
  end

  test "delayed recharge has no spendable credit, reserves receiving capacity and resolves once",
       %{authed: conn, user: user} do
    id = Ecto.UUID.generate()
    response = recharge(conn, id)
    assert Repo.get!(Operation, id).status == "pending"
    assert Phoenix.Flash.get(response.assigns.flash, :info) =~ "pendiente"

    assert %{available_minor: 2000, reserved_minor: 0, incoming_capacity_minor: 500} =
             Repo.get!(Wallet, user.id)

    assert get(conn, "/saldo") |> html_response(200) =~ "Pendiente"
    recharge(conn, id)
    assert {1, _} = Provider.counts(id)
    assert Repo.aggregate(from(e in Entry, where: e.operation_id == ^id), :count) == 0
    Provider.set(id, :success)
    for _ <- 1..3, do: assert({:ok, %{status: "completed"}} = Payments.process(id))

    assert %{available_minor: 2500, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, user.id)

    assert Repo.aggregate(from(e in Entry, where: e.operation_id == ^id), :count) == 2
    Provider.set(id, :failure)
    assert {:ok, %{status: "completed"}} = Payments.process(id)
    assert Repo.get!(Wallet, user.id).available_minor == 2500
    assert_balanced(user.id)
  end

  test "failed recharge releases only its receiving capacity and late contradictory success cannot credit",
       %{authed: conn, user: user} do
    id = Ecto.UUID.generate()
    recharge(conn, id)
    Provider.set(id, :failure)
    assert {:ok, %{status: "failed"}} = Payments.process(id)

    assert %{available_minor: 2000, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, user.id)

    Provider.set(id, :success)
    assert {:ok, %{status: "failed"}} = Payments.process(id)
    assert Repo.aggregate(from(e in Entry, where: e.operation_id == ^id), :count) == 0
    body = get(conn, "/saldo") |> html_response(200)
    assert body =~ "Fallida: sin acreditar saldo"
    refute body =~ "Fallida: reserva liberada"
    assert_balanced(user.id)
  end

  test "withdrawal uncertainty uses lookup under the same identity and never resubmits or releases early",
       %{authed: conn, user: user} do
    id = Ecto.UUID.generate()
    withdraw(conn, id)
    for _ <- 1..3, do: assert({:ok, %{status: "pending"}} = Payments.process(id))
    assert Provider.counts(id) == {1, 2}
    assert %{available_minor: 1400, reserved_minor: 600} = Repo.get!(Wallet, user.id)
    Provider.set(id, :success)
    assert {:ok, %{status: "completed"}} = Payments.process(id)
    Provider.set(id, :failure)
    assert {:ok, %{status: "completed"}} = Payments.process(id)
    withdraw(conn, id)
    assert %{available_minor: 1400, reserved_minor: 0} = Repo.get!(Wallet, user.id)
    assert Repo.aggregate(from(op in Operation, where: op.parent_id == ^id), :count) == 1
    assert_balanced(user.id)
  end

  test "all unknown provider failures preserve holds without trusting mismatched or malformed success",
       %{authed: conn, user: user} do
    outcomes = [:timeout, :exception, :throw, :wrong_identity, :bad_shape]

    for outcome <- outcomes do
      id = Ecto.UUID.generate()
      Provider.set(id, outcome)
      withdraw(conn, id, "0,01")
      assert {:ok, %{status: "pending"}} = Payments.process(id)
    end

    assert %{available_minor: 1995, reserved_minor: 5} = Repo.get!(Wallet, user.id)
    assert_balanced(user.id)
  end

  test "pending credits cannot be crowded out of their reserved receiving capacity", %{
    authed: conn,
    user: user
  } do
    id = Ecto.UUID.generate()
    recharge(conn, id, "89999999980,00")

    assert %{available_minor: 2000, incoming_capacity_minor: incoming} =
             Repo.get!(Wallet, user.id)

    assert incoming == Money.max_minor() - 2000
    other = Ecto.UUID.generate()
    rejected = recharge(conn, other, "1")
    assert Phoenix.Flash.get(rejected.assigns.flash, :error) =~ "Importe inválido"
    assert Repo.get(Operation, other) == nil
    Provider.set(id, :success)
    assert {:ok, %{status: "completed"}} = Payments.process(id)
    assert %{available_minor: available, incoming_capacity_minor: 0} = Repo.get!(Wallet, user.id)
    assert available == Money.max_minor()
    assert_balanced(user.id)
  end

  test "pending identities remain owner and amount bound", %{authed: conn, user: user} do
    id = Ecto.UUID.generate()
    recharge(conn, id)
    assert Phoenix.Flash.get(recharge(conn, id, "6,00").assigns.flash, :error)
    other = log_in_user(build_conn(), user_fixture())
    assert Phoenix.Flash.get(recharge(other, id).assigns.flash, :error)
    refute get(other, "/saldo") |> html_response(200) =~ id
    assert %{available_minor: 2000, incoming_capacity_minor: 500} = Repo.get!(Wallet, user.id)
  end

  test "entry commitment and reconciliation consume only their own holds", %{
    authed: conn,
    user: user,
    scope: scope
  } do
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 3})
    {:ok, room} = Rooms.open_fixture_room()
    blocked = Ecto.UUID.generate()
    withdraw(conn, blocked, "12,00")

    join = fn ->
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})
    end

    assert {:error, :insufficient_funds} = join.()
    Provider.set(blocked, :failure)
    assert {:ok, %{status: "failed"}} = Payments.process(blocked)
    assert {:ok, _} = join.()
    held = Ecto.UUID.generate()
    withdraw(conn, held, "1,00")
    assert {:ok, %{status: "pending"}} = Payments.process(held)
    token = Accounts.generate_user_session_token(user)
    {:ok, %{connection: first}} = Rooms.connect(token, room.id)
    second_user = user_fixture()
    second_scope = Scope.for_user(second_user)
    fund = Ecto.UUID.generate()
    Provider.set(fund, :success)
    {:ok, _} = Wallets.recharge(second_scope, %{"amount" => "20,00", "operation_id" => fund})

    {:ok, _} =
      Rooms.join(second_scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

    second_token = Accounts.generate_user_session_token(second_user)
    {:ok, %{connection: second}} = Rooms.connect(second_token, room.id)
    {:ok, _} = Rooms.ready(token, first.id, %{"ready" => "true"})
    {:ok, _} = Rooms.ready(second_token, second.id, %{"ready" => "true"})

    assert %{available_minor: 900, reserved_minor: 100, incoming_capacity_minor: 3000} =
             Repo.get!(Wallet, user.id)

    credit = Ecto.UUID.generate()
    recharge(conn, credit)

    assert %{available_minor: 900, reserved_minor: 100, incoming_capacity_minor: 3500} =
             Repo.get!(Wallet, user.id)

    Provider.set(credit, :success)
    Provider.set(held, :success)

    for id <- [credit, held, credit, held],
        do: assert({:ok, %{status: "completed"}} = Payments.process(id))

    assert %{available_minor: 1400, reserved_minor: 0, incoming_capacity_minor: 3000} =
             Repo.get!(Wallet, user.id)

    assert_balanced(user.id)
    assert_balanced(second_user.id)
  end

  test "built-in private mock keeps durable uncertainty through a real worker restart", %{
    authed: conn,
    user: user
  } do
    Application.delete_env(:juegamuchachon, :payment_adapter)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    id = Ecto.UUID.generate()

    assert {:ok, _} =
             Juegamuchachon.Payments.MockControl.configure(id, %{
               user_id: user.id,
               kind: "withdrawal",
               amount_minor: 600,
               outcome: "pending"
             })

    withdraw(conn, id)
    assert {:ok, %{status: "pending"}} = Payments.process(id)
    assert {:ok, _} = Juegamuchachon.Payments.MockControl.set_outcome(id, "completed")
    old = Process.whereis(Juegamuchachon.Payments.Worker)
    :ok = Supervisor.terminate_child(Juegamuchachon.Supervisor, Juegamuchachon.Payments.Worker)

    {:ok, worker} =
      Supervisor.restart_child(Juegamuchachon.Supervisor, Juegamuchachon.Payments.Worker)

    assert worker != old

    on_exit(fn ->
      Supervisor.terminate_child(Juegamuchachon.Supervisor, Juegamuchachon.Payments.Worker)
      Supervisor.restart_child(Juegamuchachon.Supervisor, Juegamuchachon.Payments.Worker)
    end)

    Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "wallet:#{user.id}")
    send(worker, :poll)
    assert_receive :wallet_updated, 5000
    assert Repo.get!(Operation, id).status == "completed"
    assert %{available_minor: 1400, reserved_minor: 0} = Repo.get!(Wallet, user.id)
    assert {:ok, _} = Juegamuchachon.Payments.MockControl.set_outcome(id, "failed")
    assert {:ok, %{status: "completed"}} = Payments.process(id)
    assert Repo.aggregate(from(op in Operation, where: op.parent_id == ^id), :count) == 1
    assert_balanced(user.id)
  end

  test "mock outcome control is backend-only and forced off in production, even with fixture records",
       %{authed: conn, user: user} do
    Application.delete_env(:juegamuchachon, :payment_adapter)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    on_exit(fn -> Application.put_env(:juegamuchachon, :environment, :test) end)
    id = Ecto.UUID.generate()
    attrs = %{user_id: user.id, kind: "recharge", amount_minor: 500, outcome: "pending"}
    assert {:ok, _} = Juegamuchachon.Payments.MockControl.configure(id, attrs)

    response =
      post(conn, "/saldo/recargas", %{
        "recharge" => %{
          "operation_id" => id,
          "amount" => "5,00",
          "outcome" => "completed",
          "provider" => "success",
          "user_id" => 0
        }
      })

    assert redirected_to(response) == "/saldo"
    assert Repo.get!(Operation, id).status == "pending"
    assert post(conn, "/admin/pagos/#{id}/resultado", %{"outcome" => "completed"}).status == 404
    assert {:ok, _} = Juegamuchachon.Payments.MockControl.set_outcome(id, "completed")
    Application.put_env(:juegamuchachon, :environment, :production)

    assert {:error, :fixture_disabled} =
             Juegamuchachon.Payments.MockControl.set_outcome(id, "completed")

    assert {:error, :fixture_disabled} =
             Juegamuchachon.Payments.MockControl.configure(Ecto.UUID.generate(), attrs)

    assert {:ok, %{status: "pending"}} = Payments.process(id)
    assert %{available_minor: 2000, incoming_capacity_minor: 500} = Repo.get!(Wallet, user.id)
    Application.put_env(:juegamuchachon, :environment, :test)
    assert {:ok, %{status: "completed"}} = Payments.process(id)
    assert_balanced(user.id)
  end

  defp assert_balanced(id) do
    wallet = Repo.get!(Wallet, id)

    for {field, account} <- [{:available_minor, "available"}, {:reserved_minor, "reserved"}] do
      assert [[value]] =
               Repo.query!(
                 "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account = $1",
                 ["user:#{id}:#{account}"]
               ).rows

      assert value == Map.fetch!(wallet, field)
    end

    assert [[true]] =
             Repo.query!(
               "SELECT bool_and(total=0) FROM (SELECT SUM(delta_minor) AS total FROM ledger_entries GROUP BY operation_id) totals"
             ).rows
  end
end
