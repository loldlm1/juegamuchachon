defmodule Juegamuchachon.Games.SnakeAdaptiveProfile do
  @moduledoc "Versioned adaptive offers. Integer arithmetic; the platform alone moves money."
  alias Juegamuchachon.Games.{AdaptivePayout, SnakePreview, SnakeProfile}
  @rules "snake-adaptive-boost-rules-v1"
  @payout "snake-adaptive-v1"
  @fee "snake-adaptive-fee-v1"

  # Narrow immutable offer construction seam, not a second mutable settings store.
  def quote(attrs \\ %{})

  def quote(attrs) do
    case validated_quote(attrs) do
      {:ok, q, _precision} -> {:ok, q}
      error -> error
    end
  end

  defp validated_quote(attrs) when is_map(attrs) and not is_struct(attrs) do
    entry = Map.get(attrs, :entry_minor, 10_000)
    fee = Map.get(attrs, :fee_basis_points, 1500)
    max_players = Map.get(attrs, :max_players, 12)

    with true <-
           Enum.all?(Map.keys(attrs), &(&1 in [:entry_minor, :fee_basis_points, :max_players])),
         true <-
           is_integer(entry) and entry > 0 and rem(entry, 100) == 0 and
             entry * 12 <= 9_000_000_000_000,
         true <- is_integer(fee) and fee in 0..10_000,
         true <- is_integer(max_players) and max_players in 2..12,
         precision when not is_nil(precision) <- precision(entry, fee) do
      {:ok,
       %{
         game_key: "snake-primitive",
         game_release: "0.1.0",
         min_players: 2,
         max_players: max_players,
         entry_minor: entry,
         fee_basis_points: fee,
         fee_version: @fee,
         rules_version: @rules,
         start_after_seconds: 180
       }, precision}
    else
      _ -> {:error, :infeasible_profile}
    end
  end

  defp validated_quote(_), do: {:error, :infeasible_profile}

  def freeze(room) do
    attrs = Map.take(room, [:entry_minor, :fee_basis_points, :max_players])

    with {:ok, q, precision} <- validated_quote(attrs),
         true <- Enum.all?(q, fn {key, value} -> Map.get(room, key) == value end) do
      {:ok, legacy} = SnakeProfile.freeze(SnakePreview.quote())

      {:ok,
       Map.merge(legacy, %{
         "game_release" => "0.1.0",
         "adapter" => "snake-adaptive-boost-v1",
         "rules_version" => @rules,
         "payout_version" => @payout,
         "fee_version" => @fee,
         "entry_minor" => q.entry_minor,
         "fee_basis_points" => q.fee_basis_points,
         "min_players" => 2,
         "max_players" => q.max_players,
         "precision_minor" => precision,
         "tie_order" => "saved-user-id-ascending-v1",
         "arena_scale" => "area-per-starting-player-v1",
         "camera" => "own-follow-880",
         "boost_speed_per_second" => 150,
         "boost_cost_mass" => 1,
         "boost_quantum_ms" => 250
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
  def receipt_version(_), do: 2

  defp precision(entry, fee), do: AdaptivePayout.precision(entry, fee, 2..12)

  def schedule(c, n) when n in 2..12, do: AdaptivePayout.schedule(c, n)

  def validate_outcome(outcome, c, roster) when is_map(outcome) and not is_struct(outcome) do
    rows = outcome["players"]
    n = length(roster)

    cap =
      n * (c["natural_per_player"] + div(c["duration_ms"] * c["natural_per_player_second"], 1000))

    valid =
      Enum.sort(Map.keys(outcome)) == ~w(elapsed_ms payout_version players rules_version version) and
        outcome["version"] == 1 and outcome["rules_version"] == @rules and
        outcome["payout_version"] == @payout and
        outcome["elapsed_ms"] == c["duration_ms"] and n in 2..c["max_players"] and
        is_list(rows) and length(rows) == n and length(Enum.uniq(roster)) == n and
        Enum.all?(rows, fn row ->
          is_map(row) and Enum.sort(Map.keys(row)) == ~w(rank score user_id) and
            row["user_id"] in roster and is_integer(row["score"]) and row["score"] in 0..cap
        end) and
        Enum.sort(Enum.map(rows, & &1["user_id"])) == Enum.sort(roster) and
        Enum.sum(Enum.map(rows, & &1["score"])) <= cap and
        rows == SnakeProfile.ranked(Enum.map(rows, &{&1["user_id"], &1["score"]}))

    if valid, do: :ok, else: {:error, :invalid_outcome}
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}

  defdelegate distribution(c, outcome, ps, pool, fee, entry), to: AdaptivePayout
end
