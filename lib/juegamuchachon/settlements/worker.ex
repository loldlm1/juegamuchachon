defmodule Juegamuchachon.Settlements.Worker do
  @moduledoc "Bounded durable pending-outcome processing; no browser or admin award trigger."
  use GenServer
  require Logger
  def start_link(opts), do: GenServer.start_link(__MODULE__, opts, name: __MODULE__)

  def enabled?,
    do:
      Juegamuchachon.Settlements.enabled?() and
        Application.get_env(
          :juegamuchachon,
          :settlement_worker_enabled,
          Application.get_env(:juegamuchachon, :environment) != :test
        )

  @impl true
  def init(_) do
    if enabled?(), do: schedule()
    {:ok, nil}
  end

  @impl true
  def handle_info(:poll, state) do
    if enabled?() do
      try do
        Juegamuchachon.Settlements.process_pending()
      rescue
        _ -> Logger.warning("Fixture settlement remains pending; retrying later.")
      end

      schedule()
    end

    {:noreply, state}
  end

  defp schedule, do: Process.send_after(self(), :poll, 1000)
end
