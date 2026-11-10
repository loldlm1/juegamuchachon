defmodule Juegamuchachon.Games.RebuluProfile do
  @moduledoc "Independent immutable Rebulú 0.1.0 rules and saved adaptive payout reader."
  alias Juegamuchachon.Games.AdaptivePayout
  @rules "rebulu-source-batches-fifo-v1"
  @payout "rebulu-adaptive-v1"

  def quote(attrs \\ %{})

  def quote(attrs) when is_map(attrs) and not is_struct(attrs) do
    entry = Map.get(attrs, :entry_minor, 10_000)
    fee = Map.get(attrs, :fee_basis_points, 1500)
    max_players = Map.get(attrs, :max_players, 6)

    with true <-
           Enum.all?(
             Map.keys(attrs),
             &(&1 in [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
           ),
         true <- Map.get(attrs, :duration_seconds, 180) == 180,
         true <-
           is_integer(entry) and entry > 0 and rem(entry, 100) == 0 and
             entry * 6 <= Juegamuchachon.Money.max_minor(),
         true <- is_integer(fee) and fee in 0..10_000,
         true <- is_integer(max_players) and max_players in 2..6,
         precision when not is_nil(precision) <- AdaptivePayout.precision(entry, fee, 2..6) do
      {:ok,
       %{
         game_key: "rebulu",
         game_release: "0.1.0",
         min_players: 2,
         max_players: max_players,
         entry_minor: entry,
         fee_basis_points: fee,
         fee_version: "rebulu-adaptive-fee-v1",
         rules_version: @rules,
         start_after_seconds: 60,
         duration_seconds: 180
       }}
    else
      _ -> {:error, :infeasible_profile}
    end
  end

  def quote(_), do: {:error, :infeasible_profile}

  def freeze(room) do
    attrs = Map.take(room, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])

    with {:ok, q} <- __MODULE__.quote(attrs),
         true <- Enum.all?(q, fn {k, v} -> Map.get(room, k) === v end) do
      {:ok,
       %{
         "game_key" => "rebulu",
         "game_release" => "0.1.0",
         "adapter" => "rebulu-authoritative-v1",
         "rules_version" => @rules,
         "payout_version" => @payout,
         "payout_policy" => "adaptive-v1",
         "fee_version" => q.fee_version,
         "fee_basis_points" => q.fee_basis_points,
         "entry_minor" => q.entry_minor,
         "min_players" => 2,
         "max_players" => q.max_players,
         "start_after_seconds" => 60,
         "precision_minor" => AdaptivePayout.precision(q.entry_minor, q.fee_basis_points, 2..6),
         "tie_order" => "saved-user-id-ascending-v1",
         "duration_ms" => 180_000,
         "tick_ms" => 50,
         "snapshot_ms" => 250,
         "rows" => 9,
         "columns" => 7,
         "minute_types" => [4, 5, 6],
         "special_ids" => [7, 8, 9, 10],
         "pop_points" => 1,
         "special_pop_points" => 3,
         "bonus" => "group-length-plus-group-count-times-combo-v1",
         "effect_order" => "cross-first-encounter-B-R-C-K-reverse-groups-sibling-batch-FIFO-v1",
         "refill" => "full-temporary-grid-exclusion-rerolls-v1",
         "phase_capture" => "accepted-action-v1",
         "generation" => "hmac-sha256-private-future-v1",
         "generation_retries" => 4,
         "cascade_rounds" => 64,
         "reshuffle_attempts" => 32,
         "deadboard" => "preserve-specials-fallback-v1",
         "input_cadence_ms" => 250,
         "max_pending_commands" => 64,
         "max_reply_frames" => 194,
         "max_reply_bytes" => 2_000_000,
         "max_board_cells" => 63,
         "max_actions" => 720,
         "max_score_per_action" => 8_000_000
       }}
    else
      _ -> {:error, :unsupported_contract}
    end
  end

  def valid?(c, room), do: freeze(room) === {:ok, c}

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
      start_after_seconds: c["start_after_seconds"],
      duration_seconds: if(c["duration_ms"] == 180_000, do: 180, else: nil)
    }

    valid?(c, room)
  end

  def valid_contract?(_), do: false
  def receipt_version(_), do: 2
  defdelegate schedule(c, n), to: AdaptivePayout
  defdelegate distribution(c, outcome, ps, pool, fee, entry), to: AdaptivePayout

  def ranked(scores) do
    scores = Enum.sort_by(scores, fn {id, score} -> {-score, id} end)

    Enum.map(scores, fn {id, score} ->
      %{
        "user_id" => id,
        "score" => score,
        "rank" => 1 + Enum.count(scores, fn {_, other} -> other > score end)
      }
    end)
  end

  def validate_outcome(outcome, c, roster)
      when is_map(outcome) and not is_struct(outcome) and is_list(roster) do
    rows = outcome["players"]
    n = length(roster)

    valid =
      Enum.sort(Map.keys(outcome)) == ~w(elapsed_ms payout_version players rules_version version) and
        outcome["version"] === 1 and outcome["rules_version"] == @rules and
        outcome["payout_version"] == @payout and
        outcome["elapsed_ms"] === 180_000 and n in 2..c["max_players"] and
        length(Enum.uniq(roster)) == n and
        is_list(rows) and length(rows) == n and
        Enum.all?(rows, fn row ->
          is_map(row) and not is_struct(row) and
            Enum.sort(Map.keys(row)) == ~w(rank score user_id) and
            row["user_id"] in roster and is_integer(row["user_id"]) and is_integer(row["rank"]) and
            row["rank"] in 1..n and is_integer(row["score"]) and row["score"] >= 0 and
            row["score"] <= c["max_actions"] * c["max_score_per_action"]
        end) and Enum.sort(Enum.map(rows, & &1["user_id"])) == Enum.sort(roster) and
        rows === ranked(Enum.map(rows, &{&1["user_id"], &1["score"]}))

    if valid, do: :ok, else: {:error, :invalid_outcome}
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}
end
