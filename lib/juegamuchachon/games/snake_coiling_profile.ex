defmodule Juegamuchachon.Games.SnakeCoilingProfile do
  @moduledoc "Immutable 0.4.0 coiling candidate; saved earlier releases remain unchanged."
  alias Juegamuchachon.Games.SnakeImpulsoProfile, as: Impulso
  @rules "snake-configured-coiling-rules-v1"
  @saved_impulso "snake-configured-impulso-rules-v1"

  def quote(attrs \\ %{}) do
    with {:ok, q} <- Impulso.quote(attrs),
         do: {:ok, %{q | game_release: "0.4.0", rules_version: @rules}}
  end

  def freeze(%{game_release: "0.4.0", rules_version: @rules} = room) do
    with {:ok, q} <-
           __MODULE__.quote(
             Map.take(room, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
           ),
         true <- Enum.all?(q, fn {key, value} -> Map.get(room, key) == value end),
         {:ok, c} <-
           Impulso.freeze(%{room | game_release: "0.3.0", rules_version: @saved_impulso}) do
      {:ok,
       Map.merge(c, %{
         "game_release" => "0.4.0",
         "rules_version" => @rules,
         "adapter" => "snake-configured-coiling-v1",
         "movement_version" => "coil-radius-v1",
         "turn_radius_length_divisor" => 64,
         "turn_radius_arena_divisor" => 10
       })}
    else
      _ -> {:error, :unsupported_contract}
    end
  end

  def freeze(_), do: {:error, :unsupported_contract}
  def valid?(contract, room), do: freeze(room) == {:ok, contract}

  def valid_contract?(c) when is_map(c) and not is_struct(c) do
    with ms when is_integer(ms) <- c["duration_ms"], true <- rem(ms, 1000) == 0 do
      room =
        Map.new(
          ~w(game_key game_release min_players max_players entry_minor fee_basis_points fee_version rules_version)a,
          &{&1, c[Atom.to_string(&1)]}
        )

      valid?(c, Map.merge(room, %{duration_seconds: div(ms, 1000), start_after_seconds: 180}))
    else
      _ -> false
    end
  end

  def valid_contract?(_), do: false
  defdelegate receipt_version(c), to: Impulso
  defdelegate distribution(c, outcome, ps, pool, fee, entry), to: Impulso
  defdelegate schedule(c, n), to: Impulso

  def validate_outcome(outcome, c, roster) when is_map(outcome) and not is_struct(outcome) do
    if outcome["rules_version"] == @rules and c["rules_version"] == @rules do
      Impulso.validate_outcome(
        Map.put(outcome, "rules_version", @saved_impulso),
        Map.put(c, "rules_version", @saved_impulso),
        roster
      )
    else
      {:error, :invalid_outcome}
    end
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}
end
