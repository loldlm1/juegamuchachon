defmodule JuegamuchachonWeb.ModeDrainingConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Phoenix.ConnTest
  import Juegamuchachon.AccountsFixtures
  import Juegamuchachon.AdminFixtures
  alias Ecto.Adapters.SQL.Sandbox

  alias Juegamuchachon.{
    Accounts,
    GameFixtures,
    GameRuntime,
    Games,
    Payments,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Match, Participation, Room, Settings}
  alias Juegamuchachon.Wallets.{Operation, Wallet}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def advance(seconds), do: Agent.update(__MODULE__, &DateTime.add(&1, seconds, :second))
  end

  setup do
    :ok = Sandbox.mode(Repo, :auto)
    previous = Repo.get(Settings, 1)
    previous_games = Repo.all(Rooms.GameSettings)
    previous_clock = Application.fetch_env(:juegamuchachon, :clock)
    GameFixtures.runtime_setup()

    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> DateTime.utc_now(:second) end, [name: TestClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, TestClock)

    {:ok, _} =
      Rooms.configure_fixture(%{
        "max_active_rooms" => 2,
        "max_players" => 3,
        "entry_minor" => 1000,
        "fee_basis_points" => 1500,
        "fee_version" => "fixture-fee-v1",
        "rules_version" => "fixture-rules-short-v1"
      })

    Repo.update_all(Settings, set: [competition_enabled: true, practice_enabled: true])

    Repo.update_all(from(s in Rooms.GameSettings, where: s.game_key == "internal-integration"),
      set: [competition_enabled: true, practice_enabled: true]
    )

    tag = rem(System.unique_integer([:positive]), 200)
    owner = mfa_owner(%{build_conn() | remote_ip: {198, 21, tag, 1}})

    actors =
      for _ <- 1..4 do
        user = user_fixture()

        {:ok, _} =
          Wallets.recharge(Scope.for_user(user), %{
            "operation_id" => Ecto.UUID.generate(),
            "amount" => "100,00"
          })

        token = Accounts.generate_user_session_token(user)
        {:ok, identity} = Games.authenticate(token)
        %{user: user, token: token, identity: identity, scope: Scope.for_user(user)}
      end

    {:ok, room} = Rooms.open_fixture_room()
    {:ok, extra} = Rooms.open_fixture_room()
    room_ids = [room.id, extra.id]
    ids = [owner.user.id | Enum.map(actors, & &1.user.id)]

    on_exit(fn ->
      Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Rooms.lock_gate!()
          Repo.delete_all(from r in Room, where: r.id in ^room_ids)
          Repo.delete_all(from receipt in Payments.MockTransfer, where: receipt.user_id in ^ids)
          Repo.delete_all(from op in Operation, where: op.user_id in ^ids)
          Repo.delete_all(from w in Wallet, where: w.user_id in ^ids)
          Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)

          if previous do
            attrs =
              previous
              |> Map.from_struct()
              |> Map.drop([:__meta__, :id, :inserted_at, :updated_at])
              |> Map.to_list()

            Repo.update_all(from(s in Settings, where: s.id == 1), set: attrs)
          else
            Repo.delete_all(Settings)
          end

          Repo.delete_all(Rooms.GameSettings)

          Enum.each(previous_games, fn row ->
            attrs = row |> Map.from_struct() |> Map.delete(:__meta__)
            Repo.insert!(struct(Rooms.GameSettings, attrs))
          end)

          {:ok, :cleaned}
        end)
      end)

      case previous_clock do
        {:ok, value} -> Application.put_env(:juegamuchachon, :clock, value)
        :error -> Application.delete_env(:juegamuchachon, :clock)
      end

      :ok = Sandbox.mode(Repo, :manual)
    end)

    %{owner: owner, actors: actors, room: room, extra: extra}
  end

  test "disable racing the final admission/full start commits one whole roster or cancels all holds",
       %{owner: owner, actors: [one, two, three | _], room: room} do
    connect_actor(one, room)
    connect_actor(two, room)

    results =
      race(fn -> Rooms.lock_gate!() end, [
        fn -> mode(owner.conn) end,
        fn -> with {:ok, _} <- join(three, room), do: Rooms.connect(three.token, room.id) end,
        fn -> Rooms.tick(room.id) end
      ])

    handled(results)
    terminal_start_or_cancel(room, [one, two, three])
    assert {:error, :competition_disabled} = Rooms.open_fixture_room()
  end

  test "disable races a ready trigger and an actually elapsed timer on independent backends", %{
    owner: owner,
    actors: [one, two | _],
    room: room
  } do
    first = connect_actor(one, room)
    second = connect_actor(two, room)

    for _ <- 1..8 do
      TestClock.advance(20)
      {:ok, _} = Rooms.heartbeat(one.token, first.id)
      {:ok, _} = Rooms.heartbeat(two.token, second.id)
    end

    TestClock.advance(21)
    assert Repo.get!(Room, room.id).status == "waiting"

    results =
      race(fn -> Rooms.lock_gate!() end, [
        fn -> mode(owner.conn) end,
        fn -> Rooms.ready(two.token, second.id, %{"ready" => "true"}) end,
        fn -> Rooms.tick(room.id) end
      ])

    handled(results)
    terminal_start_or_cancel(room, [one, two])
  end

  test "a new admission racing disable never retains a seat or debit", %{
    owner: owner,
    actors: [actor | _],
    room: room
  } do
    results =
      race(fn -> Rooms.lock_gate!() end, [fn -> mode(owner.conn) end, fn -> join(actor, room) end])

    handled(results)
    assert Repo.get!(Room, room.id).status == "cancelled"
    refute Repo.get_by(Match, room_id: room.id)

    assert %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
             wallet(actor)

    assert_balanced(actor)
  end

  test "capacity reduction racing start preserves an earlier running match and never ejects a winning start",
       %{owner: owner, actors: [one, two, three, four], room: room, extra: waiting} do
    first = connect_actor(one, room)
    second = connect_actor(two, room)
    {:ok, _} = Rooms.ready(one.token, first.id, %{"ready" => "true"})
    {:ok, _} = Rooms.ready(two.token, second.id, %{"ready" => "true"})
    running = Repo.get!(Room, room.id)
    third = connect_actor(three, waiting)
    fourth = connect_actor(four, waiting)
    {:ok, _} = Rooms.ready(three.token, third.id, %{"ready" => "true"})

    results =
      race(fn -> Rooms.lock_gate!() end, [
        fn -> post(owner.conn, "/admin/salas/configuracion", %{"settings" => future()}) end,
        fn -> Rooms.ready(four.token, fourth.id, %{"ready" => "true"}) end,
        fn -> Rooms.tick(waiting.id) end
      ])

    handled(results)
    assert Repo.get!(Room, room.id) == running
    assert Rooms.GameSettings.get("internal-integration").max_active_rooms == 1
    terminal_start_or_cancel(waiting, [three, four])
    assert Rooms.availability().draining == (Repo.get!(Room, waiting.id).status == "running")
    assert {:error, :room_capacity} = Rooms.open_fixture_room()
  end

  test "policy and saved settlement racing credit/debit completion preserve every independent hold",
       %{owner: owner, actors: [one, two, three | _], room: room, extra: waiting} do
    first = connect_actor(one, room)
    second = connect_actor(two, room)
    {:ok, _} = Rooms.ready(one.token, first.id, %{"ready" => "true"})
    {:ok, _} = Rooms.ready(two.token, second.id, %{"ready" => "true"})
    match = Repo.get_by!(Match, room_id: room.id)
    GameFixtures.Clock.advance(10_000)
    {:ok, _} = GameRuntime.advance(match.id)
    connect_actor(three, waiting)
    debit = pending(three, "withdrawal", 2000)

    {:ok, _} =
      Payments.request_withdrawal(three.scope, %{"operation_id" => debit, "amount" => "20,00"})

    {:ok, _} = Payments.process(debit)
    credit = pending(three, "recharge", 500)
    {:ok, _} = Wallets.recharge(three.scope, %{"operation_id" => credit, "amount" => "5,00"})
    {:ok, _} = Payments.MockControl.set_outcome(debit, "completed")
    {:ok, _} = Payments.MockControl.set_outcome(credit, "completed")

    lock = fn ->
      Rooms.lock_gate!()
      Repo.one!(from w in Wallet, where: w.user_id == ^three.user.id, lock: "FOR UPDATE")
    end

    results =
      race(lock, [
        fn -> mode(owner.conn) end,
        fn -> Settlements.settle(match.id) end,
        fn -> Payments.process(debit) end,
        fn -> Payments.process(credit) end
      ])

    handled(results)
    assert Repo.get!(Match, match.id).status == "settled"
    assert Repo.get!(Room, waiting.id).status == "cancelled"
    assert %{available_minor: 8500, reserved_minor: 0, incoming_capacity_minor: 0} = wallet(three)

    for actor <- [one, two] do
      assert %{available_minor: 9850, reserved_minor: 0, incoming_capacity_minor: 0} =
               wallet(actor)

      assert Repo.aggregate(
               from(op in Operation,
                 where: op.user_id == ^actor.user.id and op.kind == "match_settlement"
               ),
               :count
             ) == 1
    end

    for actor <- [one, two, three], do: assert_balanced(actor)
  end

  test "concurrent policy edits cannot resurrect cancelled waiting seats or release twice", %{
    owner: owner,
    actors: [actor | _],
    room: room
  } do
    connect_actor(actor, room)

    handled(
      race(fn -> Rooms.lock_gate!() end, [
        fn -> mode(owner.conn) end,
        fn -> mode(owner.conn, true, false) end
      ])
    )

    assert Repo.get!(Room, room.id).status == "cancelled"

    assert %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
             wallet(actor)

    assert Repo.aggregate(
             from(op in Operation,
               where: op.user_id == ^actor.user.id and op.kind == "room_cancellation"
             ),
             :count
           ) == 1
  end

  test "disable racing last-tab loss and polling releases one owned reservation", %{
    owner: owner,
    actors: [actor | _],
    room: room
  } do
    connection = connect_actor(actor, room)

    handled(
      race(fn -> Rooms.lock_gate!() end, [
        fn -> mode(owner.conn) end,
        fn -> Rooms.disconnect(connection.id) end,
        fn -> Rooms.tick(room.id) end
      ])
    )

    assert Repo.get!(Room, room.id).status == "cancelled"

    assert %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
             wallet(actor)

    assert Repo.aggregate(
             from(op in Operation,
               where:
                 op.user_id == ^actor.user.id and op.kind in ["room_release", "room_cancellation"]
             ),
             :count
           ) == 1

    assert_balanced(actor)
  end

  defp terminal_start_or_cancel(room, actors) do
    case Repo.get!(Room, room.id).status do
      "running" ->
        assert Repo.get_by!(Match, room_id: room.id)

        assert Repo.aggregate(
                 from(p in Participation, where: p.room_id == ^room.id and p.status == "running"),
                 :count
               ) == length(actors)

        for actor <- actors do
          assert %{available_minor: 9000, reserved_minor: 0, incoming_capacity_minor: capacity} =
                   wallet(actor)

          assert capacity == room.entry_minor * room.max_players
        end

      "cancelled" ->
        refute Repo.get_by(Match, room_id: room.id)

        for actor <- actors,
            do:
              assert(
                %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
                  wallet(actor)
              )
    end

    for actor <- actors, do: assert_balanced(actor)
  end

  defp wallet(actor), do: Repo.get!(Wallet, actor.user.id)

  defp join(actor, room),
    do:
      Rooms.join(actor.scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

  defp connect_actor(actor, room) do
    {:ok, _} = join(actor, room)
    {:ok, %{connection: connection}} = Rooms.connect(actor.token, room.id)
    connection
  end

  defp mode(conn, competition \\ false, practice \\ true),
    do:
      post(conn, "/admin/salas/disponibilidad", %{
        "modes" => %{
          "competition_enabled" => to_string(competition),
          "practice_enabled" => to_string(practice)
        }
      })

  defp future,
    do: %{
      "max_active_rooms" => "1",
      "min_players" => "2",
      "max_players" => "3",
      "entry_amount" => "10,00",
      "fee_percent" => "15,00",
      "fee_version" => "fixture-fee-v1",
      "rules_version" => "fixture-rules-short-v1"
    }

  defp pending(actor, kind, amount) do
    id = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(id, %{
        user_id: actor.user.id,
        kind: kind,
        amount_minor: amount,
        outcome: "pending"
      })

    id
  end

  defp assert_balanced(actor) do
    for {field, account} <- [{:available_minor, "available"}, {:reserved_minor, "reserved"}] do
      [[sum]] =
        Repo.query!(
          "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account=$1",
          ["user:#{actor.user.id}:#{account}"]
        ).rows

      assert sum == Map.fetch!(wallet(actor), field)
    end

    assert [[true]] =
             Repo.query!(
               "SELECT bool_and(total=0) FROM (SELECT SUM(delta_minor) AS total FROM ledger_entries GROUP BY operation_id) totals"
             ).rows
  end

  defp handled(results) do
    assert Enum.all?(results, fn result ->
             match?({:ok, _}, result) or match?({:http, 302}, result) or
               result in [
                 {:error, :competition_disabled},
                 {:error, :room_unavailable},
                 {:error, :already_started},
                 {:error, :not_connected},
                 {:error, :not_participant}
               ]
           end)
  end

  defp race(lock, functions) do
    parent = self()

    held =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Repo.transact(fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            lock.()
            send(parent, {:held, backend})

            receive do
              :release -> {:ok, :released}
            after
              15000 -> raise "policy lock release timed out"
            end
          end)
        end)
      end)

    assert_receive {:held, held_backend}, 5000

    tasks =
      for fun <- functions do
        task =
          Task.async(fn ->
            Sandbox.unboxed_run(Repo, fn ->
              [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
              Repo.query!("SET statement_timeout='12s'")
              send(parent, {:ready, self(), backend})

              receive do
                :go -> :ok
              after
                5000 -> raise "policy command barrier timed out"
              end

              try do
                capture(fun)
              after
                Repo.query!("RESET statement_timeout")
              end
            end)
          end)

        assert_receive {:ready, pid, backend}, 5000
        assert pid == task.pid
        {task, backend}
      end

    assert length(Enum.uniq([held_backend | Enum.map(tasks, &elem(&1, 1))])) == length(tasks) + 1

    try do
      Enum.each(tasks, fn {task, _} -> send(task.pid, :go) end)
      deadline = System.monotonic_time(:millisecond) + 5000
      assert wait_blocked(tasks, deadline)
      send(held.pid, :release)
      values = Enum.map(tasks, fn {task, _} -> Task.await(task, 15000) end)
      assert {:ok, :released} = Task.await(held, 15000)
      values
    after
      send(held.pid, :release)
      if Process.alive?(held.pid), do: Task.shutdown(held, :brutal_kill)
      for {task, _} <- tasks, Process.alive?(task.pid), do: Task.shutdown(task, :brutal_kill)
    end
  end

  defp wait_blocked(tasks, deadline) do
    blocked =
      Enum.all?(tasks, fn {_, pid} ->
        [[count]] = Repo.query!("SELECT cardinality(pg_blocking_pids($1::int))", [pid]).rows
        count > 0
      end)

    cond do
      blocked ->
        true

      System.monotonic_time(:millisecond) >= deadline ->
        false

      true ->
        Process.sleep(10)
        wait_blocked(tasks, deadline)
    end
  end

  defp capture(fun) do
    case fun.() do
      %Plug.Conn{status: status} -> {:http, status}
      {:ok, value} -> {:ok, value}
      {:error, reason} -> {:error, reason}
    end
  rescue
    error in Postgrex.Error -> {:raised, Postgrex.Error, error.postgres[:code]}
    error -> {:raised, error.__struct__}
  end
end
