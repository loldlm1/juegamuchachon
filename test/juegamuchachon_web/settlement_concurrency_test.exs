defmodule JuegamuchachonWeb.SettlementConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  alias Ecto.Adapters.SQL.Sandbox

  alias Juegamuchachon.{
    Accounts,
    GameFixtures,
    GameRuntime,
    Games,
    Money,
    Payments,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Entry, Operation, Wallet}
  alias Rooms.{Match, Participation, Room, Settings}
  alias Payments.MockControl

  setup do
    :ok = Sandbox.mode(Repo, :auto)
    previous = Repo.get(Settings, 1)
    previous_games = Repo.all(Rooms.GameSettings)
    GameFixtures.runtime_setup()
    fixture = GameFixtures.game_fixture()
    actor = hd(fixture.actors)

    {:ok, _} =
      GameRuntime.input(actor.identity, fixture.match.id, %{"seq" => 1, "action" => "right"})

    GameFixtures.Clock.advance(10_000)
    {:ok, _} = GameRuntime.advance(fixture.match.id)
    {:ok, extra} = Rooms.open_fixture_room()
    ids = Enum.map(fixture.actors, & &1.user.id)
    room_ids = [fixture.room.id, extra.id]

    on_exit(fn ->
      Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Rooms.lock_gate!()
          Repo.delete_all(from r in Room, where: r.id in ^room_ids)
          Repo.delete_all(from r in Payments.MockTransfer, where: r.user_id in ^ids)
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

      :ok = Sandbox.mode(Repo, :manual)
    end)

    Map.put(fixture, :extra, extra)
  end

  test "four independent PostgreSQL settlement retries produce one receipt and one child per entry",
       %{match: match} = fixture do
    results =
      race(
        fn -> Rooms.lock_gate!() end,
        for(_ <- 1..4, do: fn -> Settlements.settle(match.id) end)
      )

    assert results == List.duplicate({:ok, "settled"}, 4)
    settled_once(fixture)
  end

  test "repeated final delivery contends with settlement on the actual Match row",
       %{match: match} = fixture do
    saved = Repo.get!(Match, match.id)
    lock = fn -> Repo.one!(from m in Match, where: m.id == ^match.id, lock: "FOR UPDATE") end

    results =
      race(lock, [
        fn -> Settlements.settle(match.id) end,
        fn -> Settlements.settle(match.id) end,
        fn -> Games.save_outcome(match.id, saved.runtime_instance_id, saved.outcome) end
      ])

    assert Enum.all?(results, &(&1 in [{:ok, "settled"}, {:ok, "pending_settlement"}]))
    settled_once(fixture)
  end

  test "late credit confirmation and settlement release only their independent incoming holds",
       %{actors: [actor | _], match: match} = fixture do
    id = Ecto.UUID.generate()

    {:ok, _} =
      MockControl.configure(id, %{
        user_id: actor.user.id,
        kind: "recharge",
        amount_minor: 1234,
        outcome: "pending"
      })

    Juegamuchachon.WalletsFixtures.historical_recharge_fixture(
      Scope.for_user(actor.user),
      1234,
      id
    )

    {:ok, _} =
      Wallets.recharge(Scope.for_user(actor.user), %{"amount" => "12,34", "operation_id" => id})

    {:ok, _} = MockControl.set_outcome(id, "completed")

    lock = fn ->
      Repo.one!(from w in Wallet, where: w.user_id == ^actor.user.id, lock: "FOR UPDATE")
    end

    assert [{:ok, "settled"}, {:ok, "completed"}] =
             race(lock, [fn -> Settlements.settle(match.id) end, fn -> Payments.process(id) end])

    assert %{available_minor: 11934, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, actor.user.id)

    settled_once(fixture)
  end

  test "near-maximum free credit and settlement cannot consume accepted prize capacity",
       %{actors: [actor | _], match: match} = fixture do
    additional = Money.max_minor() - 11_001
    funding_id = Ecto.UUID.generate()

    Juegamuchachon.WalletsFixtures.historical_recharge_fixture(
      Scope.for_user(actor.user),
      additional,
      funding_id
    )

    {:ok, _} =
      Wallets.recharge(Scope.for_user(actor.user), %{
        "amount" => amount(additional),
        "operation_id" => funding_id
      })

    assert %{available_minor: available, incoming_capacity_minor: 2000} =
             Repo.get!(Wallet, actor.user.id)

    assert available + 2000 == Money.max_minor() - 1

    lock = fn ->
      Repo.one!(from w in Wallet, where: w.user_id == ^actor.user.id, lock: "FOR UPDATE")
    end

    id = Ecto.UUID.generate()

    [settled, credit] =
      race(lock, [
        fn -> Settlements.settle(match.id) end,
        fn ->
          Wallets.recharge(Scope.for_user(actor.user), %{
            "amount" => "10,00",
            "operation_id" => id
          })
        end
      ])

    assert settled == {:ok, "settled"}
    assert credit == {:error, :invalid_amount}
    wallet = Repo.get!(Wallet, actor.user.id)

    assert wallet.available_minor ==
             Money.max_minor() - 301 + if(credit == {:ok, "completed"}, do: 1000, else: 0)

    assert wallet.incoming_capacity_minor == 0
    settled_once(fixture)
  end

  test "new withdrawal demand races the award without spending unavailable or duplicate funds",
       %{actors: [actor | _], match: match} = fixture do
    lock = fn ->
      Repo.one!(from w in Wallet, where: w.user_id == ^actor.user.id, lock: "FOR UPDATE")
    end

    [settled, debit] =
      race(lock, [
        fn -> Settlements.settle(match.id) end,
        fn ->
          Payments.request_withdrawal(Scope.for_user(actor.user), %{
            "amount" => "98,50",
            "operation_id" => Ecto.UUID.generate()
          })
        end
      ])

    assert settled == {:ok, "settled"}
    assert debit in [{:ok, "pending"}, {:error, :insufficient_funds}]
    wallet = Repo.get!(Wallet, actor.user.id)
    assert wallet.available_minor + wallet.reserved_minor == 10700
    assert wallet.reserved_minor == if(debit == {:ok, "pending"}, do: 9850, else: 0)
    settled_once(fixture)
  end

  test "settlement admission and late leave keep the previous decision and any newly accepted hold",
       %{actors: [actor | _], match: match, room: room, extra: extra} = fixture do
    scope = Scope.for_user(actor.user)

    [settled, admitted, left] =
      race(fn -> Rooms.lock_gate!() end, [
        fn -> Settlements.settle(match.id) end,
        fn ->
          Rooms.join(scope, extra.id, %{
            "operation_id" => Ecto.UUID.generate(),
            "quote_id" => extra.id
          })
        end,
        fn -> Rooms.leave(scope, room.id, %{"operation_id" => Ecto.UUID.generate()}) end
      ])

    assert settled == {:ok, "settled"}
    assert admitted in [{:ok, "waiting"}, {:error, :already_participating}]
    assert left == {:error, :already_started}
    wallet = Repo.get!(Wallet, actor.user.id)
    assert wallet.available_minor == if(admitted == {:ok, "waiting"}, do: 9700, else: 10700)
    assert wallet.reserved_minor == if(admitted == {:ok, "waiting"}, do: 1000, else: 0)
    assert wallet.incoming_capacity_minor == if(admitted == {:ok, "waiting"}, do: 1000, else: 0)
    settled_once(fixture)
  end

  defp settled_once(fixture) do
    match = Repo.get!(Match, fixture.match.id)
    assert match.status == "settled"
    assert match.financial_receipt["fee_minor"] == 300
    ps = Repo.all(from p in Participation, where: p.match_id == ^match.id)
    assert length(ps) == 2

    winner_id = hd(fixture.actors).user.id

    for p <- ps do
      expected_prize = if p.user_id == winner_id, do: 1700, else: 0
      assert p.status == "finished"
      assert p.prize_minor == expected_prize
      assert p.net_minor == expected_prize - 1000
    end

    op_ids = Enum.map(ps, & &1.settlement_operation_id)
    assert length(Enum.uniq(op_ids)) == 2

    for p <- ps do
      assert [%{id: id, amount_minor: 1000, kind: "match_settlement"}] =
               Repo.all(from o in Operation, where: o.parent_id == ^p.commit_operation_id)

      assert id == p.settlement_operation_id

      assert Enum.sum(
               Repo.all(from e in Entry, where: e.operation_id == ^id, select: e.delta_minor)
             ) == 0
    end

    assert Enum.sum(
             Repo.all(
               from e in Entry,
                 where: e.operation_id in ^op_ids and e.account == "system:test_house_fee",
                 select: e.delta_minor
             )
           ) == 300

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

      assert wallet.available_minor + wallet.reserved_minor + wallet.incoming_capacity_minor <=
               Money.max_minor()
    end
  end

  defp race(lock, functions) do
    owner = self()

    held =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Repo.transact(fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            lock.()
            send(owner, {:held, self(), backend})

            receive do
              :release -> :ok
            after
              15_000 -> raise "held lock timeout"
            end

            {:ok, :released}
          end)
        end)
      end)

    assert_receive {:held, pid, held_backend}, 5000
    assert pid == held.pid

    commands =
      for fun <- functions do
        task =
          Task.async(fn ->
            Sandbox.unboxed_run(Repo, fn ->
              [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
              Repo.query!("SET statement_timeout = '12s'")
              send(owner, {:prepared, self(), backend})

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

        assert_receive {:prepared, command_pid, backend}, 5000
        assert command_pid == task.pid
        {task, backend}
      end

    assert length(Enum.uniq([held_backend | Enum.map(commands, &elem(&1, 1))])) ==
             length(functions) + 1

    try do
      Enum.each(commands, fn {task, _} -> send(task.pid, :go) end)

      await(fn ->
        Enum.all?(commands, fn {_, backend} ->
          [[count]] = Repo.query!("SELECT cardinality(pg_blocking_pids($1::int))", [backend]).rows
          count > 0
        end)
      end)

      send(held.pid, :release)
      results = Enum.map(commands, fn {task, _} -> Task.await(task, 15_000) end)
      assert {:ok, :released} = Task.await(held, 15_000)
      results
    after
      send(held.pid, :release)
      if Process.alive?(held.pid), do: Task.shutdown(held, :brutal_kill)

      Enum.each(commands, fn {task, _} ->
        if Process.alive?(task.pid), do: Task.shutdown(task, :brutal_kill)
      end)
    end
  end

  defp capture(fun) do
    case fun.() do
      {:ok, %Match{status: status}} -> {:ok, status}
      {:ok, %Operation{status: status}} -> {:ok, status}
      {:ok, %{operation: %{status: status}}} -> {:ok, status}
      {:ok, %{participation: %{status: status}}} -> {:ok, status}
      {:error, reason} -> {:error, reason}
    end
  rescue
    exception ->
      case exception do
        %Postgrex.Error{postgres: %{code: code}} -> {:raised, Postgrex.Error, code}
        _ -> {:raised, exception.__struct__, nil}
      end
  end

  defp await(fun) do
    assert Enum.reduce_while(1..150, false, fn _, _ ->
             if fun.(),
               do: {:halt, true},
               else:
                 (
                   Process.sleep(20)
                   {:cont, false}
                 )
           end)
  end

  defp amount(minor),
    do:
      "#{div(minor, 100)},#{minor |> rem(100) |> Integer.to_string() |> String.pad_leading(2, "0")}"
end
