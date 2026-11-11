defmodule JuegamuchachonWeb.SnakeRecoveryConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Plug.Conn
  import Phoenix.ConnTest, except: [build_conn: 0]
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import JuegamuchachonWeb.ConnCase
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox

  alias Juegamuchachon.{
    Accounts,
    GameFixtures,
    GameRuntime,
    Recovery,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope
  alias Rooms.{Match, Room, Settings, Participation}
  alias Juegamuchachon.Wallets.{Wallet, Operation}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius) do
      %{
        seed: {58, 58, 58},
        food:
          for(i <- 1..9, do: {-150.0 + i / 100, 0.0}) ++
            for(i <- 1..31, do: {i * 2.0 - 40, -300.0})
      }
    end
  end

  setup do
    :ok = Sandbox.mode(Repo, :auto)
    previous = Repo.get(Settings, 1)
    previous_games = Repo.all(Rooms.GameSettings)

    old =
      Map.new(
        [:snake_preview_enabled, :snake_initializer, :game_recovery_enabled],
        &{&1, Application.fetch_env(:juegamuchachon, &1)}
      )

    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)

    Application.put_env(
      :juegamuchachon,
      :snake_initializer,
      __MODULE__.Layout
    )

    Application.put_env(:juegamuchachon, :game_recovery_enabled, false)
    GameFixtures.runtime_setup()
    :ok = :sys.suspend(Recovery.Worker)
    users = for _ <- 1..2, do: user_fixture()
    ids = Enum.map(users, & &1.id)
    {:ok, room} = Rooms.open_snake_contact_room(%{max_players: 2})

    on_exit(fn ->
      Application.put_env(:juegamuchachon, :game_recovery_enabled, false)
      Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Rooms.lock_gate!()
          Repo.delete_all(from r in Room, where: r.id == ^room.id)

          Repo.delete_all(
            from t in Juegamuchachon.Payments.MockTransfer, where: t.user_id in ^ids
          )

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
            Repo.insert!(
              struct(Rooms.GameSettings, row |> Map.from_struct() |> Map.delete(:__meta__))
            )
          end)

          {:ok, :cleaned}
        end)
      end)

      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)

      :sys.resume(Recovery.Worker)
      :ok = Sandbox.mode(Repo, :manual)
    end)

    conn = build_conn()

    players =
      for user <- users do
        player = log_in_user(conn, user)

        assert post(player, "/saldo/recargas", %{
                 "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
               })
               |> redirected_to() == "/saldo"

        assert {:ok, _} =
                 Juegamuchachon.GameFixtures.reserve_saved_snake(player, room.id, %{
                   "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
                 })

        %{user: user, conn: player}
      end

    views =
      for player <- players do
        assert {:ok, view, _} =
                 live(
                   Juegamuchachon.GameFixtures.connect_saved_snake(player.conn, room.id),
                   "/salas/#{room.id}"
                 )

        view
      end

    match = Repo.get_by!(Match, room_id: room.id)

    channels =
      for player <- players do
        {:ok, socket} =
          Phoenix.ChannelTest.connect(GameSocket, %{},
            connect_info: %{session: %{"user_token" => get_session(player.conn, :user_token)}}
          )

        {:ok, %{"status" => "running"}, channel} =
          subscribe_and_join(socket, GameChannel, "game:" <> match.id)

        channel
      end

    a = hd(channels)

    assert_reply Phoenix.ChannelTest.push(a, "input", %{
                   "seq" => 1,
                   "angle" => 0.0,
                   "boost" => false
                 }),
                 :ok,
                 %{"seq" => 1}

    GameFixtures.Clock.advance(50)
    assert {:ok, state} = GameRuntime.advance(match.id)
    assert Enum.any?(state["players"], &(&1["score"] > 0))

    Enum.each(channels, fn channel ->
      Process.unlink(channel.channel_pid)
      Phoenix.ChannelTest.close(channel)
    end)

    Enum.each(views, fn view -> GenServer.stop(view.pid, :normal) end)
    %{match: match, players: players}
  end

  test "genuine saved outcome, recovery and competing wallet operation choose one settlement",
       fixture do
    GameFixtures.Clock.advance(300_000)
    assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(fixture.match.id)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    actor = hd(fixture.players).user
    scope = Scope.for_user(actor)
    credit = Ecto.UUID.generate()

    results =
      race(
        fn -> Repo.one!(from w in Wallet, where: w.user_id == ^actor.id, lock: "FOR UPDATE") end,
        [
          fn -> Recovery.recover(fixture.match.id) end,
          fn -> Settlements.settle(fixture.match.id) end,
          fn -> Wallets.recharge(scope, %{"operation_id" => credit, "amount" => "7"}) end,
          fn -> Recovery.recover(fixture.match.id) end
        ]
      )

    assert results == [{:ok, "settled"}, {:ok, "settled"}, {:ok, "completed"}, {:ok, "settled"}]
    saved = Repo.get!(Match, fixture.match.id)
    assert saved.outcome == outcome
    assert saved.financial_receipt["gross_minor"] == 20_000
    assert saved.financial_receipt["fee_minor"] == 3000
    assert_financial(fixture, "match_settlement")
    assert {:ok, _} = Wallets.recharge(scope, %{"operation_id" => credit, "amount" => "7"})

    assert Repo.get!(Wallet, actor.id).available_minor ==
             10_000 + 700 +
               Enum.find(saved.financial_receipt["players"], &(&1["user_id"] == actor.id))[
                 "prize_minor"
               ]
  end

  test "unsaved real session loss and independent wallet credit refund only the original entry",
       fixture do
    Process.exit(GameRuntime.pid(fixture.match.id), :kill)
    assert eventually(fn -> Repo.get!(Match, fixture.match.id).status == "interrupted" end)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    actor = hd(fixture.players).user
    scope = Scope.for_user(actor)

    results =
      race(
        fn -> Repo.one!(from w in Wallet, where: w.user_id == ^actor.id, lock: "FOR UPDATE") end,
        [
          fn -> Recovery.recover(fixture.match.id) end,
          fn -> Recovery.recover(fixture.match.id) end,
          fn ->
            Wallets.recharge(scope, %{"operation_id" => Ecto.UUID.generate(), "amount" => "7"})
          end
        ]
      )

    assert results == [{:ok, "refunded"}, {:ok, "refunded"}, {:ok, "completed"}]
    refunded = Repo.get!(Match, fixture.match.id)
    assert refunded.financial_receipt["fee_minor"] == 0
    assert refunded.financial_receipt["refund_minor"] == 20_000
    assert_financial(fixture, "match_refund")
    assert Repo.get!(Wallet, actor.id).available_minor == 20_700
  end

  test "failure before final save rolls back the genuine write and restart refunds exactly once",
       fixture do
    Repo.query!(
      "CREATE FUNCTION jm58_fail_final() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.outcome IS NOT NULL THEN RAISE EXCEPTION 'isolated final persistence failure'; END IF; RETURN NEW; END $$"
    )

    Repo.query!(
      "CREATE TRIGGER jm58_fail_final BEFORE UPDATE ON matches FOR EACH ROW EXECUTE FUNCTION jm58_fail_final()"
    )

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.query!("DROP TRIGGER IF EXISTS jm58_fail_final ON matches")
        Repo.query!("DROP FUNCTION IF EXISTS jm58_fail_final()")
      end)
    end)

    GameFixtures.Clock.advance(300_000)
    assert {:error, :unavailable} = GameRuntime.advance(fixture.match.id)
    assert eventually(fn -> Repo.get!(Match, fixture.match.id).status == "interrupted" end)
    refute Repo.get!(Match, fixture.match.id).outcome_saved_at
    Repo.query!("DROP TRIGGER jm58_fail_final ON matches")
    Repo.query!("DROP FUNCTION jm58_fail_final()")
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    assert Repo.get!(Match, fixture.match.id).status == "refunded"
    assert_financial(fixture, "match_refund")
  end

  test "financial write failure rolls back every child and saved real outcome retries once",
       fixture do
    GameFixtures.Clock.advance(300_000)
    assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(fixture.match.id)
    ids = Enum.map(fixture.players, & &1.user.id)
    wallets = Repo.all(from w in Wallet, where: w.user_id in ^ids, order_by: w.user_id)

    Repo.query!(
      "CREATE FUNCTION jm58_fail_fee() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.account = 'system:test_house_fee' THEN RAISE EXCEPTION 'isolated settlement persistence failure'; END IF; RETURN NEW; END $$"
    )

    Repo.query!(
      "CREATE TRIGGER jm58_fail_fee BEFORE INSERT ON ledger_entries FOR EACH ROW EXECUTE FUNCTION jm58_fail_fee()"
    )

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.query!("DROP TRIGGER IF EXISTS jm58_fail_fee ON ledger_entries")
        Repo.query!("DROP FUNCTION IF EXISTS jm58_fail_fee()")
      end)
    end)

    assert_raise Postgrex.Error, fn -> Settlements.settle(fixture.match.id) end
    assert Repo.get!(Match, fixture.match.id).status == "pending_settlement"
    assert Repo.all(from w in Wallet, where: w.user_id in ^ids, order_by: w.user_id) == wallets

    assert Repo.aggregate(
             from(o in Operation,
               where: o.user_id in ^ids and o.kind in ["match_refund", "match_settlement"]
             ),
             :count
           ) == 0

    Repo.query!("DROP TRIGGER jm58_fail_fee ON ledger_entries")
    Repo.query!("DROP FUNCTION jm58_fail_fee()")
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    assert Repo.get!(Match, fixture.match.id).outcome == outcome
    assert Repo.get!(Match, fixture.match.id).status == "settled"
    assert_financial(fixture, "match_settlement")
    GameFixtures.restart()
    assert_financial(fixture, "match_settlement")
  end

  defp assert_financial(fixture, kind) do
    ps = Repo.all(from p in Participation, where: p.match_id == ^fixture.match.id)

    for p <- ps do
      assert [child] = Repo.all(from o in Operation, where: o.parent_id == ^p.commit_operation_id)
      assert child.kind == kind
      assert child.id == p.settlement_operation_id

      assert [[0]] =
               Repo.query!(
                 "SELECT SUM(delta_minor)::bigint FROM ledger_entries WHERE operation_id=$1",
                 [Ecto.UUID.dump!(child.id)]
               ).rows

      wallet = Repo.get!(Wallet, p.user_id)
      assert wallet.reserved_minor == 0
      assert wallet.incoming_capacity_minor == 0
    end

    assert [[0]] =
             Repo.query!(
               "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account=$1",
               ["match:#{fixture.match.id}:pot"]
             ).rows

    assert Repo.all(
             from o in Operation,
               where:
                 o.kind ==
                   ^if(kind == "match_refund", do: "match_settlement", else: "match_refund") and
                   o.user_id in ^Enum.map(fixture.players, & &1.user.id)
           ) == []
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
      {:ok, %{operation: %Operation{status: status}}} -> {:ok, status}
      {:ok, %{participation: %{status: status}}} -> {:ok, status}
      {:error, reason} -> {:error, reason}
    end
  end

  defp eventually(fun, attempts \\ 160)
  defp eventually(fun, 0), do: fun.()

  defp eventually(fun, attempts) do
    if fun.(),
      do: true,
      else:
        (
          Process.sleep(10)
          eventually(fun, attempts - 1)
        )
  end
end
