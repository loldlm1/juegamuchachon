defmodule Juegamuchachon.Games.FiniteFixture do
  @moduledoc "Finite deterministic private transport fixture; never the published Juego."
  @behaviour Juegamuchachon.Games.Adapter

  @impl true
  def validate_input(attrs) when is_map(attrs) and not is_struct(attrs) do
    if Enum.sort(Map.keys(attrs)) == ~w(action seq) and attrs["action"] in ~w(left right stop),
      do: {:ok, attrs["action"]},
      else: {:error, :invalid_input}
  end

  def validate_input(_), do: {:error, :invalid_input}

  @impl true
  def init(roster, contract, now) do
    %{
      contract: contract,
      started: now,
      tick: 0,
      elapsed_ms: 0,
      players: Map.new(roster, &{&1, %{position: 500, score: 0, direction: 0, last_input: now}})
    }
  end

  @impl true
  def input(state, user, action, now) do
    direction =
      case action do
        "left" -> -1
        "right" -> 1
        "stop" -> 0
      end

    update_in(state.players[user], &%{&1 | direction: direction, last_input: now})
  end

  @impl true
  def tick(state, now) do
    elapsed = min(max(now - state.started, 0), state.contract["duration_ms"])
    target = div(elapsed, state.contract["tick_ms"])
    # At most900 fixed steps, even after a delayed scheduler. Time is server-owned.
    state =
      if target > state.tick do
        Enum.reduce((state.tick + 1)..target, state, fn step, state ->
          at = state.started + step * state.contract["tick_ms"]

          players =
            Map.new(state.players, fn {id, p} ->
              direction =
                if at - p.last_input >= state.contract["inactivity_ms"], do: 0, else: p.direction

              position = min(1000, max(0, p.position + direction))

              {id,
               %{
                 p
                 | direction: direction,
                   position: position,
                   score: p.score + abs(position - p.position)
               }}
            end)

          %{state | tick: step, players: players}
        end)
      else
        state
      end

    %{state | elapsed_ms: elapsed}
  end

  @impl true
  def finished?(state), do: state.elapsed_ms >= state.contract["duration_ms"]

  @impl true
  def snapshot(state) do
    %{
      "elapsed_ms" => state.elapsed_ms,
      "duration_ms" => state.contract["duration_ms"],
      "players" =>
        state.players
        |> Enum.sort()
        |> Enum.map(fn {id, p} ->
          %{"user_id" => id, "position" => p.position, "score" => p.score}
        end)
    }
  end

  @impl true
  def outcome(state) do
    players =
      state.players
      |> Enum.sort_by(fn {id, p} -> {-p.score, id} end)
      |> Enum.with_index(1)
      |> Enum.map(fn {{id, p}, rank} ->
        %{"user_id" => id, "score" => p.score, "rank" => rank}
      end)

    %{
      "version" => 1,
      "rules_version" => state.contract["rules_version"],
      "payout_version" => state.contract["payout_version"],
      "elapsed_ms" => state.contract["duration_ms"],
      "players" => players
    }
  end
end
