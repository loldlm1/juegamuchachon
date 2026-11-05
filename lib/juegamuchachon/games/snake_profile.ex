defmodule Juegamuchachon.Games.SnakeProfile do
  @moduledoc "Saved immutable duel conditions and pure awards; the platform alone moves money."
  alias Juegamuchachon.Games.SnakePreview

  def freeze(room) do
    if Enum.all?(SnakePreview.quote(), fn {key, value} -> Map.get(room, key) == value end) do
      {:ok,
       %{
         "game_key" => "snake-primitive",
         "game_release" => "0.1.0",
         "adapter" => "snake-preview-v1",
         "rules_version" => "snake-preview-rules-v1",
         "payout_version" => "snake-duel-v1",
         "fee_version" => "snake-preview-fee-v1",
         "fee_basis_points" => 1500,
         "entry_minor" => 10_000,
         "duration_ms" => 300_000,
         "tick_ms" => 50,
         "snapshot_ms" => 100,
         "arena_radius" => 400,
         "spawn_radius" => 150,
         "camera" => "arena-fit",
         "starter_length" => 48,
         "length_per_point" => 4,
         "speed_per_second" => 90,
         "turn_milliradians_per_second" => 3000,
         "head_radius" => 8,
         "food_radius" => 3,
         "natural_per_player" => 20,
         "natural_per_player_second" => 1
       }}
    else
      {:error, :unsupported_contract}
    end
  end

  def valid?(contract, room), do: freeze(room) == {:ok, contract}

  def valid_contract?(contract) when is_map(contract) and not is_struct(contract) do
    valid?(contract, SnakePreview.quote())
  end

  def valid_contract?(_), do: false
  def receipt_version(_), do: 2

  def validate_outcome(outcome, contract, roster)
      when is_map(outcome) and not is_struct(outcome) do
    rows = outcome["players"]
    ids = Enum.sort(roster)

    valid =
      Enum.sort(Map.keys(outcome)) == ~w(elapsed_ms payout_version players rules_version version) and
        outcome["version"] == 1 and outcome["rules_version"] == contract["rules_version"] and
        outcome["payout_version"] == contract["payout_version"] and
        outcome["elapsed_ms"] == contract["duration_ms"] and length(ids) == 2 and
        is_list(rows) and length(rows) == 2 and
        Enum.all?(rows, fn row ->
          is_map(row) and Enum.sort(Map.keys(row)) == ~w(rank score user_id) and
            row["user_id"] in ids and is_integer(row["score"]) and row["score"] in 0..640
        end) and Enum.sort(Enum.map(rows, & &1["user_id"])) == ids and
        Enum.sum(Enum.map(rows, & &1["score"])) <= 640 and
        rows == ranked(Enum.map(rows, &{&1["user_id"], &1["score"]}))

    if valid, do: :ok, else: {:error, :invalid_outcome}
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}

  def ranked(scores) do
    sorted = Enum.sort_by(scores, fn {id, score} -> {-score, id} end)

    Enum.map(sorted, fn {id, score} ->
      %{
        "user_id" => id,
        "score" => score,
        "rank" => 1 + Enum.count(sorted, fn {_, s} -> s > score end)
      }
    end)
  end

  def distribution(_contract, outcome, participants, 17_000, 3000, 10_000) do
    [first, second] = outcome["players"]

    prizes =
      if first["score"] == second["score"],
        do: %{first["user_id"] => 8500, second["user_id"] => 8500},
        else: %{first["user_id"] => 12_000, second["user_id"] => 5000}

    {Enum.map(participants, &{&1, Map.fetch!(prizes, &1.user_id)}),
     Map.new(participants, &{&1.user_id, 1500})}
  end
end
