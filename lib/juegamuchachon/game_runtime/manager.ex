defmodule Juegamuchachon.GameRuntime.Manager do
  @moduledoc false
  use GenServer
  alias Juegamuchachon.{GameRuntime, Games}
  def start_link(opts), do: GenServer.start_link(__MODULE__, opts, name: __MODULE__)
  @impl true
  def init(_) do
    # A new runtime boot must never replay an unfinished previous process.
    boot = if GameRuntime.enabled?(), do: Ecto.UUID.generate()
    :persistent_term.put({GameRuntime, :boot}, boot)

    if Juegamuchachon.Recovery.enabled?() do
      try do
        Juegamuchachon.Recovery.process_pending()
      rescue
        _ -> :telemetry.execute([:juegamuchachon, :game, :recovery_pending], %{count: 1}, %{})
      end
    end

    {:ok, %{boot: boot, sessions: %{}}}
  end

  @impl true
  def handle_call({:launch, id}, _from, state) do
    if GameRuntime.enabled?() and not is_nil(state.boot) and is_nil(GameRuntime.pid(id)) do
      case Games.claim(id, state.boot) do
        {:ok, match} ->
          case DynamicSupervisor.start_child(GameRuntime.Sessions, {GameRuntime.Session, match}) do
            {:ok, pid} ->
              ref = Process.monitor(pid)

              {:reply, :ok,
               %{state | sessions: Map.put(state.sessions, ref, {id, match.runtime_instance_id})}}

            _ ->
              interrupt(id, match.runtime_instance_id)
              {:reply, {:error, :unavailable}, state}
          end

        _ ->
          {:reply, {:error, :not_launchable}, state}
      end
    else
      {:reply, :ok, state}
    end
  end

  @impl true
  def handle_info({:DOWN, ref, :process, _, _}, state) do
    case Map.pop(state.sessions, ref) do
      {nil, _} ->
        {:noreply, state}

      {{id, instance}, sessions} ->
        # Outcome already saved remains pending; never award or refund here.
        interrupt(id, instance)
        :telemetry.execute([:juegamuchachon, :game, :stopped], %{count: 1}, %{match_id: id})
        {:noreply, %{state | sessions: sessions}}
    end
  end

  def handle_info({:retry_interrupt, id, instance}, state) do
    interrupt(id, instance)
    {:noreply, state}
  end

  def handle_info({:retry_unclaimed, id}, state) do
    try do
      Games.unclaimed_interrupted(id)
      Juegamuchachon.Recovery.Worker.wake()
    rescue
      _ -> Process.send_after(self(), {:retry_unclaimed, id}, 1000)
    end

    {:noreply, state}
  end

  defp interrupt(id, instance) do
    Games.interrupted(id, instance)
    Juegamuchachon.Recovery.Worker.wake()
  rescue
    _ ->
      # A temporary persistence failure must not crash sibling sessions. The
      # missing live instance remains non-resumable; T10 owns recovery policy.
      :telemetry.execute([:juegamuchachon, :game, :interruption_pending], %{count: 1}, %{
        match_id: id
      })

      Process.send_after(self(), {:retry_interrupt, id, instance}, 1000)

      :pending
  end
end
