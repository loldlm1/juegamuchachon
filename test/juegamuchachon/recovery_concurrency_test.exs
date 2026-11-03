defmodule Juegamuchachon.RecoveryConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  alias Ecto.Adapters.SQL.Sandbox

  alias Juegamuchachon.{
    Accounts,
    GameFixtures,
    GameRuntime,
    Repo,
    Rooms,
    Recovery,
    Games,
    Settlements,
    Payments,
    Wallets
  }

  alias Rooms.{Match, Room, Settings, Participation}
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  setup do
    :ok = Sandbox.mode(Repo, :auto)
    previous = Repo.get(Settings, 1)
    previous_games = Repo.all(Rooms.GameSettings)
    GameFixtures.runtime_setup()
    fixture = GameFixtures.game_fixture()
    {:ok, extra} = Rooms.open_fixture_room()
    ids = Enum.map(fixture.actors, & &1.user.id)
    rooms = [fixture.room.id, extra.id]
    :ok = :sys.suspend(Recovery.Worker)

    on_exit(fn ->
      Application.put_env(:juegamuchachon, :game_recovery_enabled, false)
      Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Rooms.lock_gate!()
          Repo.delete_all(from r in Room, where: r.id in ^rooms)
          Repo.delete_all(from o in Operation, where: o.user_id in ^ids)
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

      :sys.resume(Recovery.Worker)
      :ok = Sandbox.mode(Repo, :manual)
    end)

    Map.put(fixture, :extra, extra)
  end

  test "temporary persistence failure while marking a dead session is retried without a runtime restart",
       %{match: match} do
    :ok = :sys.resume(Recovery.Worker)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    owner = self()
    handler = {:recovery_marker_fault, make_ref()}

    :ok =
      :telemetry.attach(
        handler,
        [:juegamuchachon, :game, :interruption_pending],
        fn _, _, metadata, _ -> send(owner, {:marker_pending, metadata.match_id}) end,
        nil
      )

    manager = Process.whereis(GameRuntime.Manager)
    Repo.query!("ALTER TABLE matches RENAME TO recovery_fault_matches")

    try do
      Process.exit(GameRuntime.pid(match.id), :kill)
      assert_receive {:marker_pending, id}, 2000
      assert id == match.id
    after
      Repo.query!("ALTER TABLE recovery_fault_matches RENAME TO matches")
      :telemetry.detach(handler)
    end

    assert eventually(fn -> Repo.get!(Match, match.id).status == "refunded" end)
    assert Process.whereis(GameRuntime.Manager) == manager
    assert Repo.get!(Match, match.id).financial_receipt["fee_minor"] == 0
  end

  test "four PostgreSQL recovery retries create only one refund per original entry", fixture do
    interrupted(fixture)

    results =
      race(
        fn -> Rooms.lock_gate!() end,
        for(_ <- 1..4, do: fn -> Recovery.recover(fixture.match.id) end)
      )

    assert results == List.duplicate({:ok, "refunded"}, 4)
    assert_financial(fixture, "refunded")
  end

  test "saved-result recovery and normal settlement choose one completed financial result",
       fixture do
    GameFixtures.Clock.advance(10_000)
    {:ok, _} = GameRuntime.advance(fixture.match.id)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)

    results =
      race(fn -> Rooms.lock_gate!() end, [
        fn -> Recovery.recover(fixture.match.id) end,
        fn -> Settlements.settle(fixture.match.id) end,
        fn -> Recovery.recover(fixture.match.id) end
      ])

    assert results == List.duplicate({:ok, "settled"}, 3)
    assert_financial(fixture, "settled")
  end

  test "late payment resolutions and duplicate recovery preserve every independent hold",
       %{actors: [actor | _]} = fixture do
    scope = Juegamuchachon.Accounts.Scope.for_user(actor.user)
    credit = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(credit, %{
        user_id: actor.user.id,
        kind: "recharge",
        amount_minor: 1234,
        outcome: "pending"
      })

    Juegamuchachon.WalletsFixtures.historical_recharge_fixture(scope, 1234, credit)
    {:ok, _} = Wallets.recharge(scope, %{"amount" => "12,34", "operation_id" => credit})
    debit = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(debit, %{
        user_id: actor.user.id,
        kind: "withdrawal",
        amount_minor: 234,
        outcome: "pending"
      })

    {:ok, _} = Payments.request_withdrawal(scope, %{"amount" => "2,34", "operation_id" => debit})
    {:ok, _} = Payments.process(debit)
    {:ok, _} = Payments.MockControl.set_outcome(credit, "completed")
    {:ok, _} = Payments.MockControl.set_outcome(debit, "failed")
    interrupted(fixture)

    held = fn ->
      Repo.one!(from w in Wallet, where: w.user_id == ^actor.user.id, lock: "FOR UPDATE")
    end

    assert [{:ok, "refunded"}, {:ok, "completed"}, {:ok, "failed"}, {:ok, "refunded"}] =
             race(held, [
               fn -> Recovery.recover(fixture.match.id) end,
               fn -> Payments.process(credit) end,
               fn -> Payments.process(debit) end,
               fn -> Recovery.recover(fixture.match.id) end
             ])

    assert %{available_minor: 11234, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, actor.user.id)

    assert_financial(fixture, "refunded")
  end

  test "a newly accepted room hold survives late leave and repeated recovery of the earlier match",
       %{actors: [actor | _]} = fixture do
    interrupted(fixture)
    scope = Juegamuchachon.Accounts.Scope.for_user(actor.user)

    [refund, joined, leave] =
      race(fn -> Rooms.lock_gate!() end, [
        fn -> Recovery.recover(fixture.match.id) end,
        fn ->
          Rooms.join(scope, fixture.extra.id, %{
            "operation_id" => Ecto.UUID.generate(),
            "quote_id" => fixture.extra.id
          })
        end,
        fn -> Rooms.leave(scope, fixture.room.id, %{"operation_id" => Ecto.UUID.generate()}) end
      ])

    assert refund == {:ok, "refunded"}
    assert joined in [{:ok, "waiting"}, {:error, :already_participating}]
    assert leave == {:error, :already_started}
    {:ok, _} = Recovery.recover(fixture.match.id)
    wallet = Repo.get!(Wallet, actor.user.id)
    assert wallet.available_minor == if(joined == {:ok, "waiting"}, do: 9000, else: 10000)
    assert wallet.reserved_minor == if(joined == {:ok, "waiting"}, do: 1000, else: 0)
    assert wallet.incoming_capacity_minor == if(joined == {:ok, "waiting"}, do: 1000, else: 0)
    assert_financial(fixture, "refunded")
  end

  test "an authoritative final write winning the Match lock survives actual runtime restart",
       fixture do
    inflight(fixture, :outcome_first)
    assert_financial(fixture, "settled")
  end

  test "boot recovery winning the Match lock excludes a later authoritative final write",
       fixture do
    inflight(fixture, :recovery_first)
    assert_financial(fixture, "refunded")
  end

  defp interrupted(fixture) do
    Process.exit(GameRuntime.pid(fixture.match.id), :kill)
    assert eventually(fn -> Repo.get!(Match, fixture.match.id).status == "interrupted" end)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
  end

  defp assert_financial(fixture, decision) do
    match = Repo.get!(Match, fixture.match.id)
    assert match.status == decision
    assert match.financial_receipt["decision"] == decision
    assert match.financial_receipt["fee_minor"] == if(decision == "settled", do: 300, else: 0)
    ps = Repo.all(from p in Participation, where: p.match_id == ^match.id)
    expected = if decision == "settled", do: "match_settlement", else: "match_refund"

    op_ids =
      for p <- ps do
        assert [child] =
                 Repo.all(from o in Operation, where: o.parent_id == ^p.commit_operation_id)

        assert child.kind == expected
        assert child.id == p.settlement_operation_id

        assert [[0]] =
                 Repo.query!(
                   "SELECT SUM(delta_minor)::bigint FROM ledger_entries WHERE operation_id=$1",
                   [Ecto.UUID.dump!(child.id)]
                 ).rows

        child.id
      end

    assert length(Enum.uniq(op_ids)) == 2

    assert Enum.sum(
             Repo.all(
               from e in Entry,
                 where: e.operation_id in ^op_ids and e.account == "system:test_house_fee",
                 select: e.delta_minor
             )
           ) == if(decision == "settled", do: 300, else: 0)

    assert [[0]] =
             Repo.query!(
               "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account=$1",
               ["match:#{match.id}:pot"]
             ).rows

    for actor <- fixture.actors do
      wallet = Repo.get!(Wallet, actor.user.id)

      for {field, suffix} <- [available_minor: "available", reserved_minor: "reserved"] do
        [[sum]] =
          Repo.query!(
            "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account=$1",
            ["user:#{actor.user.id}:#{suffix}"]
          ).rows

        assert Map.fetch!(wallet, field) == sum
      end

      assert wallet.incoming_capacity_minor >= 0

      assert wallet.available_minor + wallet.reserved_minor + wallet.incoming_capacity_minor <=
               Juegamuchachon.Money.max_minor()
    end
  end

  defp held(lock) do
    owner = self()

    task =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Repo.transact(fn ->
            [[pid]] = Repo.query!("SELECT pg_backend_pid()").rows
            lock.()
            send(owner, {:held, self(), pid})

            receive do
              :release -> :ok
            after
              15000 -> raise "held recovery lock timed out"
            end

            {:ok, :released}
          end)
        end)
      end)

    assert_receive {:held, pid, backend}, 5000
    assert pid == task.pid
    {task, backend}
  end

  defp race(lock, functions) do
    owner = self()
    {holder, held_backend} = held(lock)

    tasks =
      for fun <- functions do
        task =
          Task.async(fn ->
            Sandbox.unboxed_run(Repo, fn ->
              [[pid]] = Repo.query!("SELECT pg_backend_pid()").rows
              Repo.query!("SET statement_timeout='12s'")
              send(owner, {:ready, self(), pid})

              receive do
                :go -> :ok
              after
                5000 -> raise "recovery command barrier timed out"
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

      assert eventually(fn ->
               Enum.all?(tasks, fn {_, backend} ->
                 [[n]] =
                   Repo.query!("SELECT cardinality(pg_blocking_pids($1::int))", [backend]).rows

                 n > 0
               end)
             end)

      send(holder.pid, :release)
      results = Enum.map(tasks, fn {task, _} -> Task.await(task, 15000) end)
      assert {:ok, :released} = Task.await(holder, 15000)
      results
    after
      send(holder.pid, :release)

      Enum.each([holder | Enum.map(tasks, &elem(&1, 0))], fn task ->
        if Process.alive?(task.pid), do: Task.shutdown(task, :brutal_kill)
      end)
    end
  end

  defp capture(fun) do
    case fun.() do
      {:ok, %Match{status: status}} -> {:ok, status}
      {:ok, %Operation{status: status}} -> {:ok, status}
      {:ok, %{participation: %{status: status}}} -> {:ok, status}
      {:error, reason} -> {:error, reason}
    end
  end

  defp inflight(fixture, order) do
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)

    {holder, held_backend} =
      held(fn ->
        Repo.one!(from m in Match, where: m.id == ^fixture.match.id, lock: "FOR UPDATE")
      end)

    old = fixture.match

    outcome = %{
      "version" => 1,
      "rules_version" => old.contract["rules_version"],
      "payout_version" => old.contract["payout_version"],
      "elapsed_ms" => old.contract["duration_ms"],
      "players" =>
        Games.roster(old.id)
        |> Enum.with_index(1)
        |> Enum.map(fn {id, rank} -> %{"user_id" => id, "score" => 0, "rank" => rank} end)
    }

    owner = self()

    writer = fn ->
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
          send(owner, {:writer_backend, backend})
          capture(fn -> Games.save_outcome(old.id, old.runtime_instance_id, outcome) end)
        end)
      end)
    end

    restart = fn -> Task.async(fn -> GameFixtures.restart() end) end
    wait_count = fn n -> eventually(fn -> length(blocked()) >= n end) end

    {write, boot} =
      if order == :outcome_first do
        write = writer.()
        assert wait_count.(1)
        boot = restart.()
        assert wait_count.(2)
        {write, boot}
      else
        boot = restart.()
        assert wait_count.(1)
        write = writer.()
        assert wait_count.(2)
        {write, boot}
      end

    assert_receive {:writer_backend, backend}, 5000
    waiters = blocked()
    assert length(waiters) == 2
    assert backend in waiters
    assert held_backend not in waiters
    assert length(Enum.uniq([held_backend | waiters])) == 3

    try do
      send(holder.pid, :release)
      result = Task.await(write, 15000)
      assert match?({:ok, _}, Task.await(boot, 15000))
      assert {:ok, :released} = Task.await(holder, 15000)

      assert result ==
               if(order == :outcome_first,
                 do: {:ok, "pending_settlement"},
                 else: {:error, :not_running}
               )

      assert GameRuntime.pid(old.id) == nil
    after
      send(holder.pid, :release)

      Enum.each([holder, write, boot], fn task ->
        if Process.alive?(task.pid), do: Task.shutdown(task, :brutal_kill)
      end)
    end
  end

  defp blocked do
    Repo.query!(
      "SELECT pid FROM pg_stat_activity WHERE datname=current_database() AND cardinality(pg_blocking_pids(pid)) > 0"
    ).rows
    |> List.flatten()
  end

  defp eventually(fun) do
    Enum.reduce_while(1..200, false, fn _, _ ->
      if fun.(),
        do: {:halt, true},
        else:
          (
            Process.sleep(10)
            {:cont, false}
          )
    end)
  end
end
