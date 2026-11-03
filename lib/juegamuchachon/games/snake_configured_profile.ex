defmodule Juegamuchachon.Games.SnakeConfiguredProfile do
  @moduledoc "Saved configurable boost conditions; old duel and adaptive contracts stay immutable."
  alias Juegamuchachon.Games.SnakeAdaptiveProfile, as: Adaptive
  @rules "snake-configured-rules-v1"
  @adapter "snake-configured-v1"

  def quote(attrs \\ %{})

  def quote(attrs) when is_map(attrs) and not is_struct(attrs) do
    duration = Map.get(attrs, :duration_seconds, 300)

    with true <-
           Enum.all?(
             Map.keys(attrs),
             &(&1 in [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
           ),
         true <- is_integer(duration) and duration in 30..300,
         {:ok, q} <- Adaptive.quote(Map.delete(attrs, :duration_seconds)) do
      {:ok, Map.merge(q, %{rules_version: @rules, duration_seconds: duration})}
    else
      _ -> {:error, :infeasible_profile}
    end
  end

  def quote(_), do: {:error, :infeasible_profile}

  def freeze(room) do
    with {:ok, q} <-
           __MODULE__.quote(
             Map.take(room, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
           ),
         true <- Enum.all?(q, fn {k, v} -> Map.get(room, k) == v end),
         {:ok, c} <- Adaptive.freeze(%{q | rules_version: "snake-adaptive-boost-rules-v1"}) do
      {:ok,
       Map.merge(c, %{
         "rules_version" => @rules,
         "adapter" => @adapter,
         "duration_ms" => q.duration_seconds * 1000
       })}
    else
      _ -> {:error, :unsupported_contract}
    end
  end

  def valid?(c, room), do: freeze(room) == {:ok, c}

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
  defdelegate receipt_version(c), to: Adaptive
  defdelegate distribution(c, outcome, ps, pool, fee, entry), to: Adaptive
  defdelegate schedule(c, n), to: Adaptive

  def validate_outcome(outcome, c, roster) when is_map(outcome) and not is_struct(outcome) do
    if outcome["rules_version"] == @rules,
      do:
        Adaptive.validate_outcome(
          Map.put(outcome, "rules_version", "snake-adaptive-boost-rules-v1"),
          c,
          roster
        ),
      else: {:error, :invalid_outcome}
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}
end
