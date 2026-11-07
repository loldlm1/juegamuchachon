defmodule Juegamuchachon.Benchmarks.Collector do
  @moduledoc "Bounded numeric-only, private test/staging performance capture."
  use GenServer
  alias Juegamuchachon.Benchmarks

  @window_ms 600_000
  @path "/tmp/jm-benchmark-metrics.json"
  @buckets [
    50,
    100,
    250,
    500,
    1_000,
    2_000,
    5_000,
    10_000,
    20_000,
    50_000,
    100_000,
    200_000,
    500_000,
    1_000_000,
    5_000_000,
    60_000_000,
    1_000_000_000,
    1_000_000_000_000
  ]
  @histograms ~w(update_running_us update_terminal_us step_us session_input_us session_snapshot_us session_subscribe_us session_advance_us input_step_us advance_step_us scheduled_lateness_us interval_us runtime_queue snapshot_bytes snapshot_queue channel_delivery_us channel_queue_us outcome_save_us pg_total_us pg_query_us pg_decode_us pg_queue_us vm_memory_bytes vm_run_queue vm_processes collector_queue)a
  @counters ~w(scheduled_updates overruns accepted_inputs rejected_inputs snapshots_sent snapshots_skipped snapshot_recipients pg_errors invalid_measurements cohort_overflow)a
  @events Enum.map(
            ~w(started input rejected snapshot tick update call call_step outcome_saved channel_delivery)a,
            &[:juegamuchachon, :game, &1]
          ) ++ [[:juegamuchachon, :repo, :query]]
  # Diagnostic-source-only instrumentation. This branch must never be merged
  # into the quality/final source or described as exact-original performance.
  @resource_scope {__MODULE__, :resource_scope}
  @resource_query_handler {__MODULE__, :resource_query}
  @resource_phases [:authorize, :fallback, :push, :authorize_contract, :fallback_contract]
  @resource_histograms ~w(delivery_us authorize_us authorize_contract_us push_us fallback_us fallback_contract_us authorize_pg_total_us authorize_pg_query_us authorize_pg_decode_us authorize_pg_queue_us fallback_pg_total_us fallback_pg_query_us fallback_pg_decode_us fallback_pg_queue_us)a
  @resource_counters ~w(delivery_started delivery_returned delivery_raised nested_skipped authorize_queries fallback_queries unexpected_other_phase_queries diagnostic_invalid)a

  def resource_delivery(match_id, started, fun) do
    cond do
      not Benchmarks.enabled?() or not resource_eligible?(match_id) ->
        fun.()

      Process.get(@resource_scope) != nil ->
        resource_increment(:nested_skipped, 1)
        fun.()

      true ->
        Process.put(@resource_scope, %{
          phase: nil,
          elapsed: %{},
          calls: %{},
          finished: nil,
          nested_skipped: 0
        })

        try do
          fun.()
        after
          context = Process.delete(@resource_scope)
          finished = context.finished || System.monotonic_time()

          measurements = %{
            delivery: finished - started,
            returned: if(context.finished, do: 1, else: 0),
            raised: if(context.finished, do: 0, else: 1),
            nested_skipped: context.nested_skipped
          }

          measurements =
            Enum.reduce(@resource_phases, measurements, fn phase, result ->
              result
              |> Map.put(phase, Map.get(context.elapsed, phase, 0))
              |> Map.put({:calls, phase}, Map.get(context.calls, phase, 0))
            end)

          :telemetry.execute([:juegamuchachon, :game, :resource_delivery], measurements, %{})
        end
    end
  end

  defp resource_eligible?(match_id) do
    with {:ok, _} <- Ecto.UUID.cast(match_id),
         owner when is_pid(owner) <- Process.whereis(__MODULE__),
         %{config: {table, deadline}} <-
           Enum.find(
             :telemetry.list_handlers([:juegamuchachon, :repo, :query]),
             &(&1.id == @resource_query_handler)
           ),
         true <- System.monotonic_time(:millisecond) <= deadline,
         ^owner <- :ets.info(table, :owner) do
      tag = :crypto.hash(:sha256, match_id) |> Base.encode16(case: :lower) |> binary_part(0, 16)

      Enum.any?(0..1, fn slot ->
        case :ets.lookup(table, {:cohort, slot}) do
          [{_, ^tag, _, _}] -> true
          _ -> false
        end
      end)
    else
      _ -> false
    end
  rescue
    ArgumentError -> false
  end

  def resource_finished(finished) do
    if context = Process.get(@resource_scope),
      do: Process.put(@resource_scope, %{context | finished: finished})

    :ok
  end

  def resource_phase(phase, fun) when phase in [:authorize, :fallback, :push] do
    if context = Process.get(@resource_scope) do
      Process.put(@resource_scope, %{context | phase: phase})
      started = System.monotonic_time()

      try do
        fun.()
      after
        resource_elapsed(phase, System.monotonic_time() - started, context.phase)
      end
    else
      fun.()
    end
  end

  def resource_contract(fun) do
    case Process.get(@resource_scope) do
      %{phase: parent} when parent in [:authorize, :fallback] ->
        key = if parent == :authorize, do: :authorize_contract, else: :fallback_contract
        started = System.monotonic_time()

        try do
          fun.()
        after
          resource_elapsed(key, System.monotonic_time() - started, parent)
        end

      _ ->
        fun.()
    end
  end

  defp resource_elapsed(key, elapsed, parent) do
    context = Process.get(@resource_scope)

    Process.put(@resource_scope, %{
      context
      | phase: parent,
        elapsed: Map.update(context.elapsed, key, elapsed, &(&1 + elapsed)),
        calls: Map.update(context.calls, key, 1, &(&1 + 1))
    })
  end

  defp resource_increment(key, n) do
    context = Process.get(@resource_scope)
    Process.put(@resource_scope, Map.update!(context, key, &(&1 + n)))
  end

  def start_link(opts \\ []) do
    if Benchmarks.enabled?(),
      do: GenServer.start_link(__MODULE__, opts, name: Keyword.get(opts, :name, __MODULE__)),
      else: :ignore
  end

  def snapshot(pid \\ __MODULE__), do: GenServer.call(pid, :snapshot)

  @impl true
  def init(opts) do
    Process.flag(:trap_exit, true)
    run_id = Keyword.get(opts, :run_id, Application.get_env(:juegamuchachon, :benchmark_run_id))

    unless match?({:ok, _}, Ecto.UUID.cast(run_id)),
      do: raise(ArgumentError, "A benchmark run UUID is required")

    table = :ets.new(__MODULE__, [:set, :public, write_concurrency: true, read_concurrency: true])

    for key <- @histograms,
        do:
          :ets.insert(table, List.to_tuple([key, 0, 0, 0] ++ List.duplicate(0, length(@buckets))))

    for key <- @counters, do: :ets.insert(table, {key, 0})

    for key <- @resource_histograms,
        do:
          :ets.insert(
            table,
            List.to_tuple([{:resource_hist, key}, 0, 0, 0] ++ List.duplicate(0, length(@buckets)))
          )

    for key <- @resource_counters, do: :ets.insert(table, {{:resource_count, key}, 0})
    for slot <- 0..1, do: :ets.insert(table, {{:cohort, slot}, nil, nil, nil})
    deadline = System.monotonic_time(:millisecond) + @window_ms
    # A registered collector has one stable attachment across an untrappable
    # kill/restart. terminate/2 alone cannot detach a killed process's handler.
    handler = {__MODULE__, Keyword.get(opts, :name, __MODULE__) || self()}
    :telemetry.detach(handler)

    :ok =
      :telemetry.attach_many(
        handler,
        @events ++ [[:juegamuchachon, :game, :resource_delivery]],
        &__MODULE__.handle_event/4,
        {table, deadline}
      )

    resource_handler =
      if Keyword.get(opts, :name, __MODULE__) == __MODULE__ do
        :telemetry.detach(@resource_query_handler)

        :ok =
          :telemetry.attach(
            @resource_query_handler,
            [:juegamuchachon, :repo, :query],
            &__MODULE__.resource_query/4,
            {table, deadline}
          )

        @resource_query_handler
      end

    state = %{
      table: table,
      deadline: deadline,
      handler: handler,
      resource_handler: resource_handler,
      run_id: run_id,
      export: Keyword.get(opts, :export, true)
    }

    send(self(), :sample)
    {:ok, state}
  end

  @doc false
  def handle_event(event, measurements, metadata, {table, deadline}) do
    if System.monotonic_time(:millisecond) <= deadline do
      record(event, measurements, metadata, table)
    end
  rescue
    # A concurrently stopping collector must never break the application event.
    ArgumentError -> :ok
  end

  @doc false
  def resource_query(_event, measurements, _metadata, {table, deadline}) do
    if System.monotonic_time(:millisecond) <= deadline do
      case Process.get(@resource_scope) do
        %{phase: phase} when phase in [:authorize, :fallback] ->
          count_key = if phase == :authorize, do: :authorize_queries, else: :fallback_queries
          resource_count(table, count_key, 1)

          for {field, key} <- resource_query_keys(phase),
              do: resource_duration(table, key, measurements[field])

        %{} ->
          resource_count(table, :unexpected_other_phase_queries, 1)

        _ ->
          :ok
      end
    end
  rescue
    ArgumentError -> :ok
  end

  defp resource_query_keys(:authorize),
    do: [
      total_time: :authorize_pg_total_us,
      query_time: :authorize_pg_query_us,
      decode_time: :authorize_pg_decode_us,
      queue_time: :authorize_pg_queue_us
    ]

  defp resource_query_keys(:fallback),
    do: [
      total_time: :fallback_pg_total_us,
      query_time: :fallback_pg_query_us,
      decode_time: :fallback_pg_decode_us,
      queue_time: :fallback_pg_queue_us
    ]

  defp record([:juegamuchachon, :game, :resource_delivery], m, _, t) do
    resource_count(t, :delivery_started, 1)

    for {key, field} <- [
          delivery_returned: :returned,
          delivery_raised: :raised,
          nested_skipped: :nested_skipped
        ],
        do: resource_count(t, key, m[field])

    resource_duration(t, :delivery_us, m[:delivery])

    for {phase, key} <- [
          authorize: :authorize_us,
          fallback: :fallback_us,
          push: :push_us,
          authorize_contract: :authorize_contract_us,
          fallback_contract: :fallback_contract_us
        ] do
      case m[{:calls, phase}] do
        n when is_integer(n) and n in 1..1_000_000 -> resource_duration(t, key, m[phase])
        n when n in [nil, 0] -> :ok
        _ -> resource_count(t, :diagnostic_invalid, 1)
      end
    end
  end

  defp record([:juegamuchachon, :game, :update], m, meta, t) do
    duration(
      t,
      if(meta[:phase] == :terminal, do: :update_terminal_us, else: :update_running_us),
      m[:duration]
    )

    duration(t, :step_us, m[:step_duration])

    for {key, field} <- [scheduled_lateness_us: :scheduled_lateness_ms, interval_us: :interval_ms],
        do: scaled(t, key, m[field], 1_000)

    value(t, :runtime_queue, m[:queue_len])
    count(t, :scheduled_updates, m[:scheduled])
    count(t, :overruns, m[:overrun])
  end

  defp record([:juegamuchachon, :game, :call], m, %{source: source}, t)
       when source in [:input, :snapshot, :subscribe, :advance] do
    key =
      case source do
        :input -> :session_input_us
        :snapshot -> :session_snapshot_us
        :subscribe -> :session_subscribe_us
        :advance -> :session_advance_us
      end

    duration(t, key, m[:duration])
  end

  defp record([:juegamuchachon, :game, :call_step], m, %{source: source}, t)
       when source in [:input, :advance],
       do:
         duration(
           t,
           if(source == :input, do: :input_step_us, else: :advance_step_us),
           m[:duration]
         )

  defp record([:juegamuchachon, :game, :snapshot], m, _, t) do
    value(t, :snapshot_bytes, m[:bytes])
    value(t, :snapshot_queue, m[:queue_max])

    for {key, field} <- [
          snapshots_sent: :sent,
          snapshots_skipped: :skipped,
          snapshot_recipients: :recipients
        ],
        do: count(t, key, m[field])
  end

  defp record([:juegamuchachon, :game, :channel_delivery], m, _, t) do
    duration(t, :channel_delivery_us, m[:duration])
    duration(t, :channel_queue_us, m[:queue_delay])
  end

  defp record([:juegamuchachon, :repo, :query], m, meta, t) do
    for {key, field} <- [
          pg_total_us: :total_time,
          pg_query_us: :query_time,
          pg_decode_us: :decode_time,
          pg_queue_us: :queue_time
        ],
        do: duration(t, key, m[field])

    if match?({:error, _}, meta[:result]), do: count(t, :pg_errors, 1)
  end

  defp record([:juegamuchachon, :game, :input], _, _, t), do: count(t, :accepted_inputs, 1)
  defp record([:juegamuchachon, :game, :rejected], _, _, t), do: count(t, :rejected_inputs, 1)

  defp record([:juegamuchachon, :game, :started], m, meta, t),
    do: cohort(t, meta[:match_id], m[:at_ms], :start)

  defp record([:juegamuchachon, :game, :outcome_saved], m, meta, t) do
    duration(t, :outcome_save_us, m[:duration])
    cohort(t, meta[:match_id], m[:at_ms], :outcome)
  end

  defp record(_, _, _, _), do: :ok

  defp resource_duration(_, _, nil), do: :ok

  defp resource_duration(t, key, n) when is_integer(n) and n >= 0 do
    micros = System.convert_time_unit(n, :native, :microsecond)

    if micros <= 1_000_000_000_000,
      do: value(t, {:resource_hist, key}, micros),
      else: resource_count(t, :diagnostic_invalid, 1)
  end

  defp resource_duration(t, _, _), do: resource_count(t, :diagnostic_invalid, 1)
  defp resource_count(_, _, nil), do: :ok

  defp resource_count(t, key, n) when is_integer(n) and n in 0..1_000_000,
    do: :ets.update_counter(t, {:resource_count, key}, {2, n})

  defp resource_count(t, _, _),
    do: :ets.update_counter(t, {:resource_count, :diagnostic_invalid}, {2, 1})

  defp cohort(t, id, at, kind) when is_integer(at) do
    if match?({:ok, _}, Ecto.UUID.cast(id)) do
      tag = :crypto.hash(:sha256, id) |> Base.encode16(case: :lower) |> binary_part(0, 16)
      rows = for slot <- 0..1, do: hd(:ets.lookup(t, {:cohort, slot}))

      case Enum.find(rows, &(elem(&1, 1) == tag)) do
        {key, _, _, _} when kind == :outcome -> :ets.update_element(t, key, {4, at})
        {_, _, _, _} -> :ok
        nil when kind == :start -> claim_slot(t, tag, at, 0)
        nil -> :ok
      end
    end
  end

  defp cohort(_, _, _, _), do: :ok
  defp claim_slot(t, _, _, 2), do: count(t, :cohort_overflow, 1)

  defp claim_slot(t, tag, at, slot) do
    key = {:cohort, slot}

    case :ets.select_replace(t, [{{key, nil, nil, nil}, [], [{:const, {key, tag, at, nil}}]}]) do
      1 -> :ok
      0 -> claim_slot(t, tag, at, slot + 1)
    end
  end

  defp duration(_, _, nil), do: :ok

  defp duration(t, key, n) when is_integer(n) and n >= 0,
    do: value(t, key, System.convert_time_unit(n, :native, :microsecond))

  defp duration(t, _, _), do: count(t, :invalid_measurements, 1)
  defp scaled(_, _, nil, _), do: :ok
  defp scaled(t, key, n, scale) when is_integer(n) and n >= 0, do: value(t, key, n * scale)
  defp scaled(t, _, _, _), do: count(t, :invalid_measurements, 1)
  defp value(_, _, nil), do: :ok

  defp value(t, key, n) when is_integer(n) and n in 0..1_000_000_000_000 do
    bucket = Enum.find_index(@buckets, &(n <= &1)) || length(@buckets) - 1
    :ets.update_counter(t, key, [{2, 1}, {3, n}, {4, 0, -n, -n}, {5 + bucket, 1}])
  end

  defp value(t, _, _), do: count(t, :invalid_measurements, 1)
  defp count(_, _, nil), do: :ok

  defp count(t, key, n) when is_integer(n) and n in 0..1_000_000,
    do: :ets.update_counter(t, key, {2, n})

  defp count(t, _, _), do: :ets.update_counter(t, :invalid_measurements, {2, 1})

  @impl true
  def handle_call(:snapshot, _, state), do: {:reply, report(state), state}
  @impl true
  def handle_info(:sample, state) do
    value(state.table, :vm_memory_bytes, :erlang.memory(:total))
    value(state.table, :vm_run_queue, :erlang.statistics(:run_queue))
    value(state.table, :vm_processes, :erlang.system_info(:process_count))
    value(state.table, :collector_queue, elem(Process.info(self(), :message_queue_len), 1))
    if state.export, do: export(report(state))

    if System.monotonic_time(:millisecond) <= state.deadline,
      do: Process.send_after(self(), :sample, 1_000)

    {:noreply, state}
  end

  defp report(state) do
    %{
      schema: "jm-benchmark-metrics-v1",
      run_id: state.run_id,
      revision: Application.get_env(:juegamuchachon, :release_revision, "development"),
      captured_at: DateTime.utc_now() |> DateTime.to_iso8601(),
      active: System.monotonic_time(:millisecond) <= state.deadline,
      window_ms: @window_ms,
      storage_entries: :ets.info(state.table, :size),
      counters: Map.new(@counters, &{&1, :ets.lookup_element(state.table, &1, 2)}),
      histograms: Map.new(@histograms, &{&1, histogram(hd(:ets.lookup(state.table, &1)))}),
      diagnostics: %{
        resource_phases: %{
          schema: "jm-resource-phases-diagnostic-v1",
          source_role: "instrumented diagnostic source only; not quality or exact-original",
          scope:
            "native elapsed time; registered active cohort only; contract is a subset; scoped PG is same-process only, not global or CPU attribution",
          active: Benchmarks.enabled?() and System.monotonic_time(:millisecond) <= state.deadline,
          query_coverage:
            if(resource_query_coverage?(state), do: "available", else: "unavailable"),
          counters:
            Map.new(
              @resource_counters,
              &{&1, :ets.lookup_element(state.table, {:resource_count, &1}, 2)}
            ),
          histograms:
            Map.new(
              @resource_histograms,
              &{&1,
               histogram(hd(:ets.lookup(state.table, {:resource_hist, &1})))
               |> Map.put(:sum, :ets.lookup_element(state.table, {:resource_hist, &1}, 3))}
            )
        }
      },
      matches:
        for(
          slot <- 0..1,
          {_, tag, started, outcome} = hd(:ets.lookup(state.table, {:cohort, slot})),
          tag != nil,
          do: %{tag: tag, started_at_ms: started, outcome_at_ms: outcome}
        )
    }
  end

  defp resource_query_coverage?(state) do
    Benchmarks.enabled?() and state.resource_handler != nil and
      System.monotonic_time(:millisecond) <= state.deadline and
      Enum.any?(
        :telemetry.list_handlers([:juegamuchachon, :repo, :query]),
        &(&1.id == state.resource_handler and &1.config == {state.table, state.deadline})
      )
  end

  defp histogram(row) do
    [_, count, sum, negmax | bins] = Tuple.to_list(row)

    %{
      count: count,
      mean: if(count == 0, do: nil, else: sum / count),
      max: if(count == 0, do: nil, else: -negmax),
      p50_upper: percentile(count, bins, 0.50),
      p95_upper: percentile(count, bins, 0.95),
      p99_upper: percentile(count, bins, 0.99),
      bucket_upper_bounds: @buckets,
      bucket_counts: bins
    }
  end

  defp percentile(0, _, _), do: nil

  defp percentile(count, bins, p) do
    threshold = ceil(count * p)

    @buckets
    |> Enum.zip(bins)
    |> Enum.reduce_while(0, fn {upper, n}, cumulative ->
      if cumulative + n >= threshold, do: {:halt, upper}, else: {:cont, cumulative + n}
    end)
  end

  defp export(report) do
    bytes = Jason.encode!(report)

    if byte_size(bytes) <= 65_536 do
      # Fixed private tmpfs paths: no client-controlled path or append-only log.
      with :ok <- File.write(@path <> ".next", bytes),
           :ok <- File.chmod(@path <> ".next", 0o600),
           :ok <- File.rename(@path <> ".next", @path),
           do: :ok
    end
  end

  @impl true
  def terminate(_, state) do
    :telemetry.detach(state.handler)
    if state.resource_handler, do: :telemetry.detach(state.resource_handler)
    :ok
  end
end
