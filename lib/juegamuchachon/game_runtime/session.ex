defmodule Juegamuchachon.GameRuntime.Session do
  @moduledoc false
  use GenServer, restart: :temporary
  alias Juegamuchachon.{GameRuntime, Games}
  alias GameRuntime.Clock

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
      last_tick_ms: now,
      tick_due_ms: nil
    }

    metric(:started, %{at_ms: now}, state)
    {:ok, schedule(state)}
  end

  @impl true
  def handle_call(:snapshot, _from, state), do: {:reply, {:ok, snapshot(state)}, state}

  def handle_call({:subscribe, user, pid}, _from, state) do
    count = Enum.count(state.subscribers, fn {_, {owner, _}} -> owner == user end)

    cond do
      Map.has_key?(state.subscribers, pid) ->
        {:reply, {:ok, snapshot(state)}, state}

      count >= 8 ->
        {:reply, {:error, :connection_limit}, state}

      true ->
        ref = Process.monitor(pid)

        {:reply, {:ok, snapshot(state)},
         %{state | subscribers: Map.put(state.subscribers, pid, {user, ref})}}
    end
  end

  def handle_call({:input, user, attrs}, _from, state) do
    state = step(state)
    now = Clock.now()
    {window, count} = Map.get(state.rates, user, {now, 0})
    {window, count} = if now - window >= 1000, do: {now, 0}, else: {window, count}
    state = %{state | rates: Map.put(state.rates, user, {window, count + 1})}

    command = state.adapter.validate_input(attrs)

    result =
      cond do
        state.terminal ->
          {:error, :finished}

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

        state = %{
          state
          | simulation: state.adapter.input(state.simulation, user, input, now),
            seq: Map.put(state.seq, user, attrs["seq"])
        }

        metric(:input, %{count: 1}, state)
        {:reply, {:ok, %{"seq" => attrs["seq"]}}, state}

      error ->
        metric(:rejected, %{count: 1}, state)
        {:reply, error, state}
    end
  end

  def handle_call(:advance, _from, state) do
    state = step(state)
    {:reply, {:ok, snapshot(state)}, state}
  end

  @impl true
  def handle_info(:tick, state) do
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

  def handle_info({:DOWN, ref, :process, pid, _}, state) do
    case Map.get(state.subscribers, pid) do
      {_, ^ref} -> {:noreply, %{state | subscribers: Map.delete(state.subscribers, pid)}}
      _ -> {:noreply, state}
    end
  end

  defp step(%{terminal: terminal} = state) when not is_nil(terminal), do: state

  defp step(state) do
    simulation = state.adapter.tick(state.simulation, Clock.now())
    state = %{state | simulation: simulation}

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

  defp snapshot(%{terminal: terminal}) when not is_nil(terminal),
    do: %{"status" => "pending_settlement", "outcome" => terminal}

  defp snapshot(state),
    do:
      state.adapter.snapshot(state.simulation)
      |> Map.merge(%{
        "status" => "running",
        "sequences" => Map.new(state.seq, fn {id, seq} -> {Integer.to_string(id), seq} end)
      })

  defp broadcast(state) do
    payload = snapshot(state)
    measured? = Juegamuchachon.Benchmarks.enabled?()

    {sent, skipped, queue_max} =
      Enum.reduce(state.subscribers, {0, 0, 0}, fn {pid, _}, {sent, skipped, maximum} ->
        case Process.info(pid, :message_queue_len) do
          {:message_queue_len, size} when size < 4 ->
            message =
              if measured?,
                do: {:game_state, payload, System.monotonic_time()},
                else: {:game_state, payload}

            send(pid, message)
            {sent + 1, skipped, max(maximum, size)}

          {:message_queue_len, size} ->
            {sent, skipped + 1, max(maximum, size)}

          _ ->
            {sent, skipped + 1, maximum}
        end
      end)

    metric(
      :snapshot,
      %{
        bytes: byte_size(Jason.encode!(payload)),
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
