defmodule Juegamuchachon.Payments.Worker do
  @moduledoc "Bounded single-instance polling of durable simulated payment work."
  use GenServer
  require Logger
  def start_link(opts), do: GenServer.start_link(__MODULE__, opts, name: __MODULE__)
  @impl true
  def init(_opts) do
    if Application.get_env(:juegamuchachon, :payment_worker_enabled, true), do: schedule()
    {:ok, nil}
  end

  @impl true
  def handle_info(:poll, state) do
    try do
      Juegamuchachon.Payments.process_pending()
    rescue
      _ -> Logger.warning("Simulated payment work remains pending; retrying later.")
    end

    schedule()
    {:noreply, state}
  end

  defp schedule, do: Process.send_after(self(), :poll, 1_000)
end
