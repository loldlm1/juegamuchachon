defmodule Juegamuchachon.Games.SnakeFeedbackProfile do
  @moduledoc "Immutable 0.5.0 encounter feedback candidate; saved earlier releases remain unchanged."
  alias Juegamuchachon.Games.SnakeCoilingProfile, as: Coiling
  @rules "snake-configured-feedback-rules-v1"
  @saved_coiling "snake-configured-coiling-rules-v1"

  def quote(attrs \\ %{}) do
    with {:ok, q} <- Coiling.quote(attrs),
         do: {:ok, %{q | game_release: "0.5.0", rules_version: @rules}}
  end

  def freeze(%{game_release: "0.5.0", rules_version: @rules} = room) do
    with {:ok, q} <-
           __MODULE__.quote(
             Map.take(room, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
           ),
         true <- Enum.all?(q, fn {key, value} -> Map.get(room, key) == value end),
         {:ok, c} <-
           Coiling.freeze(%{room | game_release: "0.4.0", rules_version: @saved_coiling}) do
      {:ok,
       Map.merge(c, %{
         "game_release" => "0.5.0",
         "rules_version" => @rules,
         "adapter" => "snake-configured-feedback-v1",
         "feedback_version" => "encounter-v1"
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
  defdelegate receipt_version(c), to: Coiling
  defdelegate distribution(c, outcome, ps, pool, fee, entry), to: Coiling
  defdelegate schedule(c, n), to: Coiling

  def validate_outcome(outcome, c, roster) when is_map(outcome) and not is_struct(outcome) do
    if outcome["rules_version"] == @rules and c["rules_version"] == @rules do
      Coiling.validate_outcome(
        Map.put(outcome, "rules_version", @saved_coiling),
        Map.put(c, "rules_version", @saved_coiling),
        roster
      )
    else
      {:error, :invalid_outcome}
    end
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}
end
