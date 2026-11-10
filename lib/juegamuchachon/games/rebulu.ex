defmodule Juegamuchachon.Games.Rebulu do
  @moduledoc "Authoritative finite private boards; accepts source actions, never client scores or clocks."
  @behaviour Juegamuchachon.Games.Adapter
  alias Juegamuchachon.Games.{RebuluProfile, Rebulu.PrivateRandom, Rebulu.Rules}

  def enabled? do
    Application.get_env(:juegamuchachon, :environment) in [:dev, :test, :staging] and
      Application.get_env(:juegamuchachon, :rebulu_enabled, false)
  end

  @impl true
  def init(roster, contract, now) do
    keys = %{
      opening: :crypto.strong_rand_bytes(32),
      future: Map.new(roster, &{&1, :crypto.strong_rand_bytes(32)})
    }

    init_with_keys(roster, contract, now, keys)
  end

  @doc false
  def init_with_keys(roster, contract, now, %{opening: initial, future: future}) do
    unless length(roster) in 2..contract["max_players"] and
             length(Enum.uniq(roster)) == length(roster) and
             Enum.sort(Map.keys(future)) == Enum.sort(roster) and
             length(Enum.uniq(Map.values(future))) == length(roster),
           do: raise(ArgumentError, "Rebulú requires an exact independent private key bundle")

    opening = Rules.new(PrivateRandom.new(initial))

    players =
      Map.new(roster, fn id ->
        {id, %{opening | rng: PrivateRandom.new(Map.fetch!(future, id))}}
      end)

    %{
      players: players,
      contract: contract,
      started_at: now,
      elapsed_ms: 0,
      last_input: %{},
      actions: Map.new(roster, &{&1, 0})
    }
  end

  @impl true
  def validate_input(%{"seq" => seq, "action" => action} = attrs)
      when map_size(attrs) == 2 and is_integer(seq) and seq in 1..1_000_000 do
    case action do
      %{"kind" => "swap", "from" => from, "to" => to} when map_size(action) == 3 ->
        with {:ok, a} <- position(from), {:ok, b} <- position(to), do: {:ok, {:swap, a, b}}

      %{"kind" => "tap", "at" => at} when map_size(action) == 2 ->
        with {:ok, a} <- position(at), do: {:ok, {:tap, a}}

      _ ->
        {:error, :invalid_input}
    end
  end

  def validate_input(_), do: {:error, :invalid_input}

  defp position(%{"row" => r, "column" => c} = p)
       when map_size(p) == 2 and is_integer(r) and is_integer(c) and r in 0..8 and c in 0..6,
       do: {:ok, {r, c}}

  defp position(_), do: {:error, :invalid_input}

  @impl true
  def accept_input(s, user, action, now) do
    cond do
      not Map.has_key?(s.players, user) ->
        {:error, :unauthorized}

      now < s.started_at ->
        {:error, :not_started}

      now >= s.started_at + s.contract["duration_ms"] ->
        {:error, :finished}

      now - Map.get(s.last_input, user, now - s.contract["input_cadence_ms"]) <
          s.contract["input_cadence_ms"] ->
        {:error, :cadence}

      s.actions[user] >= s.contract["max_actions"] ->
        {:error, :work_limit}

      true ->
        s = tick(s, now)

        with {:ok, player, frames} <- Rules.act(s.players[user], action) do
          if length(frames) > s.contract["max_reply_frames"] or
               byte_size(Jason.encode!(frames)) > s.contract["max_reply_bytes"],
             do: raise("Rebulú resolved presentation exceeds its finite bound")

          {:ok,
           %{
             s
             | players: Map.put(s.players, user, player),
               last_input: Map.put(s.last_input, user, now),
               actions: Map.update!(s.actions, user, &(&1 + 1))
           }, %{"frames" => frames}}
        end
    end
  end

  @impl true
  def input(s, user, action, now) do
    case accept_input(s, user, action, now) do
      {:ok, next, _} -> next
      _ -> s
    end
  end

  @impl true
  def tick(s, now) do
    elapsed = min(max(now - s.started_at, 0), s.contract["duration_ms"])
    delta = max(elapsed - s.elapsed_ms, 0)

    %{
      s
      | elapsed_ms: max(elapsed, s.elapsed_ms),
        players: Map.new(s.players, fn {id, p} -> {id, Rules.advance(p, delta)} end)
    }
  end

  @impl true
  def finished?(s), do: s.elapsed_ms == s.contract["duration_ms"]
  @impl true
  def snapshot(s), do: %{"elapsed_ms" => s.elapsed_ms, "duration_ms" => s.contract["duration_ms"]}
  @impl true
  def own_snapshot(s, user) do
    p = Map.fetch!(s.players, user)
    %{"board" => p.grid, "score" => p.score, "phase" => p.phase}
  end

  @impl true
  def outcome(s),
    do: %{
      "version" => 1,
      "elapsed_ms" => s.contract["duration_ms"],
      "rules_version" => s.contract["rules_version"],
      "payout_version" => s.contract["payout_version"],
      "players" => RebuluProfile.ranked(Enum.map(s.players, fn {id, p} -> {id, p.score} end))
    }
end
