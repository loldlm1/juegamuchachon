defmodule Juegamuchachon.GameRuntime.Session do
  @moduledoc false
  use GenServer, restart: :temporary
  alias Juegamuchachon.{GameRuntime, Games}
  alias GameRuntime.Clock
  alias Games.Rebulu.Standings

  def start_link(match),
    do:
      GenServer.start_link(__MODULE__, match,
        name: {:via, Registry, {GameRuntime.Registry, match.id}}
      )

  @impl true
  def init(match) do
    now = Clock.now()
    # Capture the wall pair before roster reads or persistence can delay launch.
    wall_start = Juegamuchachon.Clock.utc_now()
    {:ok, match} = Games.start_runtime(match.id, match.runtime_instance_id, wall_start)
    roster = Games.roster(match.id)
    {:ok, adapter} = Games.Integration.adapter(match.contract)

    state = %{
      match: match,
      adapter: adapter,
      simulation: adapter.init(roster, match.contract, now),
      seq: Map.new(roster, &{&1, 0}),
      rates: %{},
      subscribers: %{},
      last_sent: now,
      terminal: nil,
      revision: 0,
      public_names:
        if(adapter in [Games.Rebulu, Games.Bolas], do: Games.public_roster(match.id), else: nil),
      standings: nil,
      last_tick_ms: now,
      tick_due_ms: nil
    }

    state = refresh_standings(state)
    metric(:started, %{at_ms: now}, state)

    Juegamuchachon.Diagnostics.record(
      Juegamuchachon.Diagnostics.match_context(match),
      "runtime_started"
    )

    {:ok, schedule(state)}
  end

  @impl true
  def handle_call(request, from, state) do
    started = System.monotonic_time(:millisecond)

    try do
      dispatch_call(request, from, state)
    rescue
      exception ->
        Juegamuchachon.Diagnostics.record(
          Juegamuchachon.Diagnostics.match_context(state.match),
          "runtime_failed",
          %{reason: "exception"}
        )

        reraise exception, __STACKTRACE__
    after
      duration = max(System.monotonic_time(:millisecond) - started, 0)

      if duration >= 250,
        do:
          Juegamuchachon.Diagnostics.record(
            Juegamuchachon.Diagnostics.match_context(state.match),
            "runtime_slow",
            %{duration_ms: min(duration, 3_600_000), reason: "slow"}
          )
    end
  end

  defp dispatch_call(request, from, state) do
    if Juegamuchachon.Benchmarks.enabled?() do
      source = call_source(request)
      started = System.monotonic_time()

      try do
        call(request, from, state, true)
      after
        call_timing(:call, System.monotonic_time() - started, source)
      end
    else
      call(request, from, state, false)
    end
  end

  defp call({:snapshot, user}, _from, state, _measured?),
    do: {:reply, {:ok, own_snapshot(state, user)}, state}

  defp call({:subscribe, user, pid}, _from, state, _measured?) do
    count = Enum.count(state.subscribers, fn {_, {owner, _}} -> owner == user end)

    cond do
      Map.has_key?(state.subscribers, pid) ->
        {:reply, {:ok, own_snapshot(state, user)}, state}

      count >= 8 ->
        {:reply, {:error, :connection_limit}, state}

      true ->
        ref = Process.monitor(pid)

        {:reply, {:ok, own_snapshot(state, user)},
         %{state | subscribers: Map.put(state.subscribers, pid, {user, ref})}}
    end
  end

  defp call({:input, identity, attrs}, _from, state, measured?) do
    user = identity.user_id
    state = call_step(state, :input, measured?)
    now = Clock.now()
    {window, count} = Map.get(state.rates, user, {now, 0})
    {window, count} = if now - window >= 1000, do: {now, 0}, else: {window, count}
    state = %{state | rates: Map.put(state.rates, user, {window, count + 1})}

    command = state.adapter.validate_input(attrs)

    result =
      cond do
        state.adapter in [Games.Rebulu, Games.Bolas] and
            not match?({:ok, %{status: "running"}}, Games.authorize(identity, state.match.id)) ->
          {:error, :unauthorized}

        state.terminal ->
          {:error, :finished}

        state.adapter in [Games.Rebulu, Games.Bolas] and
            elem(Process.info(self(), :message_queue_len), 1) >
              state.match.contract["max_pending_commands"] ->
          {:error, :rate_limited}

        count >= 20 ->
          {:error, :rate_limited}

        not match?({:ok, _}, command) ->
          {:error, :invalid_input}

        not is_integer(attrs["seq"]) or attrs["seq"] not in 1..1_000_000 ->
          {:error, :invalid_input}

        attrs["seq"] != Map.fetch!(state.seq, user) + 1 ->
          {:error, :sequence}

        true ->
          :ok
      end

    case result do
      :ok ->
        {:ok, input} = command

        case apply_input(state, user, input, now) do
          {:ok, simulation, details} ->
            state = %{
              state
              | simulation: simulation,
                seq: Map.put(state.seq, user, attrs["seq"]),
                revision: state.revision + 1
            }

            state = refresh_standings(state)
            metric(:input, %{count: 1}, state)

            reply =
              if function_exported?(state.adapter, :own_snapshot, 2),
                do: Map.put(details, "snapshot", own_snapshot(state, user)),
                else: details

            {:reply, {:ok, Map.put(reply, "seq", attrs["seq"])}, state}

          error ->
            metric(:rejected, %{count: 1}, state)
            {:reply, error, state}
        end

      error ->
        metric(:rejected, %{count: 1}, state)
        {:reply, error, state}
    end
  end

  defp call(:advance, _from, state, measured?) do
    state = call_step(state, :advance, measured?)
    {:reply, {:ok, snapshot(state)}, state}
  end

  defp apply_input(state, user, input, now) do
    if function_exported?(state.adapter, :accept_input, 4),
      do: state.adapter.accept_input(state.simulation, user, input, now),
      else: {:ok, state.adapter.input(state.simulation, user, input, now), %{}}
  end

  defp call_source({:snapshot, _}), do: :snapshot
  defp call_source({:subscribe, _, _}), do: :subscribe
  defp call_source({:input, _, _}), do: :input
  defp call_source(:advance), do: :advance

  defp call_step(state, _source, false), do: step(state)

  defp call_step(state, source, true) do
    started = System.monotonic_time()

    try do
      step(state)
    after
      call_timing(:call_step, System.monotonic_time() - started, source)
    end
  end

  # Full call body and its step subset overlap. Neither includes mailbox wait,
  # caller authorization, Channel handling or transport. `after` also captures
  # ordinary exceptions before the existing runtime failure handling takes over.
  defp call_timing(event, duration, source),
    do:
      :telemetry.execute([:juegamuchachon, :game, event], %{duration: duration}, %{source: source})

  @impl true
  def handle_info(:tick, state) do
    try do
      tick(state)
    rescue
      exception ->
        Juegamuchachon.Diagnostics.record(
          Juegamuchachon.Diagnostics.match_context(state.match),
          "runtime_failed",
          %{reason: "exception"}
        )

        reraise exception, __STACKTRACE__
    end
  end

  def handle_info({:DOWN, ref, :process, pid, _}, state) do
    case Map.get(state.subscribers, pid) do
      {_, ^ref} -> {:noreply, %{state | subscribers: Map.delete(state.subscribers, pid)}}
      _ -> {:noreply, state}
    end
  end

  @impl true
  def terminate(reason, state) do
    phase = if reason in [:normal, :shutdown], do: "runtime_stopped", else: "runtime_failed"

    Juegamuchachon.Diagnostics.record(
      Juegamuchachon.Diagnostics.match_context(state.match),
      phase
    )

    :ok
  end

  defp tick(state) do
    started = System.monotonic_time()
    actual_ms = Clock.now()
    due = state.tick_due_ms
    interval = max(actual_ms - state.last_tick_ms, 0)
    state = step(state)
    step_duration = System.monotonic_time() - started
    metric(:tick, %{duration: step_duration}, state)
    terminal? = not is_nil(state.terminal)
    state = %{state | last_tick_ms: actual_ms, tick_due_ms: nil}

    state =
      if terminal? do
        broadcast(state)
        state
      else
        state =
          if actual_ms - state.last_sent >= state.match.contract["snapshot_ms"] do
            broadcast(state)
            %{state | last_sent: actual_ms}
          else
            state
          end

        schedule(state)
      end

    duration = System.monotonic_time() - started
    duration_ms = System.convert_time_unit(duration, :native, :millisecond)

    if duration_ms >= 250,
      do:
        Juegamuchachon.Diagnostics.record(
          Juegamuchachon.Diagnostics.match_context(state.match),
          "runtime_slow",
          %{duration_ms: min(duration_ms, 3_600_000), reason: "slow"}
        )

    metric(
      :update,
      %{
        duration: duration,
        step_duration: step_duration,
        scheduled: if(is_integer(due), do: 1, else: 0),
        scheduled_lateness_ms: if(is_integer(due), do: max(actual_ms - due, 0), else: 0),
        interval_ms: interval,
        overrun:
          if(
            System.convert_time_unit(duration, :native, :microsecond) >
              state.match.contract["tick_ms"] * 1000,
            do: 1,
            else: 0
          ),
        queue_len: elem(Process.info(self(), :message_queue_len), 1)
      },
      state
    )

    if terminal?, do: {:stop, :normal, state}, else: {:noreply, state}
  end

  defp step(%{terminal: terminal} = state) when not is_nil(terminal), do: state

  defp step(state) do
    simulation = state.adapter.tick(state.simulation, Clock.now())
    revision = state.revision + if(simulation == state.simulation, do: 0, else: 1)
    state = %{state | simulation: simulation, revision: revision} |> refresh_standings()

    if state.adapter.finished?(simulation) do
      outcome = state.adapter.outcome(simulation)

      started = System.monotonic_time()

      case Games.save_outcome(state.match.id, state.match.runtime_instance_id, outcome) do
        {:ok, _} ->
          metric(
            :outcome_saved,
            %{duration: System.monotonic_time() - started, at_ms: Clock.now()},
            state
          )

          %{state | terminal: outcome}

        _ ->
          raise "Unable to freeze finite game outcome"
      end
    else
      state
    end
  end

  defp refresh_standings(%{adapter: adapter} = state)
       when adapter in [Games.Rebulu, Games.Bolas] do
    scores = Map.new(state.simulation.players, fn {id, player} -> {id, player.score} end)
    {:ok, prepared} = Standings.prepare(state.match.contract, state.public_names, scores)
    %{state | standings: prepared}
  end

  defp refresh_standings(state), do: state

  defp snapshot(%{adapter: adapter, terminal: terminal} = state)
       when adapter in [Games.Rebulu, Games.Bolas] and not is_nil(terminal),
       do: %{
         "status" => "pending_settlement",
         "completed" => true,
         "duration_ms" => 180_000,
         "elapsed_ms" => 180_000,
         "revision" => state.revision
       }

  defp snapshot(%{terminal: terminal}) when not is_nil(terminal),
    do: %{"status" => "pending_settlement", "outcome" => terminal}

  defp snapshot(state) do
    payload = state.adapter.snapshot(state.simulation) |> Map.put("status", "running")

    payload =
      if state.adapter in [Games.Rebulu, Games.Bolas],
        do: Map.put(payload, "revision", state.revision),
        else: payload

    if function_exported?(state.adapter, :own_snapshot, 2),
      do: payload,
      else:
        Map.put(
          payload,
          "sequences",
          Map.new(state.seq, fn {id, seq} -> {Integer.to_string(id), seq} end)
        )
  end

  defp own_snapshot(state, user), do: snapshot(state) |> personalize(state, user)
  defp personalize(payload, state, user), do: Map.merge(payload, own_projection(state, user))

  defp own_projection(%{terminal: nil, adapter: Juegamuchachon.Games.SnakeBoost} = state, user),
    do: Juegamuchachon.Games.Snake.own_impulso(state.simulation, user)

  defp own_projection(%{adapter: adapter} = state, user)
       when adapter in [Games.Rebulu, Games.Bolas] do
    shared = %{"standings" => Standings.personalize(state.standings, user)}

    if is_nil(state.terminal) do
      state.adapter.own_snapshot(state.simulation, user)
      |> Map.put("sequences", %{Integer.to_string(user) => Map.fetch!(state.seq, user)})
      |> Map.merge(shared)
    else
      shared
    end
  end

  defp own_projection(%{terminal: nil} = state, user) do
    if function_exported?(state.adapter, :own_snapshot, 2),
      do:
        Map.put(state.adapter.own_snapshot(state.simulation, user), "sequences", %{
          Integer.to_string(user) => Map.fetch!(state.seq, user)
        }),
      else: %{}
  end

  defp own_projection(_, _), do: %{}

  # OTP can report the last input, failure payload and debug history as well as
  # state. Keep only aggregate context; all other values may contain credentials
  # or private game data. Preserve exactly the keys supplied by OTP.
  @impl true
  def format_status(status) do
    Map.new(status, fn
      {:state,
       %{
         match: %{id: id},
         adapter: adapter,
         seq: seq,
         subscribers: subscribers,
         terminal: terminal
       }}
      when is_binary(id) and is_atom(adapter) and is_map(seq) and is_map(subscribers) ->
        {:state,
         %{
           match_id: id,
           adapter: adapter,
           participants: map_size(seq),
           connections: map_size(subscribers),
           terminal?: not is_nil(terminal)
         }}

      {:log, _} ->
        {:log, []}

      {key, _} ->
        {key, :redacted}
    end)
  end

  defp broadcast(state) do
    Juegamuchachon.Diagnostics.trace(
      Juegamuchachon.Diagnostics.match_context(state.match),
      "snapshot_queued",
      %{count: map_size(state.subscribers)}
    )

    payload = snapshot(state)
    measured? = Juegamuchachon.Benchmarks.enabled?()

    public_bytes = byte_size(Jason.encode!(payload))

    {sent, skipped, queue_max, bytes} =
      Enum.reduce(state.subscribers, {0, 0, 0, public_bytes}, fn {pid, {user, _}},
                                                                 {sent, skipped, maximum, bytes} ->
        case Process.info(pid, :message_queue_len) do
          {:message_queue_len, size} when size < 4 ->
            own = own_projection(state, user)
            own_payload = Map.merge(payload, own)
            # Rebulú measures the actual object, including personalized rows.
            # Retain legacy shared-geometry accounting for other adapters.
            own_bytes =
              cond do
                state.adapter in [Games.Rebulu, Games.Bolas] ->
                  byte_size(Jason.encode!(own_payload))

                map_size(own) == 0 ->
                  public_bytes

                true ->
                  public_bytes + byte_size(Jason.encode!(own)) - 1
              end

            message =
              if measured?,
                do: {:game_state, own_payload, System.monotonic_time()},
                else: {:game_state, own_payload}

            send(pid, message)
            {sent + 1, skipped, max(maximum, size), max(bytes, own_bytes)}

          {:message_queue_len, size} ->
            {sent, skipped + 1, max(maximum, size), bytes}

          _ ->
            {sent, skipped + 1, maximum, bytes}
        end
      end)

    metric(
      :snapshot,
      %{
        bytes: bytes,
        recipients: map_size(state.subscribers),
        sent: sent,
        skipped: skipped,
        queue_max: queue_max
      },
      state
    )
  end

  defp metric(event, measurements, state),
    do:
      :telemetry.execute([:juegamuchachon, :game, event], measurements, %{
        match_id: state.match.id,
        adapter: state.match.contract["adapter"],
        phase: if(is_nil(state.terminal), do: :running, else: :terminal)
      })

  # Preserve processing-plus-delay cadence. Due/lateness make its drift visible;
  # this instrumentation does not silently introduce a fixed-rate game loop.
  defp schedule(state) do
    if Application.get_env(:juegamuchachon, :game_runtime_auto_tick, true) do
      interval = state.match.contract["tick_ms"]
      due = Clock.now() + interval
      Process.send_after(self(), :tick, interval)
      %{state | tick_due_ms: due}
    else
      %{state | tick_due_ms: nil}
    end
  end
end
