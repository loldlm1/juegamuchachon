defmodule Juegamuchachon.Benchmarks.RuntimeMetricsTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.{GameFixtures, GameRuntime}

  setup do
    GameFixtures.runtime_setup()
    :ok
  end

  test "the reported full update includes work and explicit scheduled lateness without changing cadence" do
    owner = self()
    handler = {__MODULE__, make_ref()}

    :ok =
      :telemetry.attach(
        handler,
        [:juegamuchachon, :game, :update],
        fn _, m, _, _ -> send(owner, {:update, m}) end,
        nil
      )

    on_exit(fn -> :telemetry.detach(handler) end)
    Application.put_env(:juegamuchachon, :game_runtime_auto_tick, true)
    fixture = GameFixtures.game_fixture()
    GameFixtures.Clock.advance(250)
    assert_receive {:update, %{interval_ms: 250} = measurements}, 2000
    assert measurements.scheduled_lateness_ms == 150
    assert measurements.scheduled == 1
    assert measurements.duration >= measurements.step_duration
    assert measurements.interval_ms == 250
    assert measurements.overrun in [0, 1]
    assert GameRuntime.pid(fixture.match.id)
  end

  test "snapshot evidence distinguishes actual delivery and bounded skipped queues" do
    owner = self()
    handler = {__MODULE__, make_ref()}

    :ok =
      :telemetry.attach(
        handler,
        [:juegamuchachon, :game, :snapshot],
        fn _, m, _, _ -> send(owner, {:snapshot, m}) end,
        nil
      )

    on_exit(fn -> :telemetry.detach(handler) end)
    fixture = GameFixtures.game_fixture()
    [first, second] = fixture.actors

    slow =
      spawn(fn ->
        receive do
          :release -> :ok
        end
      end)

    fast =
      spawn(fn ->
        receive do
          {:game_state, _} -> send(owner, :delivered)
        end
      end)

    on_exit(fn -> for pid <- [slow, fast], Process.alive?(pid), do: Process.exit(pid, :kill) end)
    {:ok, _} = GameRuntime.subscribe(first.identity, fixture.match.id, slow)
    {:ok, _} = GameRuntime.subscribe(second.identity, fixture.match.id, fast)
    for _ <- 1..4, do: send(slow, :queued)
    GameFixtures.Clock.advance(200)
    send(GameRuntime.pid(fixture.match.id), :tick)
    assert_receive :delivered, 1000
    assert_receive {:snapshot, measurements}, 1000
    assert measurements.recipients == 2
    assert measurements.sent == 1
    assert measurements.skipped == 1
    assert measurements.queue_max >= 4
    assert measurements.bytes > 0
  end
end
