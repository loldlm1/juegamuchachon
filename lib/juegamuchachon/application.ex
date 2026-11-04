defmodule Juegamuchachon.Application do
  # See https://elixir.hexdocs.pm/Application.html
  # for more information on OTP Applications
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    children = [
      JuegamuchachonWeb.Telemetry,
      Juegamuchachon.Diagnostics.Journal,
      Juegamuchachon.Benchmarks.Collector,
      Juegamuchachon.Repo,
      Juegamuchachon.RateLimit,
      {DNSCluster, query: Application.get_env(:juegamuchachon, :dns_cluster_query) || :ignore},
      {Phoenix.PubSub, name: Juegamuchachon.PubSub},
      Juegamuchachon.Rooms.Runtime,
      Juegamuchachon.GameRuntime.Supervisor,
      Juegamuchachon.Recovery.Worker,
      Juegamuchachon.Settlements.Worker,
      Juegamuchachon.Payments.Worker,
      # Start a worker by calling: Juegamuchachon.Worker.start_link(arg)
      # {Juegamuchachon.Worker, arg},
      # Start to serve requests, typically the last entry
      JuegamuchachonWeb.Endpoint
    ]

    # See https://elixir.hexdocs.pm/Supervisor.html
    # for other strategies and supported options
    opts = [strategy: :one_for_one, name: Juegamuchachon.Supervisor]
    Supervisor.start_link(children, opts)
  end

  # Tell Phoenix to update the endpoint configuration
  # whenever the application is updated.
  @impl true
  def config_change(changed, _new, removed) do
    JuegamuchachonWeb.Endpoint.config_change(changed, removed)
    :ok
  end
end
