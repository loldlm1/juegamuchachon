defmodule Juegamuchachon.Games.SnakeConfiguredProfile do
  @moduledoc "Fixed configured boost/comeback/contact readers and current offers; earlier saved conditions stay immutable."
  alias Juegamuchachon.Games.SnakeAdaptiveProfile, as: Adaptive
  alias Juegamuchachon.Games.{SnakeComebackProfile, SnakeContactProfile}
  @rules "snake-configured-contact-rules-v1"
  @comeback "snake-configured-comeback-rules-v1"
  @legacy "snake-configured-rules-v1"

  def quote(attrs \\ %{}), do: quote_for(attrs, @rules)
  def legacy_quote(attrs \\ %{}), do: quote_for(attrs, @legacy)

  defp quote_for(attrs, rules)
       when rules in [@rules, @comeback, @legacy] and is_map(attrs) and not is_struct(attrs) do
    duration = Map.get(attrs, :duration_seconds, 300)

    with true <-
           Enum.all?(
             Map.keys(attrs),
             &(&1 in [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
           ),
         true <- is_integer(duration) and duration in 30..300,
         {:ok, q} <- Adaptive.quote(Map.delete(attrs, :duration_seconds)) do
      {:ok, Map.merge(q, %{rules_version: rules, duration_seconds: duration})}
    else
      _ -> {:error, :infeasible_profile}
    end
  end

  defp quote_for(_, _), do: {:error, :infeasible_profile}

  def freeze(room) when is_map(room) do
    rules = Map.get(room, :rules_version)

    with {:ok, q} <-
           quote_for(
             Map.take(room, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds]),
             rules
           ),
         true <- Enum.all?(q, fn {k, v} -> Map.get(room, k) == v end),
         {:ok, c} <- base_freeze(q, rules) do
      {:ok,
       Map.merge(c, %{
         "rules_version" => rules,
         "adapter" => adapter_for(rules),
         "duration_ms" => q.duration_seconds * 1000
       })}
    else
      _ -> {:error, :unsupported_contract}
    end
  end

  def freeze(_), do: {:error, :unsupported_contract}

  defp base_freeze(q, @legacy),
    do: Adaptive.freeze(%{q | rules_version: "snake-adaptive-boost-rules-v1"})

  defp base_freeze(q, @comeback),
    do: SnakeComebackProfile.freeze(%{q | rules_version: "snake-comeback-rules-v1"})

  defp base_freeze(q, @rules),
    do: SnakeContactProfile.freeze(%{q | rules_version: "snake-contact-rules-v1"})

  defp adapter_for(@legacy), do: "snake-configured-v1"
  defp adapter_for(@comeback), do: "snake-configured-comeback-v1"
  defp adapter_for(@rules), do: "snake-configured-contact-v1"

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
    if outcome["rules_version"] == c["rules_version"] and
         c["rules_version"] in [@rules, @comeback, @legacy],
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
