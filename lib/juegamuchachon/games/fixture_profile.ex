defmodule Juegamuchachon.Games.FixtureProfile do
  @moduledoc "Supported private fixture rules, outcomes and payout policies; no wallet authority."
  alias Juegamuchachon.Games.InternalFixture

  @payout_versions ["fixture-equal-v1", "fixture-highest-score-v1"]

  def freeze(room), do: freeze(room, "fixture-highest-score-v1")

  defp freeze(room, payout_version) do
    if room.game_key == "internal-integration" and
         room.rules_version in InternalFixture.supported_rules() and
         room.fee_version == "fixture-fee-v1" and
         room.fee_basis_points in 0..10_000 do
      {:ok,
       %{
         "adapter" => "finite-fixture-v1",
         "rules_version" => room.rules_version,
         "payout_version" => payout_version,
         "fee_version" => room.fee_version,
         "fee_basis_points" => room.fee_basis_points,
         "entry_minor" => room.entry_minor,
         "duration_ms" =>
           if(room.rules_version == "fixture-rules-short-v1", do: 10_000, else: 90_000),
         "tick_ms" => 100,
         "snapshot_ms" => 200,
         "inactivity_ms" => 5_000
       }}
    else
      {:error, :unsupported_contract}
    end
  end

  # Validate the saved version, never reinterpret an old match using today's default.
  def valid?(%{"payout_version" => version} = contract, room) when version in @payout_versions,
    do: freeze(room, version) == {:ok, contract}

  def valid?(_, _), do: false

  # A saved profile must be complete before it can interpret a result. No label
  # supplied in an outcome can select a new runtime or financial policy.
  def valid_contract?(contract) when is_map(contract) and not is_struct(contract) do
    room = %{
      game_key: "internal-integration",
      rules_version: contract["rules_version"],
      fee_version: contract["fee_version"],
      fee_basis_points: contract["fee_basis_points"],
      entry_minor: contract["entry_minor"]
    }

    valid?(contract, room)
  end

  def valid_contract?(_), do: false

  def receipt_version(%{"payout_version" => "fixture-equal-v1"}), do: 1
  def receipt_version(%{"payout_version" => "fixture-highest-score-v1"}), do: 2

  def validate_outcome(outcome, contract, roster)
      when is_map(outcome) and not is_struct(outcome) do
    ids = Enum.sort(roster)
    rows = outcome["players"]

    valid =
      Map.keys(outcome) |> Enum.sort() ==
        ~w(elapsed_ms payout_version players rules_version version) and
        outcome["version"] == 1 and outcome["rules_version"] == contract["rules_version"] and
        outcome["payout_version"] == contract["payout_version"] and
        outcome["elapsed_ms"] == contract["duration_ms"] and is_list(rows) and
        length(rows) == length(ids) and
        Enum.all?(rows, fn row ->
          is_map(row) and Enum.sort(Map.keys(row)) == ~w(rank score user_id) and
            row["user_id"] in ids and is_integer(row["score"]) and
            row["score"] in 0..div(contract["duration_ms"], contract["tick_ms"]) and
            is_integer(row["rank"])
        end) and
        Enum.sort(Enum.map(rows, & &1["user_id"])) == ids and
        Enum.map(rows, & &1["rank"]) == Enum.to_list(1..length(ids)) and
        rows == rows |> Enum.sort_by(&{-&1["score"], &1["user_id"]})

    if valid, do: :ok, else: {:error, :invalid_outcome}
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}

  def distribution(%{"payout_version" => "fixture-equal-v1"}, _outcome, ps, pool, _fee, entry) do
    prizes = shares(pool, ps)
    awards = Enum.map(ps, &{&1, prizes[&1.user_id]})
    {awards, Map.new(awards, fn {p, prize} -> {p.user_id, entry - prize} end)}
  end

  def distribution(
        %{"payout_version" => "fixture-highest-score-v1"},
        outcome,
        ps,
        pool,
        fee,
        _entry
      ) do
    highest = outcome["players"] |> Enum.map(& &1["score"]) |> Enum.max()

    winners =
      outcome["players"] |> Enum.filter(&(&1["score"] == highest)) |> MapSet.new(& &1["user_id"])

    prizes = shares(pool, Enum.filter(ps, &MapSet.member?(winners, &1.user_id)))
    {Enum.map(ps, &{&1, Map.get(prizes, &1.user_id, 0)}), shares(fee, ps)}
  end

  # Participants are ordered by ascending account ID in entries/1. This same
  # stable order assigns residual hundredths; display rank never breaks a tie.
  defp shares(amount, ps) do
    quotient = div(amount, length(ps))
    remainder = rem(amount, length(ps))

    ps
    |> Enum.with_index()
    |> Map.new(fn {p, i} -> {p.user_id, quotient + if(i < remainder, do: 1, else: 0)} end)
  end
end
