defmodule Juegamuchachon.Games.Rebulu.Standings do
  @moduledoc "Pure standings shared by the two actual private puzzle games; saved profiles retain their own validation."
  alias Juegamuchachon.Games.{Contracts, Integration, RebuluProfile, BolasProfile}

  # IDs remain private in the prepared projection. Every wire recipient receives
  # only the explicit public row allowlist below; no terminal outcome is invented.
  def prepare(contract, names, scores) when is_map(names) and is_map(scores) do
    with {:ok, profile} <- Integration.contract_profile(contract),
         true <- profile in [RebuluProfile, BolasProfile],
         true <- profile.valid_contract?(contract),
         n when n in 2..6 <- map_size(names),
         true <- n <= contract["max_players"],
         true <- map_size(scores) == n,
         true <- Enum.sort(Map.keys(names)) == Enum.sort(Map.keys(scores)),
         true <-
           Enum.all?(names, fn {id, name} ->
             is_integer(id) and id > 0 and is_binary(name) and
               Regex.match?(~r/^[A-Za-z0-9_]{3,20}$/, name)
           end),
         true <-
           Enum.all?(scores, fn {_, score} ->
             is_integer(score) and score >= 0 and
               score <= contract["max_actions"] * contract["max_score_per_action"]
           end) do
      ranked = profile.ranked(Map.to_list(scores))
      participants = names |> Map.keys() |> Enum.sort() |> Enum.map(&%{user_id: &1})
      entry = contract["entry_minor"]
      gross = n * entry
      fee = div(gross * contract["fee_basis_points"], 10_000)

      {:ok, {awards, _}} =
        Contracts.distribution(
          contract,
          %{"players" => ranked},
          participants,
          gross - fee,
          fee,
          entry
        )

      prizes = Map.new(awards, fn {participant, prize} -> {participant.user_id, prize} end)

      rows =
        Enum.map(ranked, fn row ->
          id = row["user_id"]
          prize = Map.fetch!(prizes, id)

          {id,
           %{
             "username" => Map.fetch!(names, id),
             "score" => row["score"],
             "rank" => row["rank"],
             "prize_minor" => prize,
             "net_minor" => prize - entry
           }}
        end)

      {:ok, %{entry_minor: entry, rows: rows}}
    else
      _ -> {:error, :invalid_standings}
    end
  end

  def prepare(_, _, _), do: {:error, :invalid_standings}

  def saved(contract, names, outcome) when is_map(names) do
    with {:ok, profile} <- Integration.contract_profile(contract),
         true <- profile in [RebuluProfile, BolasProfile],
         true <- profile.valid_contract?(contract),
         :ok <- profile.validate_outcome(outcome, contract, Map.keys(names)) do
      prepare(contract, names, Map.new(outcome["players"], &{&1["user_id"], &1["score"]}))
    else
      _ -> {:error, :invalid_standings}
    end
  end

  def saved(_, _, _), do: {:error, :invalid_standings}

  def personalize(prepared, user) do
    %{
      "entry_minor" => prepared.entry_minor,
      "rows" => Enum.map(prepared.rows, fn {id, row} -> Map.put(row, "own", id == user) end)
    }
  end
end
