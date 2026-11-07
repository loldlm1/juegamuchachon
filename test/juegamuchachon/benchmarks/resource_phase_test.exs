defmodule Juegamuchachon.Benchmarks.ResourcePhaseTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Games, Repo, Rooms}
  alias Juegamuchachon.Benchmarks.Collector
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius),
      do: %{
        seed: {59, 59, 59},
        food: [{-145.5, 0.0}] ++ for(i <- 1..39, do: {i * 2.0 - 40, -300.0})
      }
  end

  setup %{conn: conn} do
    keys = [:benchmark_enabled, :snake_preview_enabled, :snake_initializer]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :benchmark_enabled, true)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    Application.put_env(:juegamuchachon, :snake_initializer, Layout)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      for {key, value} <- old do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
        settings |> Ecto.Changeset.change(max_players: 2) |> Repo.update()
      end)

    {:ok, room} = Rooms.open_game_room("snake-primitive")

    players =
      for _ <- 1..2 do
        user = user_fixture()
        conn = log_in_user(conn, user)

        post(conn, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert post(conn, "/salas/#{room.id}/entrar", %{
                 "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
               })
               |> redirected_to() == "/salas/#{room.id}"

        %{user: user, conn: conn}
      end

    for player <- players, do: assert({:ok, _, _} = live(player.conn, "/salas/#{room.id}"))
    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    assert match.contract["game_release"] == "0.5.0"
    [first | _] = players

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    collector =
      start_supervised!({Collector, name: Collector, export: false, run_id: Ecto.UUID.generate()})

    %{match: match, first: first, channel: channel, collector: collector, players: players}
  end

  test "actual current saved-contract Channel delivery preserves its reply before exposing separate phase costs",
       context do
    %{match: match, first: first, channel: channel, collector: collector} = context
    # This fixture starts capture after admission. Register its actual ordinary
    # started match using the existing event; timed profiles start Collector first.
    :telemetry.execute([:juegamuchachon, :game, :started], %{at_ms: 0}, %{match_id: match.id})
    {:ok, identity} = Games.authenticate(get_session(first.conn, :user_token))
    assert {:ok, %{"status" => "running"} = state} = GameRuntime.view(identity, match.id)
    send(channel.channel_pid, {:game_state, state, System.monotonic_time()})
    assert_push "state", ^state
    :sys.get_state(channel.channel_pid)
    metrics = Collector.snapshot(collector)
    assert metrics.histograms.channel_delivery_us.count == 1
    assert metrics.histograms.channel_queue_us.count == 1

    assert Map.has_key?(metrics, :diagnostics),
           "successful real-PG delivery lacks the required separate resource diagnostic"

    diagnostic = metrics.diagnostics.resource_phases
    assert diagnostic.counters.delivery_returned == 1
    assert diagnostic.histograms.authorize_us.count == 1
    assert diagnostic.histograms.authorize_contract_us.count == 1
    assert diagnostic.histograms.push_us.count == 1
    assert diagnostic.histograms.fallback_us.count == 0
    assert diagnostic.counters.authorize_queries > 0
    assert diagnostic.histograms.authorize_pg_total_us.count > 0

    assert diagnostic.histograms.authorize_contract_us.sum <=
             diagnostic.histograms.authorize_us.sum

    assert diagnostic.histograms.authorize_us.sum + diagnostic.histograms.push_us.sum <=
             diagnostic.histograms.delivery_us.sum
  end

  test "diagnostic capture refuses an unregistered actual match without changing its result",
       context do
    %{match: match, collector: collector} = context
    before = Collector.snapshot(collector)

    assert Collector.resource_delivery(match.id, System.monotonic_time(), fn -> :unchanged end) ==
             :unchanged

    after_call = Collector.snapshot(collector)

    assert after_call.diagnostics.resource_phases.counters ==
             before.diagnostics.resource_phases.counters

    assert after_call.matches == before.matches
  end

  test "a measured queued running state reads the actual saved terminal decision through fallback",
       context do
    %{match: match, first: first, channel: channel, collector: collector} = context
    :telemetry.execute([:juegamuchachon, :game, :started], %{at_ms: 0}, %{match_id: match.id})
    {:ok, identity} = Games.authenticate(get_session(first.conn, :user_token))
    {:ok, running} = GameRuntime.view(identity, match.id)
    GameFixtures.Clock.advance(300_000)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
    monitor = Process.monitor(channel.channel_pid)
    send(channel.channel_pid, {:game_state, running, System.monotonic_time()})
    assert_push "state", %{"status" => "pending_settlement"}
    assert_receive {:DOWN, ^monitor, :process, _, :normal}
    d = Collector.snapshot(collector).diagnostics.resource_phases
    assert d.counters.delivery_returned == 1
    assert d.histograms.authorize_us.count == 1
    assert d.histograms.fallback_us.count == 1
    assert d.histograms.fallback_contract_us.count == 1
    assert d.histograms.push_us.count == 1
    assert d.counters.fallback_queries > 0
    assert d.histograms.fallback_contract_us.sum <= d.histograms.fallback_us.sum

    assert d.histograms.authorize_us.sum + d.histograms.fallback_us.sum + d.histograms.push_us.sum <=
             d.histograms.delivery_us.sum
  end

  @tag :resource_profile
  test "bounded native-clock profile attributes actual current authorization and queries only",
       context do
    %{match: match, first: first, channel: channel, collector: collector} = context
    :telemetry.execute([:juegamuchachon, :game, :started], %{at_ms: 0}, %{match_id: match.id})
    {:ok, identity} = Games.authenticate(get_session(first.conn, :user_token))
    {:ok, state} = GameRuntime.view(identity, match.id)
    before = Collector.snapshot(collector).diagnostics.resource_phases
    assert before.counters.delivery_started == 0
    started = System.monotonic_time()

    for _ <- 1..100 do
      send(channel.channel_pid, {:game_state, state, System.monotonic_time()})
      assert_push "state", ^state
      :sys.get_state(channel.channel_pid)
    end

    finished = System.monotonic_time()
    after_call = Collector.snapshot(collector).diagnostics.resource_phases
    assert after_call.counters.delivery_returned == 100
    assert after_call.histograms.authorize_us.count == 100
    assert after_call.histograms.authorize_contract_us.count == 100
    assert after_call.counters.authorize_queries > 0

    IO.puts(
      "RESOURCE_COMPONENT_OBSERVATION:" <>
        Jason.encode!(%{
          scope:
            "instrumented diagnostic source; 100 serial authenticated current0.5 real-PG Channel deliveries with test transport; authorization/contract/query component evidence only; production serializer, browser, quality and capacity unmeasured",
          clock:
            "System.monotonic_time native; game fixture clock is held independently and is not the performance clock",
          wall_us: System.convert_time_unit(finished - started, :native, :microsecond),
          game_release: match.contract["game_release"],
          food: length(state["food"]),
          total_body_points: Enum.sum(Enum.map(state["players"], &length(&1["body"]))),
          before: before,
          after: after_call
        })
    )
  end
end
