defmodule Juegamuchachon.GameRuntime.Supervisor do
  @moduledoc false
  use Supervisor
  def start_link(opts), do: Supervisor.start_link(__MODULE__, opts, name: __MODULE__)
  @impl true
  def init(_) do
    Supervisor.init(
      [
        {Registry, keys: :unique, name: Juegamuchachon.GameRuntime.Registry},
        {DynamicSupervisor,
         strategy: :one_for_one, name: Juegamuchachon.GameRuntime.Sessions, max_children: 100},
        Juegamuchachon.GameRuntime.Manager
      ],
      strategy: :one_for_all
    )
  end
end
