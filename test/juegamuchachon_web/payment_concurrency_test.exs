defmodule JuegamuchachonWeb.PaymentConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Phoenix.ConnTest
  import JuegamuchachonWeb.ConnCase, only: [log_in_user: 2]
  import Juegamuchachon.AccountsFixtures
  import Juegamuchachon.WalletsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Repo, Accounts, Wallets, Payments, Rooms}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation}
  alias Juegamuchachon.Payments.MockControl
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    previous = Application.get_env(:juegamuchachon, :rooms_fixture_enabled)
    previous_adapter = Application.get_env(:juegamuchachon, :payment_adapter)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.delete_env(:juegamuchachon, :payment_adapter)
    settings = Repo.get(Rooms.Settings, 1)
    users = for _ <- 1..2, do: user_fixture()
    ids = Enum.map(users, & &1.id)

    for user <- users do
      {:ok, _} =
        Wallets.recharge(Scope.for_user(user), %{
          "amount" => "20,00",
          "operation_id" => Ecto.UUID.generate()
        })
    end

    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 3})
    {:ok, room} = Rooms.open_fixture_room()

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Repo.one!(from s in Rooms.Settings, where: s.id == 1, lock: "FOR UPDATE")
          Repo.delete_all(from r in Rooms.Room, where: r.id == ^room.id)
          Repo.delete_all(from op in Operation, where: op.user_id in ^ids)
          Repo.delete_all(from w in Wallet, where: w.user_id in ^ids)
          Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)

          if settings do
            attrs =
              Map.from_struct(settings)
              |> Map.take([
                :max_active_rooms,
                :min_players,
                :max_players,
                :entry_minor,
                :fee_basis_points,
                :fee_version,
                :rules_version,
                :practice_enabled
              ])
              |> Map.to_list()

            Repo.update_all(from(s in Rooms.Settings, where: s.id == 1), set: attrs)
          else
            Repo.delete_all(from s in Rooms.Settings, where: s.id == 1)
          end

          {:ok, :cleaned}
        end)
      end)

      if is_nil(previous),
        do: Application.delete_env(:juegamuchachon, :rooms_fixture_enabled),
        else: Application.put_env(:juegamuchachon, :rooms_fixture_enabled, previous)

      if is_nil(previous_adapter),
        do: Application.delete_env(:juegamuchachon, :payment_adapter),
        else: Application.put_env(:juegamuchachon, :payment_adapter, previous_adapter)
    end)

    %{users: users, room: room, conns: Enum.map(users, &log_in_user(build_conn(), &1))}
  end

  defp control(id, user, kind, amount) do
    {:ok, _} =
      MockControl.configure(id, %{
        user_id: user.id,
        kind: kind,
        amount_minor: amount,
        outcome: "pending"
      })
  end

  defp recharge(conn, id, amount),
    do:
      post(conn, "/saldo/recargas", %{"recharge" => %{"operation_id" => id, "amount" => amount}})

  defp withdraw(conn, id, amount),
    do:
      post(conn, "/saldo/retiros", %{"withdrawal" => %{"operation_id" => id, "amount" => amount}})

  defp join(user, room),
    do:
      Rooms.join(Scope.for_user(user), room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

  test "concurrent late recharge reconciliation credits once and releases only its own capacity",
       %{users: [user | _], conns: [conn | _]} do
    id = Ecto.UUID.generate()
    control(id, user, "recharge", 500)
    recharge(conn, id, "5,00")
    assert %{available_minor: 2000, incoming_capacity_minor: 500} = Repo.get!(Wallet, user.id)
    {:ok, _} = MockControl.set_outcome(id, "completed")
    results = race(for _ <- 1..4, do: fn -> Payments.process(id) end)
    assert Enum.all?(results, &match?({:ok, %{status: "completed"}}, &1))

    assert %{available_minor: 2500, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, user.id)

    assert [[2]] =
             Repo.query!("SELECT COUNT(*) FROM ledger_entries WHERE operation_id=$1", [
               Ecto.UUID.dump!(id)
             ]).rows

    assert_balanced(user.id)
  end

  test "fractional historical HTTP retries race reconciliation with one exact effect", %{
    users: [user, other],
    conns: [conn, other_conn]
  } do
    id = historical_recharge_fixture(Scope.for_user(user), 1234).id
    control(id, user, "recharge", 1234)
    recharge(conn, id, "12,34")
    {:ok, _} = MockControl.set_outcome(id, "completed")
    fresh = Ecto.UUID.generate()

    results =
      race([
        fn -> recharge(conn, id, "12,34").status end,
        fn -> Payments.process(id) end,
        fn -> recharge(other_conn, id, "12,34").status end,
        fn -> recharge(conn, fresh, "12,34").status end
      ])

    assert [302, {:ok, %{status: "completed"}}, 302, 302] = results
    assert Repo.get(Operation, fresh) == nil
    assert %{available_minor: 3234, incoming_capacity_minor: 0} = Repo.get!(Wallet, user.id)
    assert %{available_minor: 2000, incoming_capacity_minor: 0} = Repo.get!(Wallet, other.id)

    assert [[2]] =
             Repo.query!("SELECT COUNT(*) FROM ledger_entries WHERE operation_id=$1", [
               Ecto.UUID.dump!(id)
             ]).rows

    assert_balanced(user.id)
    assert_balanced(other.id)
  end

  test "start, delayed withdrawal and credit reconciliation conserve independent holds", %{
    users: [first, second],
    conns: [conn | _],
    room: room
  } do
    for user <- [first, second], do: assert({:ok, _} = join(user, room))
    first_token = Accounts.generate_user_session_token(first)
    second_token = Accounts.generate_user_session_token(second)
    {:ok, %{connection: one}} = Rooms.connect(first_token, room.id)
    {:ok, %{connection: two}} = Rooms.connect(second_token, room.id)
    {:ok, _} = Rooms.ready(first_token, one.id, %{"ready" => "true"})
    debit = Ecto.UUID.generate()
    credit = Ecto.UUID.generate()
    control(debit, first, "withdrawal", 500)
    control(credit, first, "recharge", 500)
    withdraw(conn, debit, "5,00")
    {:ok, %{status: "pending"}} = Payments.process(debit)
    recharge(conn, credit, "5,00")
    {:ok, _} = MockControl.set_outcome(debit, "completed")
    {:ok, _} = MockControl.set_outcome(credit, "completed")

    race([
      fn -> Rooms.ready(second_token, two.id, %{"ready" => "true"}) end,
      fn -> Payments.process(debit) end,
      fn -> Payments.process(credit) end,
      fn -> Rooms.tick(room.id) end
    ])

    assert Repo.get!(Rooms.Room, room.id).status == "running"

    assert %{available_minor: 1000, reserved_minor: 0, incoming_capacity_minor: 3000} =
             Repo.get!(Wallet, first.id)

    assert %{available_minor: 1000, reserved_minor: 0, incoming_capacity_minor: 3000} =
             Repo.get!(Wallet, second.id)

    assert Repo.aggregate(from(op in Operation, where: op.parent_id == ^debit), :count) == 1

    assert Repo.aggregate(
             from(p in Rooms.Participation,
               where: p.room_id == ^room.id and not is_nil(p.commit_operation_id)
             ),
             :count
           ) == 2

    assert_balanced(first.id)
    assert_balanced(second.id)
  end

  test "definitive release racing new withdrawal and admission never releases another hold", %{
    users: [user | _],
    conns: [conn | _],
    room: room
  } do
    previous = Ecto.UUID.generate()
    next = Ecto.UUID.generate()
    control(previous, user, "withdrawal", 1200)
    withdraw(conn, previous, "12,00")
    {:ok, %{status: "pending"}} = Payments.process(previous)
    {:ok, _} = MockControl.set_outcome(previous, "failed")

    race([
      fn -> Payments.process(previous) end,
      fn -> withdraw(conn, next, "10,00") end,
      fn -> join(user, room) end,
      fn -> Payments.process(previous) end
    ])

    wallet = Repo.get!(Wallet, user.id)

    joined? =
      Repo.exists?(
        from p in Rooms.Participation,
          where: p.user_id == ^user.id and p.room_id == ^room.id and p.status == "waiting"
      )

    withdrawn? = not is_nil(Repo.get(Operation, next))
    assert wallet.available_minor + wallet.reserved_minor == 2000

    assert wallet.reserved_minor ==
             if(joined?, do: 1000, else: 0) + if(withdrawn?, do: 1000, else: 0)

    assert wallet.incoming_capacity_minor == if(joined?, do: 2000, else: 0)
    assert Repo.get!(Operation, previous).status == "failed"
    assert Repo.aggregate(from(op in Operation, where: op.parent_id == ^previous), :count) == 1
    assert_balanced(user.id)
  end

  defp assert_balanced(id) do
    wallet = Repo.get!(Wallet, id)

    for {field, account} <- [{:available_minor, "available"}, {:reserved_minor, "reserved"}] do
      [[value]] =
        Repo.query!(
          "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account=$1",
          ["user:#{id}:#{account}"]
        ).rows

      assert Map.fetch!(wallet, field) == value
    end

    assert [[true]] =
             Repo.query!(
               "SELECT bool_and(total=0) FROM (SELECT SUM(delta_minor) AS total FROM ledger_entries GROUP BY operation_id) totals"
             ).rows
  end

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
              5_000 -> raise "payment race barrier timed out"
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
