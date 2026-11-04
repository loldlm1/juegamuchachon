defmodule Juegamuchachon.Benchmarks.CollectorTest do
  use ExUnit.Case, async: false
  alias Juegamuchachon.Benchmarks.Collector

  setup do
    original =
      for key <- [:environment, :benchmark_enabled],
          into: %{},
          do: {key, Application.get_env(:juegamuchachon, key)}

    Application.put_env(:juegamuchachon, :environment, :test)
    Application.put_env(:juegamuchachon, :benchmark_enabled, true)

    on_exit(fn ->
      for {key, value} <- original, do: Application.put_env(:juegamuchachon, key, value)
    end)

    :ok
  end

  test "numeric telemetry is bounded, measured in documented units and drops secret metadata" do
    pid = start_supervised!({Collector, name: nil, export: false, run_id: Ecto.UUID.generate()})
    before = Collector.snapshot(pid)
    native = System.convert_time_unit(2_000, :microsecond, :native)

    for _ <- 1..2_000 do
      :telemetry.execute(
        [:juegamuchachon, :game, :update],
        %{
          duration: native,
          step_duration: native,
          scheduled: 1,
          scheduled_lateness_ms: 3,
          interval_ms: 103,
          overrun: 0,
          queue_len: 2
        },
        %{phase: :running, secret: "DO-NOT-RETAIN", match_id: Ecto.UUID.generate()}
      )

      :telemetry.execute(
        [:juegamuchachon, :repo, :query],
        %{total_time: native, query_time: native},
        %{query: "DO-NOT-RETAIN", params: ["DO-NOT-RETAIN"], result: {:ok, %{}}}
      )
    end

    after_events = Collector.snapshot(pid)
    assert after_events.storage_entries == before.storage_entries
    assert after_events.histograms.update_running_us.count == 2_000
    assert after_events.histograms.update_running_us.p95_upper == 2_000
    assert after_events.histograms.pg_total_us.max == 2_000
    assert after_events.counters.scheduled_updates == 2_000
    assert after_events.histograms.scheduled_lateness_us.max == 3_000
    refute Jason.encode!(after_events) =~ "DO-NOT-RETAIN"
    assert byte_size(Jason.encode!(after_events)) < 65_536
  end

  test "only two hashed match slots and finite numeric measurements can enter a snapshot" do
    pid = start_supervised!({Collector, name: nil, export: false, run_id: Ecto.UUID.generate()})
    ids = for _ <- 1..3, do: Ecto.UUID.generate()

    for id <- ids,
        do: :telemetry.execute([:juegamuchachon, :game, :started], %{at_ms: 100}, %{match_id: id})

    :telemetry.execute([:juegamuchachon, :game, :outcome_saved], %{at_ms: 90_100, duration: 4}, %{
      match_id: hd(ids)
    })

    :telemetry.execute(
      [:juegamuchachon, :game, :update],
      %{duration: -1, step_duration: "secret"},
      %{phase: :running}
    )

    snapshot = Collector.snapshot(pid)
    assert length(snapshot.matches) == 2
    assert Enum.any?(snapshot.matches, &(&1.outcome_at_ms == 90_100))
    assert snapshot.counters.cohort_overflow == 1
    assert snapshot.counters.invalid_measurements == 2
    for id <- ids, do: refute(Jason.encode!(snapshot) =~ id)
  end

  test "production refuses the collector even with all flags set" do
    Application.put_env(:juegamuchachon, :environment, :production)
    assert Collector.start_link(name: nil, export: false, run_id: Ecto.UUID.generate()) == :ignore
    refute Juegamuchachon.Benchmarks.enabled?()
    refute Juegamuchachon.Benchmarks.fixtures_enabled?()
  end

  test "fixed call sources add bounded histograms without relabeling scheduled updates" do
    pid = start_supervised!({Collector, name: nil, export: false, run_id: Ecto.UUID.generate()})
    before = Collector.snapshot(pid)
    native = System.convert_time_unit(2_000, :microsecond, :native)

    for _ <- 1..2_000 do
      for source <- [:input, :snapshot, :subscribe, :advance] do
        :telemetry.execute([:juegamuchachon, :game, :call], %{duration: native}, %{
          source: source,
          secret: "DO-NOT-RETAIN"
        })
      end

      for source <- [:input, :advance] do
        :telemetry.execute([:juegamuchachon, :game, :call_step], %{duration: native}, %{
          source: source
        })
      end
    end

    # Unrecognized metadata must never allocate a metric or an atom; invalid
    # values on recognized sources use the existing bounded rejection counter.
    :telemetry.execute([:juegamuchachon, :game, :call], %{duration: native}, %{
      source: "DO-NOT-RETAIN"
    })

    :telemetry.execute([:juegamuchachon, :game, :call_step], %{duration: native}, %{
      source: :snapshot
    })

    :telemetry.execute([:juegamuchachon, :game, :call], %{duration: -1}, %{source: :input})
    after_events = Collector.snapshot(pid)
    assert after_events.storage_entries == before.storage_entries

    for key <- [
          :session_input_us,
          :session_snapshot_us,
          :session_subscribe_us,
          :session_advance_us,
          :input_step_us,
          :advance_step_us
        ] do
      assert after_events.histograms[key].count == 2_000
      assert after_events.histograms[key].p95_upper == 2_000
    end

    assert after_events.counters.scheduled_updates == 0
    assert after_events.histograms.step_us.count == 0
    assert after_events.histograms.update_running_us.count == 0
    assert after_events.counters.invalid_measurements == 1
    refute Jason.encode!(after_events) =~ "DO-NOT-RETAIN"
    assert byte_size(Jason.encode!(after_events)) < 65_536
  end

  test "call duration overflow and invalid periodic values cannot corrupt bounded measurements" do
    pid = start_supervised!({Collector, name: nil, export: false, run_id: Ecto.UUID.generate()})
    upper = System.convert_time_unit(1_000_000_000_000, :microsecond, :native)
    overflow = System.convert_time_unit(1_000_000_000_001, :microsecond, :native)

    for duration <- [upper, overflow] do
      :telemetry.execute([:juegamuchachon, :game, :call], %{duration: duration}, %{source: :input})
    end

    :telemetry.execute(
      [:juegamuchachon, :game, :update],
      %{interval_ms: -1, scheduled: -1},
      %{}
    )

    native = System.convert_time_unit(100, :microsecond, :native)

    :telemetry.execute(
      [:juegamuchachon, :game, :channel_delivery],
      %{duration: native, queue_delay: native},
      %{}
    )

    snapshot = Collector.snapshot(pid)
    assert snapshot.histograms.session_input_us.count == 1
    assert snapshot.histograms.session_input_us.max == 1_000_000_000_000
    assert snapshot.counters.invalid_measurements == 3
    assert snapshot.counters.scheduled_updates == 0
    assert snapshot.histograms.interval_us.count == 0
    assert snapshot.histograms.channel_delivery_us.max == 100
    assert snapshot.histograms.channel_queue_us.max == 100
  end

  test "an untrappable supervised restart replaces its old handler instead of accumulating callbacks" do
    name = __MODULE__.Restarted
    pid = start_supervised!({Collector, name: name, export: false, run_id: Ecto.UUID.generate()})
    handlers = fn -> length(:telemetry.list_handlers([:juegamuchachon, :game, :update])) end
    before = handlers.()
    monitor = Process.monitor(pid)
    Process.exit(pid, :kill)
    assert_receive {:DOWN, ^monitor, :process, ^pid, :killed}
    restarted = await_restart(name, pid, 100)
    assert handlers.() == before
    :telemetry.execute([:juegamuchachon, :game, :input], %{count: 1}, %{})
    assert Collector.snapshot(restarted).counters.accepted_inputs == 1
    stop_supervised!(Collector)
    assert handlers.() == before - 1
  end

  defp await_restart(_, _, 0), do: flunk("Collector did not restart")

  defp await_restart(name, old, remaining) do
    case Process.whereis(name) do
      pid when is_pid(pid) and pid != old ->
        Collector.snapshot(pid)
        pid

      _ ->
        Process.sleep(10)
        await_restart(name, old, remaining - 1)
    end
  end
end
