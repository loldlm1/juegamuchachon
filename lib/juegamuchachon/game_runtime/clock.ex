defmodule Juegamuchachon.GameRuntime.Clock do
  @moduledoc false
  @callback monotonic_ms() :: integer()
  def now, do: Application.get_env(:juegamuchachon, :game_clock, __MODULE__.System).monotonic_ms()
end

defmodule Juegamuchachon.GameRuntime.Clock.System do
  @behaviour Juegamuchachon.GameRuntime.Clock
  def monotonic_ms, do: System.monotonic_time(:millisecond)
end
