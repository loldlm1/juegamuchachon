defmodule Juegamuchachon.Benchmarks.ResourceCollectorDiagnosticTest do
  use ExUnit.Case, async: false
  alias Juegamuchachon.Benchmarks.Collector
  @query [:juegamuchachon, :repo, :query]
  @handler {Collector, :resource_query}

  setup do
    keys = [:environment, :benchmark_enabled]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :environment, :test)
    Application.put_env(:juegamuchachon, :benchmark_enabled, true)

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    pid =
      start_supervised!({Collector, name: Collector, export: false, run_id: Ecto.UUID.generate()})

    match = Ecto.UUID.generate()
    :telemetry.execute([:juegamuchachon, :game, :started], %{at_ms: 0}, %{match_id: match})
    %{pid: pid, match: match}
  end

  defp capture(match, fun) do
    Collector.resource_delivery(match, System.monotonic_time(), fn ->
      result = fun.()
      Collector.resource_finished(System.monotonic_time())
      result
    end)
  end

  defp diagnostic(pid), do: Collector.snapshot(pid).diagnostics.resource_phases
  defp native(us), do: System.convert_time_unit(us, :microsecond, :native)

  defp query(measurements),
    do:
      :telemetry.execute(@query, measurements, %{
        query: "DO-NOT-RETAIN",
        params: ["DO-NOT-RETAIN"],
        result: {:ok, %{secret: "DO-NOT-RETAIN"}}
      })

  test "only same-process scoped queries enter fixed diagnostics, with missing components kept absent",
       %{pid: pid, match: match} do
    other =
      start_supervised!(
        Supervisor.child_spec({Collector, name: nil, export: false, run_id: Ecto.UUID.generate()},
          id: :ordinary_collector
        )
      )

    query(%{total_time: native(2000)})

    assert capture(match, fn ->
             Collector.resource_phase(:authorize, fn ->
               query(%{total_time: native(2000), query_time: native(1000)})
               Task.async(fn -> query(%{total_time: native(2000)}) end) |> Task.await()
               query(%{total_time: native(2000)})
               :exact_result
             end)
           end) == :exact_result

    query(%{total_time: native(2000)})
    d = diagnostic(pid)
    assert d.query_coverage == "available"
    assert d.counters.authorize_queries == 2
    assert d.histograms.authorize_pg_total_us.count == 2
    assert d.histograms.authorize_pg_total_us.sum == 4000
    assert d.histograms.authorize_pg_query_us.count == 1
    assert d.histograms.authorize_pg_decode_us.count == 0
    assert d.histograms.authorize_pg_queue_us.count == 0
    assert diagnostic(other).query_coverage == "unavailable"
    assert diagnostic(other).counters.authorize_queries == 0

    for collector <- [pid, other] do
      s = Collector.snapshot(collector)
      assert s.histograms.pg_total_us.count == 5
      assert map_size(s.histograms) == 25 and map_size(s.counters) == 10
      refute Jason.encode!(s) =~ "DO-NOT-RETAIN"
    end
  end

  test "raised and nested callbacks restore numeric scope and propagate exact outcomes", %{
    pid: pid,
    match: match
  } do
    assert_raise ArgumentError, "DO-NOT-RETAIN", fn ->
      capture(match, fn ->
        Collector.resource_phase(:authorize, fn ->
          query(%{total_time: native(2000)})
          raise ArgumentError, "DO-NOT-RETAIN"
        end)
      end)
    end

    query(%{total_time: native(2000)})

    assert capture(match, fn ->
             Collector.resource_phase(:authorize, fn ->
               assert capture(match, fn -> :nested_result end) == :nested_result
               query(%{total_time: native(2000)})
               :outer_result
             end)
           end) == :outer_result

    query(%{total_time: native(2000)})
    d = diagnostic(pid)
    assert d.counters.delivery_started == 2
    assert d.counters.delivery_returned == 1
    assert d.counters.delivery_raised == 1
    assert d.counters.nested_skipped == 1
    assert d.counters.authorize_queries == 2
    refute Jason.encode!(Collector.snapshot(pid)) =~ "DO-NOT-RETAIN"
  end

  test "invalid scoped query durations affect only diagnostic counters and storage stays fixed",
       %{pid: pid, match: match} do
    before = Collector.snapshot(pid)
    config = Enum.find(:telemetry.list_handlers(@query), &(&1.id == @handler)).config

    capture(match, fn ->
      Collector.resource_phase(:authorize, fn ->
        for n <- [-1, 1.5, native(1_000_000_000_001)] do
          Collector.resource_query(@query, %{total_time: n}, %{query: "DO-NOT-RETAIN"}, config)
        end

        for _ <- 1..2000, do: query(%{total_time: native(2000)})
      end)
    end)

    after_call = Collector.snapshot(pid)
    d = after_call.diagnostics.resource_phases
    assert d.counters.diagnostic_invalid == 3
    assert after_call.counters.invalid_measurements == before.counters.invalid_measurements
    assert d.histograms.authorize_pg_total_us.count == 2000
    assert d.counters.authorize_queries == 2003
    assert before.storage_entries == after_call.storage_entries
    assert byte_size(Jason.encode!(after_call)) < 65536
  end

  @tag :resource_active
  test "disabled, unrelated, expired and missing named capture preserve callbacks", %{
    pid: pid,
    match: match
  } do
    before = Collector.snapshot(pid)
    assert capture(Ecto.UUID.generate(), fn -> :foreign end) == :foreign
    Application.put_env(:juegamuchachon, :benchmark_enabled, false)
    assert capture(match, fn -> :disabled end) == :disabled
    assert diagnostic(pid).active == false
    assert diagnostic(pid).query_coverage == "unavailable"
    Application.put_env(:juegamuchachon, :benchmark_enabled, true)
    state = :sys.get_state(pid)
    expired = System.monotonic_time(:millisecond) - 1
    :sys.replace_state(pid, &%{&1 | deadline: expired})
    :telemetry.detach(@handler)
    :ok = :telemetry.attach(@handler, @query, &Collector.resource_query/4, {state.table, expired})
    assert capture(match, fn -> :expired end) == :expired
    assert diagnostic(pid).query_coverage == "unavailable"

    assert Collector.snapshot(pid).diagnostics.resource_phases.counters ==
             before.diagnostics.resource_phases.counters

    stop_supervised!(Collector)
    assert capture(match, fn -> :missing end) == :missing
    refute Enum.any?(:telemetry.list_handlers(@query), &(&1.id == @handler))
  end

  test "named restart replaces its dedicated handler and stopping detaches it", %{
    pid: pid,
    match: match
  } do
    monitor = Process.monitor(pid)
    Process.exit(pid, :kill)
    assert_receive {:DOWN, ^monitor, :process, ^pid, :killed}
    restarted = await_restart(pid, 100)
    assert Enum.count(:telemetry.list_handlers(@query), &(&1.id == @handler)) == 1
    :telemetry.execute([:juegamuchachon, :game, :started], %{at_ms: 0}, %{match_id: match})

    capture(match, fn ->
      Collector.resource_phase(:authorize, fn -> query(%{total_time: native(2000)}) end)
    end)

    assert diagnostic(restarted).counters.authorize_queries == 1
    stop_supervised!(Collector)
    refute Enum.any?(:telemetry.list_handlers(@query), &(&1.id == @handler))
  end

  @tag :resource_invalid
  test "invalid phase call markers cannot admit a diagnostic elapsed sample", %{pid: pid} do
    before = Collector.snapshot(pid)

    :telemetry.execute(
      [:juegamuchachon, :game, :resource_delivery],
      %{
        {:calls, :authorize} => "DO-NOT-RETAIN",
        delivery: native(2000),
        returned: 1,
        raised: 0,
        nested_skipped: 0,
        authorize: native(1000)
      },
      %{}
    )

    after_call = Collector.snapshot(pid)
    assert after_call.diagnostics.resource_phases.histograms.authorize_us.count == 0
    assert after_call.diagnostics.resource_phases.counters.diagnostic_invalid == 1
    assert after_call.counters.invalid_measurements == before.counters.invalid_measurements
    refute Jason.encode!(after_call) =~ "DO-NOT-RETAIN"
  end

  defp await_restart(_, 0), do: flunk("diagnostic Collector did not restart")

  defp await_restart(old, remaining) do
    case Process.whereis(Collector) do
      pid when is_pid(pid) and pid != old ->
        Collector.snapshot(pid)
        pid

      _ ->
        Process.sleep(10)
        await_restart(old, remaining - 1)
    end
  end
end
