defmodule Juegamuchachon.Benchmarks.CallTimingTest do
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

    {:ok, room} = Rooms.open_snake_adaptive_room(%{max_players: 2})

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
    [first | _] = players

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    collector =
      start_supervised!({Collector, name: nil, export: false, run_id: Ecto.UUID.generate()})

    %{match: match, first: first, channel: channel, collector: collector, players: players}
  end

  test "authenticated input observes due real simulation before any scheduled tick", context do
    %{match: match, first: first, channel: channel, collector: collector} = context
    GameFixtures.Clock.advance(50)
    assert_reply Phoenix.ChannelTest.push(channel, "input", command(1)), :ok, %{"seq" => 1}
    assert {:ok, snapshot} = GameRuntime.view(identity(first), match.id)
    assert snapshot["elapsed_ms"] == 50
    assert own(snapshot, first)["score"] == 1
    assert snapshot["players"] == expected(context, 50)["players"]

    metrics = Collector.snapshot(collector)
    assert metrics.histograms.session_input_us.count == 1
    assert metrics.histograms.input_step_us.count == 1
    assert metrics.histograms.session_input_us.mean >= metrics.histograms.input_step_us.mean
    assert metrics.counters.accepted_inputs == 1
    assert_scheduled_empty(metrics)
  end

  test "rejected input still observes the real due step before validation", context do
    %{match: match, first: first, channel: channel, collector: collector} = context
    GameFixtures.Clock.advance(50)

    assert_reply Phoenix.ChannelTest.push(channel, "input", Map.put(command(1), "boost", "no")),
                 :error,
                 %{reason: "invalid_input"}

    assert {:ok, snapshot} = GameRuntime.view(identity(first), match.id)
    assert snapshot["players"] == expected(context, 50)["players"]
    assert own(snapshot, first)["score"] == 1
    assert snapshot["sequences"][Integer.to_string(first.user.id)] == 0
    metrics = Collector.snapshot(collector)
    assert metrics.histograms.session_input_us.count == 1
    assert metrics.histograms.input_step_us.count == 1
    assert metrics.counters.rejected_inputs == 1
    assert metrics.counters.accepted_inputs == 0
    assert_scheduled_empty(metrics)
  end

  test "reads build snapshots without stepping and direct advance measures both nested costs",
       context do
    %{match: match, first: first, collector: collector} = context
    GameFixtures.Clock.advance(50)
    assert {:ok, %{"elapsed_ms" => 0}} = GameRuntime.view(identity(first), match.id)
    assert {:ok, %{"elapsed_ms" => 0}} = GameRuntime.subscribe(identity(first), match.id, self())
    metrics = Collector.snapshot(collector)
    assert metrics.histograms.session_snapshot_us.count == 1
    assert metrics.histograms.session_subscribe_us.count == 1
    assert metrics.histograms.input_step_us.count == 0
    assert metrics.histograms.advance_step_us.count == 0

    assert {:ok, snapshot} = GameRuntime.advance(match.id)
    assert snapshot["players"] == expected(context, 50)["players"]
    metrics = Collector.snapshot(collector)
    assert metrics.histograms.session_advance_us.count == 1
    assert metrics.histograms.advance_step_us.count == 1
    assert metrics.histograms.session_advance_us.mean >= metrics.histograms.advance_step_us.mean
    assert_scheduled_empty(metrics)
  end

  for source <- [:input, :advance] do
    @source source
    test "#{source} includes normal terminal persistence without changing the saved outcome",
         context do
      %{match: match, first: first, collector: collector} = context
      GameFixtures.Clock.advance(300_000)

      case @source do
        :input ->
          assert {:error, :finished} = GameRuntime.input(identity(first), match.id, command(1))

        :advance ->
          assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
      end

      saved = Repo.get!(Rooms.Match, match.id)
      assert saved.outcome == expected_outcome(context, 300_000)
      assert {:ok, %{"outcome" => outcome}} = GameRuntime.view(identity(first), match.id)
      assert outcome == saved.outcome
      metrics = Collector.snapshot(collector)
      full = if @source == :input, do: :session_input_us, else: :session_advance_us
      step = if @source == :input, do: :input_step_us, else: :advance_step_us
      assert metrics.histograms[full].count == 1
      assert metrics.histograms[step].count == 1
      assert metrics.histograms[full].mean >= metrics.histograms[step].mean
      assert metrics.histograms[step].mean >= metrics.histograms.outcome_save_us.mean
      assert metrics.histograms.outcome_save_us.count == 1
      assert_scheduled_empty(metrics)

      # The ordinary pending tick still owns broadcast/stop; it must retain its
      # original update metric rather than becoming another measured call.
      pid = GameRuntime.pid(match.id)
      monitor = Process.monitor(pid)
      send(pid, :tick)
      assert_receive {:DOWN, ^monitor, :process, ^pid, :normal}
      after_tick = Collector.snapshot(collector)
      assert after_tick.histograms[full].count == 1
      assert after_tick.histograms[step].count == 1
      assert after_tick.histograms.step_us.count == 1
      assert after_tick.histograms.update_terminal_us.count == 1
    end
  end

  @tag capture_log: true
  test "failed terminal save is timed while the existing runtime failure remains unavailable",
       context do
    %{match: match, collector: collector} = context
    # Revoke the existing runtime's durable authority through the same platform
    # boundary used on interruption; do not fabricate a terminal result.
    assert :ok = Games.interrupted(match.id, match.runtime_instance_id)
    GameFixtures.Clock.advance(300_000)
    assert {:error, :unavailable} = GameRuntime.advance(match.id)
    assert Repo.get!(Rooms.Match, match.id).outcome == nil
    metrics = Collector.snapshot(collector)
    assert metrics.histograms.session_advance_us.count == 1
    assert metrics.histograms.advance_step_us.count == 1
    assert metrics.histograms.session_advance_us.mean >= metrics.histograms.advance_step_us.mean
    assert metrics.histograms.outcome_save_us.count == 0
    assert_scheduled_empty(metrics)
  end

  test "disabled measurement preserves real inputs and emits no new call timing events",
       context do
    %{match: match, first: first, channel: channel, collector: collector} = context
    owner = self()
    handler = {__MODULE__, make_ref()}

    :ok =
      :telemetry.attach_many(
        handler,
        [[:juegamuchachon, :game, :call], [:juegamuchachon, :game, :call_step]],
        fn event, _, _, _ -> send(owner, event) end,
        nil
      )

    on_exit(fn -> :telemetry.detach(handler) end)
    Application.put_env(:juegamuchachon, :benchmark_enabled, false)
    GameFixtures.Clock.advance(50)
    assert_reply Phoenix.ChannelTest.push(channel, "input", command(1)), :ok, %{"seq" => 1}
    assert {:ok, snapshot} = GameRuntime.view(identity(first), match.id)
    assert snapshot["players"] == expected(context, 50)["players"]
    assert {:ok, ^snapshot} = GameRuntime.advance(match.id)
    refute_receive [:juegamuchachon, :game, :call]
    refute_receive [:juegamuchachon, :game, :call_step]
    metrics = Collector.snapshot(collector)
    assert metrics.histograms.session_input_us.count == 0
    assert metrics.histograms.session_snapshot_us.count == 0
    assert metrics.histograms.session_advance_us.count == 0
    assert metrics.histograms.input_step_us.count == 0
    assert metrics.histograms.advance_step_us.count == 0
  end

  defp assert_scheduled_empty(metrics) do
    assert metrics.counters.scheduled_updates == 0
    assert metrics.histograms.step_us.count == 0
    assert metrics.histograms.update_running_us.count == 0
    assert metrics.histograms.update_terminal_us.count == 0
  end

  defp command(seq), do: %{"seq" => seq, "angle" => 0.0, "boost" => false}

  defp identity(player) do
    {:ok, identity} = Games.authenticate(get_session(player.conn, :user_token))
    identity
  end

  defp simulation(context, elapsed) do
    {:ok, adapter} = Games.Integration.adapter(context.match.contract)

    {adapter,
     adapter.init(Enum.map(context.players, & &1.user.id), context.match.contract, 0)
     |> adapter.tick(elapsed)}
  end

  defp expected(context, elapsed) do
    {adapter, simulation} = simulation(context, elapsed)
    adapter.snapshot(simulation)
  end

  defp expected_outcome(context, elapsed) do
    {adapter, simulation} = simulation(context, elapsed)
    adapter.outcome(simulation)
  end

  defp own(snapshot, player),
    do: Enum.find(snapshot["players"], &(&1["user_id"] == player.user.id))
end
