defmodule Juegamuchachon.GameRuntime.Session do
  @moduledoc false
  use GenServer, restart: :temporary
  alias Juegamuchachon.{GameRuntime, Games}
  alias GameRuntime.Clock
  alias Games.FiniteFixture

  def start_link(match),
    do:
      GenServer.start_link(__MODULE__, match,
        name: {:via, Registry, {GameRuntime.Registry, match.id}}
      )

  @impl true
  def init(match) do
    now = Clock.now()
    roster = Games.roster(match.id)

    state = %{
      match: match,
      fixture: FiniteFixture.init(roster, match.contract, now),
      seq: Map.new(roster, &{&1, 0}),
      rates: %{},
      subscribers: %{},
      last_sent: now,
      terminal: nil
    }

    schedule(match.contract)
    {:ok, state}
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

    result =
      cond do
        state.terminal ->
          {:error, :finished}

        count >= 20 ->
          {:error, :rate_limited}

        not is_map(attrs) or Enum.sort(Map.keys(attrs)) != ~w(action seq) ->
          {:error, :invalid_input}

        attrs["action"] not in ~w(left right stop) ->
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
        state = %{
          state
          | fixture: FiniteFixture.input(state.fixture, user, attrs["action"], now),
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
    state = step(state)
    metric(:tick, %{duration: System.monotonic_time() - started}, state)

    if state.terminal do
      broadcast(state)
      {:stop, :normal, state}
    else
      now = Clock.now()

      state =
        if now - state.last_sent >= state.match.contract["snapshot_ms"] do
          broadcast(state)
          %{state | last_sent: now}
        else
          state
        end

      schedule(state.match.contract)
      {:noreply, state}
    end
  end

  def handle_info({:DOWN, ref, :process, pid, _}, state) do
    case Map.get(state.subscribers, pid) do
      {_, ^ref} -> {:noreply, %{state | subscribers: Map.delete(state.subscribers, pid)}}
      _ -> {:noreply, state}
    end
  end

  defp step(%{terminal: terminal} = state) when not is_nil(terminal), do: state

  defp step(state) do
    fixture = FiniteFixture.tick(state.fixture, Clock.now())
    state = %{state | fixture: fixture}

    if fixture.elapsed_ms >= state.match.contract["duration_ms"] do
      outcome = FiniteFixture.outcome(fixture)

      case Games.save_outcome(state.match.id, state.match.runtime_instance_id, outcome) do
        {:ok, _} -> %{state | terminal: outcome}
        _ -> raise "Unable to freeze finite game outcome"
      end
    else
      state
    end
  end

  defp snapshot(%{terminal: terminal}) when not is_nil(terminal),
    do: %{"status" => "pending_settlement", "outcome" => terminal}

  defp snapshot(state),
    do:
      FiniteFixture.snapshot(state.fixture)
      |> Map.merge(%{
        "status" => "running",
        "sequences" => Map.new(state.seq, fn {id, seq} -> {Integer.to_string(id), seq} end)
      })

  defp broadcast(state) do
    payload = snapshot(state)

    Enum.each(state.subscribers, fn {pid, _} ->
      # Keep a slow transport's snapshot backlog bounded; its next snapshot is
      # sufficient. Gameplay progression never waits for browser delivery.
      case Process.info(pid, :message_queue_len) do
        {:message_queue_len, size} when size < 4 -> send(pid, {:game_state, payload})
        _ -> :ok
      end
    end)

    metric(
      :snapshot,
      %{bytes: byte_size(Jason.encode!(payload)), recipients: map_size(state.subscribers)},
      state
    )
  end

  defp metric(event, measurements, state),
    do:
      :telemetry.execute([:juegamuchachon, :game, event], measurements, %{
        match_id: state.match.id,
        adapter: "finite-fixture-v1"
      })

  defp schedule(contract) do
    if Application.get_env(:juegamuchachon, :game_runtime_auto_tick, true),
      do: Process.send_after(self(), :tick, contract["tick_ms"])
  end
end
