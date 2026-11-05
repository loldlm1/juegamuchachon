defmodule Juegamuchachon.Games.SnakeComebackProfile do
  @moduledoc "Immutable boundary comeback variant; prior duel and boost contracts retain their meaning."
  alias Juegamuchachon.Games.SnakeAdaptiveProfile
  @rules "snake-comeback-rules-v1"

  def quote(attrs \\ %{}) do
    with {:ok, quote} <- SnakeAdaptiveProfile.quote(attrs),
         do: {:ok, %{quote | rules_version: @rules}}
  end

  def freeze(room) do
    with {:ok, c} <-
           SnakeAdaptiveProfile.freeze(
             Map.put(room, :rules_version, "snake-adaptive-boost-rules-v1")
           ),
         true <- room.rules_version == @rules do
      {:ok,
       Map.merge(c, %{
         "adapter" => "snake-comeback-v1",
         "rules_version" => @rules,
         "collision_version" => "boundary-retention-v1",
         "protection_ms" => 2000,
         "return_grid_step" => 18,
         "return_sample_step" => 4.5
       })}
    else
      _ -> {:error, :unsupported_contract}
    end
  end

  def valid?(contract, room), do: freeze(room) == {:ok, contract}

  def valid_contract?(c) when is_map(c) and not is_struct(c) do
    room = %{
      game_key: c["game_key"],
      game_release: c["game_release"],
      min_players: c["min_players"],
      max_players: c["max_players"],
      entry_minor: c["entry_minor"],
      fee_basis_points: c["fee_basis_points"],
      fee_version: c["fee_version"],
      rules_version: c["rules_version"],
      start_after_seconds: 180
    }

    valid?(c, room)
  end

  def valid_contract?(_), do: false
  defdelegate receipt_version(c), to: SnakeAdaptiveProfile
  defdelegate schedule(c, n), to: SnakeAdaptiveProfile
  defdelegate distribution(c, outcome, ps, pool, fee, entry), to: SnakeAdaptiveProfile

  def validate_outcome(outcome, c, roster) when is_map(outcome) and not is_struct(outcome) do
    if outcome["rules_version"] == @rules do
      SnakeAdaptiveProfile.validate_outcome(
        Map.put(outcome, "rules_version", "snake-adaptive-boost-rules-v1"),
        c,
        roster
      )
    else
      {:error, :invalid_outcome}
    end
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}
end
