defmodule Juegamuchachon.Games.Bolas do
  @moduledoc "Authoritative finite private Bolas boards and captured server-owned shots."
  @behaviour Juegamuchachon.Games.Adapter
  alias Juegamuchachon.Games.{BolasProfile, Bolas.PrivateRandom, Bolas.Rules}

  def enabled? do
    Application.get_env(:juegamuchachon, :environment) in [:dev, :test, :staging] and
      Application.get_env(:juegamuchachon, :bolas_enabled, false)
  end

  @impl true
  def init(roster, contract, now) do
    init_with_keys(roster, contract, now, %{
      opening: :crypto.strong_rand_bytes(32),
      future: Map.new(roster, &{&1, :crypto.strong_rand_bytes(32)})
    })
  end

  @doc false
  def init_with_keys(roster, contract, now, %{opening: opening, future: future}) do
    unless length(roster) in 2..contract["max_players"] and
             length(Enum.uniq(roster)) == length(roster) and
             Enum.sort(Map.keys(future)) == Enum.sort(roster) and
             length(Enum.uniq(Map.values(future))) == length(roster) and
             opening not in Map.values(future),
           do: raise(ArgumentError, "Bolas requires an exact independent private key bundle")

    common = Rules.new(PrivateRandom.new(opening))

    %{
      players: Map.new(roster, &{&1, %{common | rng: PrivateRandom.new(Map.fetch!(future, &1))}}),
      contract: contract,
      started_at: now,
      elapsed_ms: 0,
      last_input: %{},
      actions: Map.new(roster, &{&1, 0})
    }
  end

  @impl true
  def validate_input(
        %{"seq" => seq, "action" => %{"kind" => "shoot", "angle" => angle} = action} = attrs
      )
      when map_size(attrs) == 2 and map_size(action) == 2 and is_integer(seq) and
             seq in 1..1_000_000 do
    if Rules.valid_angle?(angle), do: {:ok, {:shoot, angle}}, else: {:error, :invalid_input}
  end

  def validate_input(_), do: {:error, :invalid_input}

  @impl true
  def accept_input(s, user, {:shoot, angle}, now) do
    cond do
      not Map.has_key?(s.players, user) ->
        {:error, :unauthorized}

      now < s.started_at ->
        {:error, :not_started}

      now >= s.started_at + 180_000 ->
        {:error, :finished}

      now - Map.get(s.last_input, user, now - 260) < 260 ->
        {:error, :cadence}

      s.actions[user] >= s.contract["max_actions"] ->
        {:error, :work_limit}

      true ->
        s = tick(s, now)

        with {:ok, p} <- Rules.begin_shot(s.players[user], angle) do
          {:ok,
           %{
             s
             | players: Map.put(s.players, user, p),
               last_input: Map.put(s.last_input, user, now),
               actions: Map.update!(s.actions, user, &(&1 + 1))
           }, %{}}
        end
    end
  end

  def accept_input(_, _, _, _), do: {:error, :invalid_input}
  @impl true
  def input(s, user, action, now) do
    case accept_input(s, user, action, now) do
      {:ok, next, _} -> next
      _ -> s
    end
  end

  @impl true
  def tick(s, now) do
    elapsed = min(180_000, max(s.elapsed_ms, now - s.started_at))

    %{
      s
      | elapsed_ms: elapsed,
        players: Map.new(s.players, fn {id, p} -> {id, Rules.tick(p, elapsed)} end)
    }
  end

  @impl true
  def finished?(s),
    do: s.elapsed_ms == 180_000 and Enum.all?(s.players, fn {_, p} -> p.pending_shot == nil end)

  @impl true
  def snapshot(s), do: %{"elapsed_ms" => s.elapsed_ms, "duration_ms" => 180_000}
  @impl true
  def own_snapshot(s, user) do
    p = Map.fetch!(s.players, user)

    %{
      "balls" => p.balls,
      "queue" => p.queue,
      "score" => p.score,
      "phase" => p.phase,
      "elapsedMs" => p.elapsed_ms,
      "remainingMs" => p.remaining_ms,
      "runStatus" => Atom.to_string(p.status),
      "freezeMs" => p.freeze_ms,
      "rowPhase" => p.row_phase,
      "rowDurationMs" => p.row_duration_ms,
      "rowElapsedMs" => p.row_elapsed_ms,
      "rowUrgent" => p.row_urgent,
      "lostAt" => p.lost_at,
      "angle" => p.angle,
      "pendingShot" =>
        if(p.pending_shot,
          do: Map.take(p.pending_shot, [:id, :angle, :key, :phase, :accepted_at, :due_at]),
          else: nil
        ),
      "lastAction" => presentation(p.last_action)
    }
  end

  defp presentation(nil), do: nil

  defp presentation(a) do
    a
    |> Map.drop([:score_delta, :accepted_at])
    |> Map.new(fn {key, value} -> {Atom.to_string(key), value} end)
    |> Map.put("scoreDelta", a.score_delta)
    |> Map.put("acceptedAt", a.accepted_at)
  end

  @impl true
  def outcome(s),
    do: %{
      "version" => 1,
      "elapsed_ms" => 180_000,
      "rules_version" => s.contract["rules_version"],
      "payout_version" => s.contract["payout_version"],
      "players" => BolasProfile.ranked(Enum.map(s.players, fn {id, p} -> {id, p.score} end))
    }
end
