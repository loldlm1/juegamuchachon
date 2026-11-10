defmodule Juegamuchachon.Games.BolasProfile do
  @moduledoc "Independent immutable ¡Qué Bolas! 0.1.0 rules and saved adaptive payout reader."
  alias Juegamuchachon.Games.AdaptivePayout
  @rules "bolas-source-logical-drop-groups-finite-pressure-v1"
  @payout "bolas-adaptive-v1"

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
         game_key: "que-bolas",
         game_release: "0.1.0",
         min_players: 2,
         max_players: max_players,
         entry_minor: entry,
         fee_basis_points: fee,
         fee_version: "bolas-adaptive-fee-v1",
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
         "game_key" => "que-bolas",
         "game_release" => "0.1.0",
         "adapter" => "bolas-authoritative-v1",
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
         "colours" => ~w(yellow green red blue),
         "special_keys" => ~w(bomb super timer),
         "width" => 428,
         "diameter_fraction" => [428, 13],
         "opening_rows" => 10,
         "row_stagger" => [13, 12],
         "ordinary_row_ms" => [3000, 2500, 2000],
         "urgent_min_lines" => 8,
         "urgent_row_ms" => 150,
         "freeze_ms" => 5000,
         "flight_ms" => 260,
         "flight_steps" => 512,
         "snap_steps" => 96,
         "score_increment" => 10,
         "danger" => "strict-attached-lower-edge-v1",
         "phase_capture" => "accepted-shot-and-scheduled-row-v1",
         "generation" => "bolas-hmac-sha256-private-future-v1",
         "queue_order" => "accept-before-pressure-v1",
         "input_cadence_ms" => 260,
         "max_pending_commands" => 64,
         "max_reply_frames" => 1,
         "max_reply_bytes" => 2_000_000,
         "max_board_cells" => 400,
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
