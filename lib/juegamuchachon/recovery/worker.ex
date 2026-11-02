defmodule Juegamuchachon.Recovery.Worker do
  @moduledoc "Bounded retry of recoverable match work; never a public refund interface."
  use GenServer
  require Logger
  alias Juegamuchachon.Recovery
  def start_link(options), do: GenServer.start_link(__MODULE__, options, name: __MODULE__)

  def wake do
    if pid = Process.whereis(__MODULE__), do: send(pid, :wake)
    :ok
  end

  @impl true
  def init(_), do: {:ok, schedule(%{timer: nil})}
  @impl true
  def handle_info(:poll, state) do
    run()
    {:noreply, schedule(%{state | timer: nil})}
  end

  def handle_info(:wake, state) do
    run()
    {:noreply, schedule(state)}
  end

  defp run do
    if Recovery.enabled?(), do: Recovery.process_pending()
  rescue
    _ -> Logger.warning("Match recovery remains pending; retrying later.")
  end

  defp schedule(%{timer: nil} = state) do
    if Recovery.enabled?(),
      do: %{state | timer: Process.send_after(self(), :poll, 1000)},
      else: state
  end

  defp schedule(state), do: state
end
