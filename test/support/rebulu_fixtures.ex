defmodule Juegamuchachon.RebuluFixtures do
  @moduledoc false
  alias Juegamuchachon.GameRuntime

  defmodule Clock do
    def utc_now,
      do: Agent.get(__MODULE__, fn {wall, ms} -> DateTime.add(wall, div(ms, 1000), :second) end)

    def monotonic_ms, do: Agent.get(__MODULE__, &elem(&1, 1))
    def advance(ms), do: Agent.update(__MODULE__, fn {wall, now} -> {wall, now + ms} end)
  end

  def setup do
    # Do not use GameFixtures.runtime_setup: it enables the old private fixture.
    keys = [
      rebulu_enabled: true,
      bolas_enabled: false,
      snake_preview_enabled: false,
      snake_staging_enabled: false,
      rooms_fixture_enabled: false,
      rooms_runtime_enabled: false,
      game_runtime_enabled: true,
      game_runtime_auto_tick: false,
      game_recovery_enabled: true,
      game_clock: Clock,
      clock: Clock
    ]

    old = Map.new(keys, fn {k, _} -> {k, Application.fetch_env(:juegamuchachon, k)} end)
    Enum.each(keys, fn {k, v} -> Application.put_env(:juegamuchachon, k, v) end)
    {:ok, clock} = Agent.start_link(fn -> {DateTime.utc_now(:second), 0} end, name: Clock)
    Juegamuchachon.GameFixtures.restart()

    ExUnit.Callbacks.on_exit(fn ->
      Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)

      Enum.each(old, fn {k, v} ->
        case v do
          {:ok, v} -> Application.put_env(:juegamuchachon, k, v)
          :error -> Application.delete_env(:juegamuchachon, k)
        end
      end)

      if Process.alive?(clock), do: Agent.stop(clock)
      Supervisor.restart_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
    end)
  end
end
