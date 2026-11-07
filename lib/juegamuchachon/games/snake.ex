defmodule Juegamuchachon.Games.Snake do
  @moduledoc "Authoritative bounded snake motion and prepaid earned-mass boost under saved rules."
  @behaviour Juegamuchachon.Games.Adapter
  alias Juegamuchachon.Games.{SnakeProfile, SnakeComeback, SnakeSteering}
  @pi :math.pi()
  @food_cell_size 32

  @impl true
  def validate_input(attrs) when is_map(attrs) and not is_struct(attrs) do
    angle = attrs["angle"]

    if Enum.sort(Map.keys(attrs)) == ~w(angle seq) and is_number(angle) and angle >= -@pi and
         angle <= @pi, do: {:ok, angle * 1.0}, else: {:error, :invalid_input}
  end

  def validate_input(_), do: {:error, :invalid_input}

  @impl true
  def init(roster, contract, now) do
    roster = Enum.sort(roster)
    n = length(roster)
    true = n in 2..Map.get(contract, "max_players", 2)

    scale =
      if contract["arena_scale"] == "area-per-starting-player-v1",
        do: :math.sqrt(n / 2),
        else: 1.0

    contract =
      contract
      |> Map.update!("arena_radius", &(&1 * scale))
      |> Map.update!("spawn_radius", &(&1 * scale))

    <<one::unsigned-64, two::unsigned-64, three::unsigned-64>> = :crypto.strong_rand_bytes(24)
    rng = :rand.seed_s(:exsss, {one, two, three})

    state = %{
      contract: contract,
      started: now,
      elapsed_ms: 0,
      tick: 0,
      players: initial_players(roster, contract),
      food: [],
      next_food: 1,
      natural_introduced: 0,
      rng: rng
    }

    {food, rng} = initial_food(roster, contract, rng)
    Enum.reduce(food, %{state | rng: rng}, &add_food(&2, &1))
  end

  # Preserve the exact legacy headings: a tiny trigonometric residue at zero
  # changes which way the shortest-turn rule resolves an exact half-turn.
  defp initial_players([a, b], %{"arena_scale" => nil} = contract) do
    %{
      a => player(-contract["spawn_radius"] * 1.0, 0.0, 0.0, contract),
      b => player(contract["spawn_radius"] * 1.0, 0.0, @pi, contract)
    }
  end

  defp initial_players(roster, contract) do
    if Map.has_key?(contract, "arena_scale") do
      n = length(roster)

      Map.new(Enum.with_index(roster), fn {id, i} ->
        phi = @pi + 2 * @pi * i / n
        angle = :math.atan2(:math.sin(phi + @pi), :math.cos(phi + @pi))

        {id,
         player(
           contract["spawn_radius"] * :math.cos(phi),
           contract["spawn_radius"] * :math.sin(phi),
           angle,
           contract
         )}
      end)
    else
      initial_players(roster, Map.put(contract, "arena_scale", nil))
    end
  end

  defp player(x, y, angle, contract) do
    # Initial body follows the same distance-spaced geometry as later movement.
    step = contract["speed_per_second"] * contract["tick_ms"] / 1000

    body =
      for i <- 0..ceil(contract["starter_length"] / step),
          do: {x - :math.cos(angle) * step * i, y - :math.sin(angle) * step * i}

    player = %{
      x: x,
      y: y,
      angle: angle,
      target: angle,
      score: 0,
      boost: false,
      boosting: false,
      boost_until_ms: 0,
      boost_credit_ms: 0,
      protected_until_ms: 0,
      deaths: 0,
      last_loss: 0,
      last_drop: 0,
      last_collision_ms: 0,
      body: trim(body, contract["starter_length"])
    }

    if contract["feedback_version"] == "encounter-v1",
      do: Map.merge(player, %{last_cause: nil, last_retained: 0}),
      else: player
  end

  defp initial_food(roster, contract, rng) do
    # This local test-only seam controls geometry, never mass, time or outcomes.
    initializer = Application.get_env(:juegamuchachon, :snake_initializer)

    layout =
      if Application.get_env(:juegamuchachon, :environment) == :test and is_atom(initializer) and
           not is_nil(initializer),
         do: initializer.initialize(roster, contract["arena_radius"]),
         else: nil

    count = contract["natural_per_player"] * length(roster)

    case layout do
      %{food: food} when is_list(food) and length(food) == count ->
        if Enum.all?(food, &valid_point?(&1, contract)) and length(Enum.uniq(food)) == count,
          do: {food, test_seed(layout, rng)},
          else: raise("Invalid private snake initialization geometry")

      nil ->
        Enum.map_reduce(1..count, rng, fn _, rng -> random_point(contract, rng) end)

      _ ->
        raise "Invalid private snake initialization geometry"
    end
  end

  defp test_seed(%{seed: {a, b, c}}, _rng) when is_integer(a) and is_integer(b) and is_integer(c),
    do: :rand.seed_s(:exsss, {a, b, c})

  defp test_seed(_, rng), do: rng

  defp valid_point?({x, y}, contract) when is_number(x) and is_number(y),
    do: x * x + y * y <= :math.pow(contract["arena_radius"] - contract["food_radius"], 2)

  defp valid_point?(_, _), do: false

  defp random_point(contract, rng) do
    {u, rng} = :rand.uniform_s(rng)
    {v, rng} = :rand.uniform_s(rng)
    radius = :math.sqrt(u) * (contract["arena_radius"] - contract["food_radius"])
    {{radius * :math.cos(2 * @pi * v), radius * :math.sin(2 * @pi * v)}, rng}
  end

  defp add_food(state, {x, y}) do
    item = %{id: state.next_food, x: x, y: y, kind: :natural, value: 1}

    %{
      state
      | food: [item | state.food],
        next_food: state.next_food + 1,
        natural_introduced: state.natural_introduced + 1
    }
  end

  @impl true
  def input(state, user, %{angle: angle, boost: held}, now) do
    update_in(state.players[user], fn player ->
      %{
        player
        | target: angle,
          boost: held,
          boost_until_ms: now + 300,
          boosting: held and player.boosting
      }
    end)
  end

  def input(state, user, angle, _now), do: put_in(state.players[user].target, angle)

  @impl true
  def tick(state, now) do
    elapsed = min(max(now - state.started, 0), state.contract["duration_ms"])
    target = div(elapsed, state.contract["tick_ms"])

    state =
      if target > state.tick,
        do: Enum.reduce((state.tick + 1)..target, state, &step(&2, &1)),
        else: state

    %{state | elapsed_ms: elapsed}
  end

  defp step(state, tick) do
    c = state.contract
    before = state.players

    moved =
      Map.new(state.players, fn {id, p} ->
        p =
          if c["collision_version"] && SnakeComeback.protected?(p, (tick - 1) * c["tick_ms"]),
            do: %{p | boosting: false},
            else: boost_step(p, c, state.started + tick * c["tick_ms"])

        speed = if p.boosting, do: c["boost_speed_per_second"], else: c["speed_per_second"]
        turn = SnakeSteering.turn_per_step(c, p.score, speed)
        distance = speed * c["tick_ms"] / 1000
        diff = :math.atan2(:math.sin(p.target - p.angle), :math.cos(p.target - p.angle))
        angle = p.angle + min(turn, max(-turn, diff))
        angle = :math.atan2(:math.sin(angle), :math.cos(angle))
        x = p.x + :math.cos(angle) * distance
        y = p.y + :math.sin(angle) * distance
        {id, %{p | x: x, y: y, angle: angle, body: [{x, y} | p.body]}}
      end)

    {state, skipped} =
      if c["collision_version"],
        do: SnakeComeback.resolve(state, moved, tick),
        else: {%{state | players: moved}, MapSet.new()}

    moved = state.players

    pickup = c["head_radius"] + c["food_radius"]

    # Broad phase removes segments wholly outside the food arena. This keeps
    # delayed ticks bounded without changing swept pickup/nearest-head semantics.
    radius = c["arena_radius"] + pickup

    heads =
      for {id, p} <- moved,
          old = before[id],
          not MapSet.member?(skipped, id),
          min(old.x, p.x) <= radius and max(old.x, p.x) >= -radius and
            min(old.y, p.y) <= radius and max(old.y, p.y) >= -radius,
          do:
            {id, old, p, min(old.x, p.x) - pickup, max(old.x, p.x) + pickup,
             min(old.y, p.y) - pickup, max(old.y, p.y) + pickup}

    # Index each eligible swept head box once per cell. A saved boosted step is
    # at most 7.5 units, so its 22-unit-expanded box spans at most four 32-unit
    # cells. Food queries one cell; exact distance/user-id ordering stays below.
    candidates =
      Enum.reduce(heads, %{}, fn {_, _, _, left, right, bottom, top} = head, index ->
        for x <- floor(left / @food_cell_size)..floor(right / @food_cell_size),
            y <- floor(bottom / @food_cell_size)..floor(top / @food_cell_size),
            reduce: index do
          index -> Map.update(index, {x, y}, [head], &[head | &1])
        end
      end)

    {food, scores} =
      if map_size(candidates) == 0 do
        {state.food, %{}}
      else
        Enum.reduce(state.food, {[], %{}}, fn f, {remaining, scores} ->
          contact =
            Enum.reduce(
              Map.get(
                candidates,
                {floor(f.x / @food_cell_size), floor(f.y / @food_cell_size)},
                []
              ),
              nil,
              fn {id, old, p, left, right, bottom, top}, best ->
                if f.x >= left and f.x <= right and f.y >= bottom and f.y <= top do
                  d = segment_distance({f.x, f.y}, {old.x, old.y}, {p.x, p.y})
                  candidate = {d, id}
                  if d <= pickup and (is_nil(best) or candidate < best), do: candidate, else: best
                else
                  best
                end
              end
            )

          case contact do
            nil ->
              {[f | remaining], scores}

            {_, id} ->
              {remaining,
               Map.update(scores, id, Map.get(f, :value, 1), &(&1 + Map.get(f, :value, 1)))}
          end
        end)
      end

    players =
      Map.new(moved, fn {id, p} ->
        score = p.score + Map.get(scores, id, 0)

        {id,
         %{
           p
           | score: score,
             body: trim(p.body, c["starter_length"] + score * c["length_per_point"])
         }}
      end)

    state = %{state | players: players, food: food, tick: tick}
    # Zero initial credit; each authoritative whole second issues at most N
    # replacements. Unused issuance is discarded, so reconnect/input cannot bank bursts.
    previous_second = div((tick - 1) * c["tick_ms"], 1000)
    second = div(tick * c["tick_ms"], 1000)
    n = map_size(state.players)

    count =
      if second > previous_second,
        do:
          min(
            n * c["natural_per_player_second"],
            n * c["natural_per_player"] -
              Enum.count(food, &(Map.get(&1, :kind, :natural) == :natural))
          ),
        else: 0

    if count > 0 do
      Enum.reduce(1..count, state, fn _, state ->
        {point, rng} = random_point(c, state.rng)
        add_food(%{state | rng: rng}, point)
      end)
    else
      state
    end
  end

  # Pay before motion. Credit is retained across releases/reconnects and consumed
  # only by actual accelerated ticks, never reset by an input sampling boundary.
  defp boost_step(p, c, now) do
    if c["boost_quantum_ms"] && p.boost && now <= p.boost_until_ms do
      cond do
        p.boost_credit_ms >= c["tick_ms"] ->
          %{p | boosting: true, boost_credit_ms: p.boost_credit_ms - c["tick_ms"]}

        p.score >= c["boost_cost_mass"] ->
          %{
            p
            | boosting: true,
              score: p.score - c["boost_cost_mass"],
              boost_credit_ms: p.boost_credit_ms + c["boost_quantum_ms"] - c["tick_ms"]
          }

        true ->
          %{p | boosting: false}
      end
    else
      %{p | boosting: false}
    end
  end

  defp trim([head | rest], length), do: [head | trim_tail(head, rest, length)]
  defp trim_tail(_, [], _), do: []

  defp trim_tail({x, y} = head, [{a, b} = next | rest], remaining) do
    distance = :math.sqrt((x - a) * (x - a) + (y - b) * (y - b))

    cond do
      distance == 0 -> trim_tail(head, rest, remaining)
      distance < remaining -> [next | trim_tail(next, rest, remaining - distance)]
      true -> [{x + (a - x) * remaining / distance, y + (b - y) * remaining / distance}]
    end
  end

  defp segment_distance({x, y}, {a, b}, {c, d}) do
    dx = c - a
    dy = d - b

    t =
      if dx * dx + dy * dy == 0,
        do: 0,
        else: min(1.0, max(0.0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)))

    :math.sqrt(:math.pow(x - a - t * dx, 2) + :math.pow(y - b - t * dy, 2))
  end

  @impl true
  def finished?(state), do: state.elapsed_ms >= state.contract["duration_ms"]

  @impl true
  def snapshot(state) do
    snapshot = %{
      "elapsed_ms" => state.elapsed_ms,
      "duration_ms" => state.contract["duration_ms"],
      "arena_radius" => rounded(state.contract["arena_radius"]),
      "natural_introduced" => state.natural_introduced,
      "food" =>
        Enum.map(
          state.food,
          fn f ->
            item = %{
              "id" => f.id,
              "x" => rounded(f.x),
              "y" => rounded(f.y),
              "value" => Map.get(f, :value, 1)
            }

            if state.contract["collision_version"],
              do: Map.put(item, "kind", Atom.to_string(f.kind)),
              else: item
          end
        ),
      "players" =>
        state.players
        |> Enum.sort()
        |> Enum.map(fn {id, p} ->
          player = %{
            "user_id" => id,
            "x" => rounded(p.x),
            "y" => rounded(p.y),
            "angle" => rounded(p.angle),
            "score" => p.score,
            "body" => Enum.map(p.body, fn {x, y} -> %{"x" => rounded(x), "y" => rounded(y)} end)
          }

          player =
            if state.contract["collision_version"],
              do:
                Map.merge(player, %{
                  "protected_ms" => max(p.protected_until_ms - state.elapsed_ms, 0),
                  "deaths" => p.deaths,
                  "last_loss" => p.last_loss,
                  "last_drop" => p.last_drop,
                  "last_collision_ms" => p.last_collision_ms
                }),
              else: player

          if state.contract["boost_quantum_ms"],
            do: Map.put(player, "boosting", p.boosting),
            else: player
        end)
    }

    snapshot =
      if state.contract["boost_quantum_ms"],
        do: Map.put(snapshot, "boost_enabled", true),
        else: snapshot

    if state.contract["arena_scale"],
      do: Map.put(snapshot, "rules_version", state.contract["rules_version"]),
      else: snapshot
  end

  @doc false
  def own_impulso(
        %{contract: %{"rules_version" => rules}} = state,
        user
      )
      when rules in [
             "snake-configured-impulso-rules-v1",
             "snake-configured-coiling-rules-v1",
             "snake-configured-feedback-rules-v1"
           ] do
    p = Map.fetch!(state.players, user)

    reason =
      cond do
        p.protected_until_ms > state.elapsed_ms -> "protected"
        p.boost_credit_ms >= state.contract["tick_ms"] -> "prepaid"
        p.score >= state.contract["boost_cost_mass"] -> "earned_mass"
        true -> "no_resource"
      end

    own = %{
      "impulso" => %{
        "user_id" => user,
        "available" => reason in ["prepaid", "earned_mass"],
        "reason" => reason,
        "credit_ms" => p.boost_credit_ms,
        "boosting" => p.boosting
      }
    }

    if state.contract["feedback_version"] == "encounter-v1",
      do:
        Map.put(own, "encounter", %{
          "user_id" => user,
          "cause" => p.last_cause,
          "retained_mass" => p.last_retained
        }),
      else: own
  end

  def own_impulso(_, _), do: %{}

  defp rounded(number), do: Float.round(number * 1.0, 3)

  @impl true
  def outcome(state) do
    %{
      "version" => 1,
      "rules_version" => state.contract["rules_version"],
      "payout_version" => state.contract["payout_version"],
      "elapsed_ms" => state.contract["duration_ms"],
      "players" => SnakeProfile.ranked(Enum.map(state.players, fn {id, p} -> {id, p.score} end))
    }
  end
end
