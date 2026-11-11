defmodule Juegamuchachon.Rooms.Runtime do
  @moduledoc "One supervised bounded connection monitor and clock poller; PostgreSQL owns all transitions."
  use GenServer
  require Logger
  alias Juegamuchachon.Rooms

  def start_link(opts), do: GenServer.start_link(__MODULE__, opts, name: __MODULE__)

  def enabled?,
    do:
      Rooms.enabled?() and
        Application.get_env(
          :juegamuchachon,
          :rooms_runtime_enabled,
          Application.get_env(:juegamuchachon, :environment) != :test
        )

  def track(id, pid) when is_pid(pid) do
    if enabled?(), do: GenServer.call(__MODULE__, {:track, id, pid}), else: :ok
  catch
    :exit, _ -> {:error, :temporarily_unavailable}
  end

  @impl true
  def init(_opts) do
    state = %{connections: %{}, pending: MapSet.new(), timer: nil, ready: false}
    if enabled?(), do: {:ok, state, {:continue, :recover}}, else: {:ok, %{state | ready: true}}
  end

  @impl true
  def handle_continue(:recover, state) do
    case safely(fn -> Rooms.reset_connections() end) do
      :ok -> {:noreply, schedule(%{state | ready: true})}
      _ -> {:noreply, schedule(state)}
    end
  end

  @impl true
  def handle_call({:track, id, pid}, _from, state) do
    cond do
      not state.ready ->
        {:reply, {:error, :temporarily_unavailable}, state}

      Map.has_key?(state.connections, id) ->
        {:reply, :ok, state}

      map_size(state.connections) >= 9600 ->
        {:reply, {:error, :connection_limit}, state}

      true ->
        ref = Process.monitor(pid)
        {:reply, :ok, %{state | connections: Map.put(state.connections, id, {pid, ref})}}
    end
  end

  @impl true
  def handle_info({:DOWN, ref, :process, _pid, _reason}, state) do
    {gone, keep} = Enum.split_with(state.connections, fn {_id, {_, stored}} -> stored == ref end)
    pending = Enum.reduce(gone, state.pending, fn {id, _}, pending -> MapSet.put(pending, id) end)
    {:noreply, cleanup(%{state | connections: Map.new(keep), pending: pending})}
  end

  def handle_info(:poll, state) do
    state = %{state | timer: nil}

    state =
      if enabled?() do
        if state.ready do
          cleanup(state)
        else
          case safely(fn -> Rooms.reset_connections() end) do
            :ok -> %{state | ready: true}
            _ -> state
          end
        end
      else
        state
      end

    if enabled?() and state.ready, do: safely(fn -> Rooms.tick_all() end)
    if enabled?() and state.ready, do: safely(fn -> Rooms.replenish_offers() end)
    state = if enabled?() and state.ready, do: prune_monitors(state), else: state
    {:noreply, if(enabled?(), do: schedule(state), else: state)}
  end

  defp prune_monitors(state) do
    case safely(fn -> Rooms.connection_ids() end) do
      {:ok, ids} ->
        active = MapSet.new(ids)

        kept =
          Enum.reduce(state.connections, %{}, fn {id, {pid, ref}}, kept ->
            if MapSet.member?(active, id) do
              Map.put(kept, id, {pid, ref})
            else
              Process.demonitor(ref, [:flush])
              kept
            end
          end)

        %{state | connections: kept}

      _ ->
        state
    end
  end

  defp cleanup(state) do
    pending =
      Enum.reduce(state.pending, MapSet.new(), fn id, remaining ->
        case safely(fn -> Rooms.disconnect(id) end) do
          {:ok, _} -> remaining
          _ -> MapSet.put(remaining, id)
        end
      end)

    %{state | pending: pending}
  end

  defp schedule(%{timer: nil} = state),
    do: %{state | timer: Process.send_after(self(), :poll, 1000)}

  defp schedule(state), do: state

  defp safely(fun) do
    fun.()
  rescue
    _ ->
      Logger.warning("Room connection work remains pending; retrying later.")
      :retry
  end
end
