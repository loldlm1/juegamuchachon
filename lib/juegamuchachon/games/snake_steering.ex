defmodule Juegamuchachon.Games.SnakeSteering do
  @moduledoc "Saved size-aware radius, bounded by the actual locked-roster arena."

  def radius(c, score) do
    min(
      c["arena_radius"] / c["turn_radius_arena_divisor"],
      c["turn_radius_base"] + score * c["length_per_point"] / c["turn_radius_length_divisor"]
    )
  end

  def turn_per_step(%{"movement_version" => "coil-radius-v1"} = c, score, speed) do
    min(legacy_turn(c), speed * c["tick_ms"] / 1000 / radius(c, score))
  end

  def turn_per_step(%{"movement_version" => "size-aware-radius-v1"} = c, score, speed) do
    min(legacy_turn(c), speed * c["tick_ms"] / 1000 / radius(c, score))
  end

  def turn_per_step(c, _score, _speed), do: legacy_turn(c)
  defp legacy_turn(c), do: c["turn_milliradians_per_second"] * c["tick_ms"] / 1_000_000
end
