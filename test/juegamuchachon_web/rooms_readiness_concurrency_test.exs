defmodule JuegamuchachonWeb.RoomsReadinessConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Accounts, Admin, Clock, Money, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.{Scope, User, UserToken}
  alias Juegamuchachon.Rooms.{Connection, Match, Participation, Room, Settings}
  alias Juegamuchachon.Wallets.{Entry, Operation, Wallet}

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def advance(seconds), do: Agent.update(__MODULE__, &DateTime.add(&1, seconds, :second))
  end

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    now = DateTime.utc_now(:second)

    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> now end, [name: TestClock]]}
    })

    previous =
      Map.new(
        [:clock, :rooms_fixture_enabled, :rooms_runtime_enabled],
        &{&1, Application.fetch_env(:juegamuchachon, &1)}
      )

    Application.put_env(:juegamuchachon, :clock, TestClock)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)

    actors =
      for _ <- 1..4 do
        user = user_fixture()

        actor = %{
          user: user,
          scope: Scope.for_user(user),
          token: Accounts.generate_user_session_token(user)
        }

        {:ok, _} = credit(actor, 10_000)
        actor
      end

    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 4, "entry_minor" => 1000})
    {:ok, room} = Rooms.open_fixture_room()
    ids = Enum.map(actors, & &1.user.id)

    on_exit(fn ->
      Enum.each(previous, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Repo.delete_all(from r in Room, where: r.id == ^room.id)
          Repo.delete_all(from op in Operation, where: op.user_id in ^ids)
          Repo.delete_all(from w in Wallet, where: w.user_id in ^ids)
          Repo.delete_all(from u in User, where: u.id in ^ids)
          Repo.delete_all(Settings)
          {:ok, :cleaned}
        end)
      end)
    end)

    %{actors: actors, room: room}
  end

  test "simultaneous ready and repeated ticks commit one frozen roster; running reconnect does not release",
       %{actors: [a, b, c | _] = actors, room: room} do
    [ca, cb] = for actor <- [a, b], do: join_and_connect(actor, room)

    assert_handled(
      race([
        fn -> Rooms.ready(a.token, ca.id, %{"ready" => "true"}) end,
        fn -> Rooms.ready(b.token, cb.id, %{"ready" => "true"}) end,
        fn -> Rooms.tick(room.id) end,
        fn -> Rooms.tick(room.id) end
      ])
    )

    roster = assert_started_once(room, actors)
    assert Enum.sort(roster) == Enum.sort([a.user.id, b.user.id])

    assert_handled(
      race([
        fn -> Rooms.disconnect(ca.id) end,
        fn -> Rooms.disconnect(cb.id) end,
        fn -> Rooms.tick(room.id) end
      ])
    )

    token = Accounts.generate_user_session_token(a.user)
    assert {:ok, _} = Rooms.connect(token, room.id)
    assert {:error, :room_unavailable} = admit(c, room)
    assert assert_started_once(room, actors) == roster
  end

  test "coherent named reads race release and admission without reviving an old scope",
       %{actors: [a, b, c | _], room: room} do
    ca = join_and_connect(a, room)
    _cb = join_and_connect(b, room)
    pa = Repo.get!(Participation, ca.participation_id)

    assert_handled(
      race([
        fn ->
          assert {:ok, snapshot} = Rooms.snapshot(b.token, room.id)
          assert_coherent_roster(snapshot)
          {:ok, :observed}
        end,
        fn -> Rooms.leave(a.scope, room.id, %{"operation_id" => Ecto.UUID.generate()}) end,
        fn -> admit(c, room) end
      ])
    )

    assert {:ok, current} = Rooms.snapshot(b.token, room.id)
    assert_coherent_roster(current)
    assert Enum.map(current.roster.rows, & &1.name) == [b.user.username, c.user.username]

    assert {:ok, %{roster: nil, roster_access: :obsolete}} =
             Rooms.snapshot(a.token, room.id, pa.id)

    assert operations(a, "room_release") == 1
    assert operations(a, "room_commit") == 0
    assert Repo.get!(Wallet, a.user.id).available_minor == 10_000

    for actor <- [b, c] do
      assert %{available_minor: 9000, reserved_minor: 1000, incoming_capacity_minor: 3000} =
               Repo.get!(Wallet, actor.user.id)

      assert operations(actor, "room_reservation") == 1
      assert operations(actor, "room_commit") == 0
      assert operations(actor, "room_release") == 0
    end
  end

  test "named reads racing start observe one phase and frozen roster with one charge",
       %{actors: [a, b | _] = actors, room: room} do
    ca = join_and_connect(a, room)
    cb = join_and_connect(b, room)
    assert {:ok, _} = Rooms.ready(b.token, cb.id, %{"ready" => "true"})

    assert_handled(
      race([
        fn ->
          assert {:ok, snapshot} = Rooms.snapshot(a.token, room.id, ca.participation_id)
          assert_coherent_roster(snapshot)
          {:ok, :observed}
        end,
        fn -> Rooms.ready(a.token, ca.id, %{"ready" => "true"}) end,
        fn -> Rooms.tick(room.id) end
      ])
    )

    assert_started_once(room, actors)
    assert {:ok, %{roster: %{phase: "running"}} = current} = Rooms.snapshot(a.token, room.id)
    assert_coherent_roster(current)
    assert {:ok, _} = Rooms.connect(a.token, room.id)
    assert operations(a, "room_commit") == 1
  end

  defp assert_coherent_roster(%{roster: roster} = snapshot) do
    assert roster.phase == snapshot.room.status
    assert roster.deadline == snapshot.room.countdown_deadline
    assert roster.terms.entry_minor == snapshot.room.entry_minor
    assert roster.counts.occupied == length(roster.rows)
    assert roster.counts.connected == Enum.count(roster.rows, & &1.connected)
    assert roster.counts.ready == Enum.count(roster.rows, &(&1.ready == true))
    assert Enum.count(roster.rows, & &1.is_self) == 1
    assert snapshot.occupancy == roster.counts.occupied
    assert snapshot.connected_count == roster.counts.connected
    assert snapshot.ready_count == roster.counts.ready
  end

  test "ready tick new admission and leave resolve to one whole frozen match", %{
    actors: [a, b, c, d] = actors,
    room: room
  } do
    [ca, cb, cc] = for actor <- [a, b, c], do: join_and_connect(actor, room)
    assert {:ok, _} = Rooms.ready(b.token, cb.id, %{"ready" => "true"})
    assert {:ok, _} = Rooms.ready(c.token, cc.id, %{"ready" => "true"})

    results =
      race([
        fn -> Rooms.ready(a.token, ca.id, %{"ready" => "true"}) end,
        fn -> Rooms.tick(room.id) end,
        fn -> admit(d, room) end,
        fn -> Rooms.leave(a.scope, room.id, %{"operation_id" => Ecto.UUID.generate()}) end
      ])

    assert_handled(results)
    roster = assert_started_once(room, actors)
    assert b.user.id in roster and c.user.id in roster
    assert length(roster) in 2..4

    assert {:error, :already_started} =
             Rooms.leave(b.scope, room.id, %{"operation_id" => Ecto.UUID.generate()})

    assert {:ok, _} = Rooms.tick(room.id)
    assert assert_started_once(room, actors) == roster
  end

  test "the exact server deadline beats racing late join leave and duplicate starts", %{
    actors: [a, b, c, d] = actors,
    room: room
  } do
    connected = for actor <- [a, b, c], do: {actor, join_and_connect(actor, room)}
    deadline = Repo.get!(Room, room.id).countdown_deadline

    for _ <- 1..17 do
      TestClock.advance(10)

      for {actor, connection} <- connected,
          do: assert({:ok, _} = Rooms.heartbeat(actor.token, connection.id))
    end

    TestClock.advance(10)
    assert Clock.utc_now() == deadline
    [{_, ca} | _] = connected

    assert_handled(
      race([
        fn -> Rooms.tick(room.id) end,
        fn -> Rooms.tick(room.id) end,
        fn -> Rooms.ready(a.token, ca.id, %{"ready" => "true"}) end,
        fn -> admit(d, room) end,
        fn -> Rooms.leave(a.scope, room.id, %{"operation_id" => Ecto.UUID.generate()}) end
      ])
    )

    assert Repo.get!(Room, room.id).started_at == deadline

    assert Enum.sort(assert_started_once(room, actors)) ==
             Enum.sort([a.user.id, b.user.id, c.user.id])
  end

  test "a socket racing the initial lease deadline cannot revive an abandoned reservation", %{
    actors: [a | _],
    room: room
  } do
    assert {:ok, _} = admit(a, room)
    TestClock.advance(30)

    results =
      race([
        fn -> Rooms.connect(a.token, room.id) end,
        fn -> Rooms.tick(room.id) end,
        fn -> Rooms.tick(room.id) end
      ])

    assert_handled(results)
    assert hd(results) == {:error, :not_participant}

    assert %{available_minor: 10_000, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, a.user.id)

    assert Repo.aggregate(from(m in Match, where: m.room_id == ^room.id), :count) == 0
    assert operations(a, "room_release") == 1
    assert operations(a, "room_commit") == 0
  end

  test "revocation races do not remove another valid owned tab or revive the revoked session", %{
    actors: [a | _],
    room: room
  } do
    first = join_and_connect(a, room)
    live_token = Accounts.generate_user_session_token(a.user)
    assert {:ok, %{connection: live}} = Rooms.connect(live_token, room.id)

    assert_handled(
      race([
        fn -> Accounts.delete_user_session_token(a.token) end,
        fn -> Rooms.ready(a.token, first.id, %{"ready" => "true"}) end,
        fn -> Rooms.heartbeat(a.token, first.id) end,
        fn -> Rooms.tick(room.id) end
      ])
    )

    assert {:ok, _} = Rooms.tick(room.id)
    assert is_nil(Repo.get(Connection, first.id))
    assert Repo.get(Connection, live.id)

    for action <- [
          fn -> Rooms.connect(a.token, room.id) end,
          fn -> Rooms.ready(a.token, first.id, %{"ready" => "true"}) end,
          fn -> Rooms.heartbeat(a.token, first.id) end
        ],
        do: assert(action.() == {:error, :ineligible})

    assert {:ok, _} = Rooms.heartbeat(live_token, live.id)
    assert Repo.get!(Wallet, a.user.id).reserved_minor == 1000
    assert {:ok, _} = Rooms.disconnect(live.id)
    assert Repo.get!(Wallet, a.user.id).available_minor == 10_000
    assert operations(a, "room_release") == 1
  end

  test "an expired token cannot ready heartbeat or connect while another valid tab survives", %{
    actors: [a | _],
    room: room
  } do
    first = join_and_connect(a, room)
    token = Accounts.generate_user_session_token(a.user)
    assert {:ok, %{connection: live}} = Rooms.connect(token, room.id)
    expired = DateTime.add(Clock.utc_now(), -15 * 86_400, :second)
    Repo.update_all(from(t in UserToken, where: t.token == ^a.token), set: [inserted_at: expired])

    results =
      race([
        fn -> Rooms.ready(a.token, first.id, %{"ready" => "true"}) end,
        fn -> Rooms.heartbeat(a.token, first.id) end,
        fn -> Rooms.connect(a.token, room.id) end,
        fn -> Rooms.tick(room.id) end,
        fn -> Rooms.heartbeat(token, live.id) end
      ])

    assert Enum.take(results, 3) == List.duplicate({:error, :ineligible}, 3)
    assert_handled(results)
    assert Repo.get(Connection, live.id)
    assert is_nil(Repo.get(Connection, first.id))
    assert Repo.get!(Wallet, a.user.id).reserved_minor == 1000
    assert {:ok, _} = Rooms.disconnect(live.id)
    assert operations(a, "room_release") == 1
  end

  test "start preserves maximum award headroom against a simultaneous free recharge", %{
    actors: [a, b | _] = actors,
    room: room
  } do
    funding = Money.max_minor() - room.entry_minor * (room.max_players - 1)
    assert {:ok, _} = credit(a, funding - 10_000)
    ca = join_and_connect(a, room)
    cb = join_and_connect(b, room)
    assert {:ok, _} = Rooms.ready(b.token, cb.id, %{"ready" => "true"})
    rejected_id = Ecto.UUID.generate()

    results =
      race([
        fn -> Rooms.ready(a.token, ca.id, %{"ready" => "true"}) end,
        fn -> Rooms.tick(room.id) end,
        fn -> Wallets.recharge(a.scope, %{"amount" => "1", "operation_id" => rejected_id}) end
      ])

    assert_handled(results)
    assert List.last(results) == {:error, :invalid_amount}
    assert is_nil(Repo.get(Operation, rejected_id))
    assert_started_once(room, actors, %{a.user.id => funding})
    wallet = Repo.get!(Wallet, a.user.id)

    assert wallet.available_minor + wallet.reserved_minor + wallet.incoming_capacity_minor ==
             Money.max_minor()
  end

  # Before the fix, pruning held the old child row while waiting for the wallet;
  # token deletion waited for that child, then reconnect waited for the token.
  @tag :lease_deadlock
  test "token revocation cannot deadlock with pruning an old tab then connecting another", %{
    actors: [a | _],
    room: room
  } do
    old = join_and_connect(a, room)
    TestClock.advance(10)
    assert {:ok, %{connection: current}} = Rooms.connect(a.token, room.id)
    TestClock.advance(25)
    assert DateTime.before?(old.expires_at, Clock.utc_now())
    assert DateTime.after?(current.expires_at, Clock.utc_now())
    parent = self()

    {held, hold_pid} =
      command(fn ->
        Repo.transact(fn ->
          Repo.one!(from w in Wallet, where: w.user_id == ^a.user.id, lock: "FOR UPDATE")
          send(parent, :wallet_held)
          await_release()
          {:ok, :released}
        end)
      end)

    try do
      assert_receive :wallet_held, 5000
      {connecting, connecting_pid} = command(fn -> Rooms.connect(a.token, room.id) end)
      assert wait_until(fn -> blocked_by?(connecting_pid, hold_pid) end)
      {revoking, revoking_pid} = command(fn -> Accounts.delete_user_session_token(a.token) end)
      assert length(Enum.uniq([hold_pid, connecting_pid, revoking_pid])) == 3
      observed = await_done_or_block(revoking, revoking_pid, connecting_pid)
      send(held.pid, :release)
      assert Task.await(held, 10_000) == :ok

      revoked =
        case observed do
          {:done, result} -> result
          :blocked -> Task.await(revoking, 10_000)
        end

      connected = Task.await(connecting, 10_000)
      assert_handled([revoked, connected])
      assert revoked == :ok

      assert connected in [
               {:error, :ineligible},
               {:error, :not_participant},
               {:error, :not_connected}
             ]

      assert {:ok, _} = Rooms.tick(room.id)
      assert Repo.get!(Wallet, a.user.id).reserved_minor == 0
      assert operations(a, "room_release") == 1
    after
      send(held.pid, :release)
    end
  end

  # NO KEY UPDATE permits a caller KEY SHARE but holds recovery at its token.
  # Recovery already owns User FOR UPDATE when the room command begins.
  @tag :auth_lock_order
  test "actual owner MFA recovery and room start keep compatible User Token and child lock order",
       %{actors: [a, b | _] = actors, room: room} do
    {:ok, _} = Admin.promote_owner(a.user.email)
    session_id = Admin.session_id(a.token)
    {:ok, secret} = Admin.begin_enrollment(session_id)

    {:ok, [code | _]} =
      Admin.confirm_enrollment(
        session_id,
        NimbleTOTP.verification_code(secret, time: Clock.utc_now())
      )

    ca = join_and_connect(a, room)
    cb = join_and_connect(b, room)
    assert {:ok, _} = Rooms.ready(b.token, cb.id, %{"ready" => "true"})
    token_row = Repo.get!(UserToken, session_id)
    parent = self()

    {held, hold_pid} =
      command(fn ->
        Repo.transact(fn ->
          Repo.one!(from t in UserToken, where: t.id == ^token_row.id, lock: "FOR NO KEY UPDATE")
          send(parent, :token_held)
          await_release()
          {:ok, :released}
        end)
      end)

    try do
      assert_receive :token_held, 5000
      {recovery, recovery_pid} = command(fn -> Admin.recover_session(session_id, code) end)
      assert wait_until(fn -> blocked_by?(recovery_pid, hold_pid) end)
      {ready, ready_pid} = command(fn -> Rooms.ready(a.token, ca.id, %{"ready" => "true"}) end)
      assert wait_until(fn -> blocked_by?(ready_pid, recovery_pid) end)
      assert length(Enum.uniq([hold_pid, recovery_pid, ready_pid])) == 3
      send(held.pid, :release)
      assert Task.await(held, 10_000) == :ok
      assert Task.await(recovery, 10_000) == :ok
      assert_handled([Task.await(ready, 10_000)])
      assert {:ok, _} = Rooms.tick(room.id)

      case Repo.get!(Room, room.id).status do
        "running" ->
          assert_started_once(room, actors)

        "waiting" ->
          assert Repo.get!(Wallet, a.user.id).reserved_minor == 0
          assert operations(a, "room_commit") == 0
          assert Repo.get!(Wallet, b.user.id).reserved_minor == 1000
      end
    after
      send(held.pid, :release)
    end
  end

  defp admit(actor, room),
    do:
      Rooms.join(actor.scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

  defp join_and_connect(actor, room) do
    assert {:ok, _} = admit(actor, room)
    assert {:ok, %{connection: connection}} = Rooms.connect(actor.token, room.id)
    connection
  end

  defp credit(actor, amount),
    do:
      Wallets.recharge(actor.scope, %{
        "amount" =>
          "#{div(amount, 100)},#{String.pad_leading(Integer.to_string(rem(amount, 100)), 2, "0")}",
        "operation_id" => Ecto.UUID.generate()
      })

  defp operations(actor, kind),
    do:
      Repo.aggregate(
        from(o in Operation, where: o.user_id == ^actor.user.id and o.kind == ^kind),
        :count
      )

  defp assert_started_once(room, actors, funding \\ %{}) do
    [match] = Repo.all(from m in Match, where: m.room_id == ^room.id)
    assert %{status: "running", countdown_deadline: nil} = Repo.get!(Room, room.id)

    participants =
      Repo.all(
        from p in Participation,
          where: p.room_id == ^room.id and p.status == "running",
          order_by: p.user_id
      )

    assert length(participants) in 2..room.max_players

    assert Enum.all?(
             participants,
             &(&1.match_id == match.id and not is_nil(&1.commit_operation_id))
           )

    roster = Enum.map(participants, & &1.user_id)
    assert length(Enum.uniq(roster)) == length(roster)

    for actor <- actors do
      wallet = Repo.get!(Wallet, actor.user.id)
      initial = Map.get(funding, actor.user.id, 10_000)

      if actor.user.id in roster do
        assert {wallet.available_minor, wallet.reserved_minor, wallet.incoming_capacity_minor} ==
                 {initial - room.entry_minor, 0, room.max_players * room.entry_minor}

        assert operations(actor, "room_commit") == 1
      else
        assert {wallet.available_minor, wallet.reserved_minor, wallet.incoming_capacity_minor} ==
                 {initial, 0, 0}

        assert operations(actor, "room_commit") == 0
      end

      assert wallet.available_minor + wallet.reserved_minor + wallet.incoming_capacity_minor <=
               Money.max_minor()
    end

    ids = Enum.map(participants, & &1.commit_operation_id)
    entries = Repo.all(from e in Entry, where: e.operation_id in ^ids)
    assert length(entries) == length(roster) * 2

    assert Enum.all?(Enum.group_by(entries, & &1.operation_id), fn {_, legs} ->
             Enum.sum(Enum.map(legs, & &1.delta_minor)) == 0
           end)

    assert Enum.sum(for e <- entries, e.account == "match:#{match.id}:pot", do: e.delta_minor) ==
             length(roster) * room.entry_minor

    roster
  end

  defp race(functions) do
    commands = Enum.map(functions, &prepared_command/1)
    assert length(Enum.uniq(Enum.map(commands, &elem(&1, 1)))) == length(functions)
    Enum.each(commands, fn {task, _} -> send(task.pid, :go) end)
    Enum.map(commands, fn {task, _} -> Task.await(task, 15_000) end)
  end

  defp command(fun) do
    {task, backend} = prepared_command(fun)
    send(task.pid, :go)
    {task, backend}
  end

  # Every contender owns a real checkout through its command and commit.
  defp prepared_command(fun) do
    parent = self()

    task =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
          Repo.query!("SET statement_timeout = '12s'")
          send(parent, {:db_ready, self(), backend})

          receive do
            :go -> :ok
          after
            5000 -> raise "command barrier timeout"
          end

          try do
            capture(fun)
          after
            Repo.query!("RESET statement_timeout")
          end
        end)
      end)

    assert_receive {:db_ready, pid, backend}, 5000
    assert pid == task.pid
    {task, backend}
  end

  # Preserve PostgreSQL failure kinds without printing tokens or recovery codes.
  defp capture(fun) do
    case fun.() do
      {:ok, _} -> :ok
      {:error, reason} -> {:error, reason}
      :ok -> :ok
    end
  rescue
    exception ->
      case exception do
        %Postgrex.Error{postgres: %{code: code}} -> {:raised, Postgrex.Error, code}
        _ -> {:raised, exception.__struct__, nil}
      end
  catch
    :exit, _ -> {:raised, :exit, :connection_process_failure}
  end

  defp assert_handled(results) do
    assert Enum.all?(results, fn
             :ok ->
               true

             {:error, reason} ->
               reason in [
                 :already_started,
                 :not_connected,
                 :ineligible,
                 :not_participant,
                 :room_unavailable,
                 :room_full,
                 :already_left,
                 :invalid_amount
               ]

             _ ->
               false
           end),
           "all racing commands must return handled results: #{inspect(results)}"
  end

  defp await_release do
    receive do
      :release -> :ok
    after
      15_000 -> raise "held-lock release timeout"
    end
  end

  defp blocked_by?(backend, blocker) do
    [[blocked]] =
      Repo.query!("SELECT $2::int = ANY(pg_blocking_pids($1::int))", [backend, blocker]).rows

    blocked
  end

  defp await_done_or_block(task, backend, blocker) do
    deadline = System.monotonic_time(:millisecond) + 4000
    await_done_or_block(task, backend, blocker, deadline)
  end

  defp await_done_or_block(task, backend, blocker, deadline) do
    case Task.yield(task, 0) do
      {:ok, result} ->
        {:done, result}

      nil ->
        cond do
          blocked_by?(backend, blocker) ->
            :blocked

          System.monotonic_time(:millisecond) >= deadline ->
            flunk("revocation neither completed nor reached its expected lock")

          true ->
            Process.sleep(10)
            await_done_or_block(task, backend, blocker, deadline)
        end
    end
  end

  defp wait_until(predicate),
    do: wait_until(predicate, System.monotonic_time(:millisecond) + 4000)

  defp wait_until(predicate, deadline) do
    cond do
      predicate.() ->
        true

      System.monotonic_time(:millisecond) >= deadline ->
        false

      true ->
        Process.sleep(10)
        wait_until(predicate, deadline)
    end
  end
end
