defmodule Juegamuchachon.Games.SnakeComeback do
  @moduledoc "Exact retention and bounded boundary return. Body/body crossings remain harmless."

  # Integer rational interpolation avoids both floating rounding and fixed-minute curves.
  def retained(mass, elapsed, duration) do
    numerator =
      cond do
        5 * elapsed <= duration -> 0
        5 * elapsed <= 4 * duration -> 10 * elapsed - 2 * duration
        true -> 5 * elapsed + 2 * duration
      end

    div(mass * numerator, 10 * duration)
  end

  def protected?(p, at), do: p.protected_until_ms > at

  def resolve(state, moved, tick) do
    c = state.contract
    at = tick * c["tick_ms"]
    previous = at - c["tick_ms"]
    radius = c["arena_radius"] - c["head_radius"]

    boundary =
      for {id, p} <- moved,
          not protected?(state.players[id], previous),
          p.x * p.x + p.y * p.y > radius * radius,
          into: MapSet.new(),
          do: id

    contacts =
      if c["contact_version"],
        do: Juegamuchachon.Games.SnakeContact.collisions(state.players, moved, c, previous),
        else: MapSet.new()

    collisions = MapSet.union(boundary, contacts)

    # Resolve every loss from the same authoritative moved state before food.
    {moved, state} =
      Enum.reduce(Enum.sort(collisions), {moved, state}, fn id, {players, state} ->
        p = players[id]
        score = retained(p.score, at, c["duration_ms"])
        loss = p.score - score
        drop = div(loss, 2)

        p = %{
          p
          | score: score,
            deaths: p.deaths + 1,
            last_loss: loss,
            last_drop: drop,
            last_collision_ms: at,
            protected_until_ms: at + c["protection_ms"],
            boost: false,
            boosting: false
        }

        p =
          if c["feedback_version"] == "encounter-v1" do
            cause =
              case {MapSet.member?(boundary, id), MapSet.member?(contacts, id)} do
                {true, true} -> "boundary_and_opponent"
                {true, false} -> "boundary"
                {false, true} -> "opponent"
              end

            %{p | last_cause: cause, last_retained: score}
          else
            p
          end

        state =
          if drop > 0 do
            # Project the swept crossing back inside the collectible arena, never outside the wall.
            distance = :math.sqrt(p.x * p.x + p.y * p.y)

            scale =
              if distance == 0,
                do: 1.0,
                else: min(1.0, (c["arena_radius"] - c["food_radius"] - 0.01) / distance)

            food = %{
              id: state.next_food,
              x: p.x * scale,
              y: p.y * scale,
              kind: :collision,
              value: drop
            }

            %{state | food: [food | state.food], next_food: state.next_food + 1}
          else
            state
          end

        {Map.put(players, id, p), state}
      end)

    {players, skipped} =
      Enum.reduce(Enum.sort(moved), {moved, collisions}, fn {id, p}, {players, skipped} ->
        was_protected = protected?(state.players[id], previous)
        returning = MapSet.member?(collisions, id)

        # Ordinary vulnerable motion needs neither safety nor placement work.
        # Keep the same sorted return order and resolved rivals when it does.
        if was_protected or returning do
          others =
            for {other, q} <- players,
                other != id,
                not MapSet.member?(collisions, other),
                not protected?(q, at),
                do: q

          exiting = was_protected and not protected?(p, at)

          relocate =
            returning or
              (was_protected and
                 (p.x * p.x + p.y * p.y > radius * radius or
                    (exiting and not safe?(p, others, c))))

          # At the endpoint only the resolved loss matters; no return extends the match.
          p = if relocate and at < c["duration_ms"], do: place(p, others, c), else: p
          {Map.put(players, id, p), MapSet.put(skipped, id)}
        else
          {players, skipped}
        end
      end)

    {%{state | players: players}, skipped}
  end

  def safe?(p, others, c) do
    radius = c["arena_radius"] - c["head_radius"]

    Enum.all?(p.body, fn {x, y} -> x * x + y * y <= radius * radius end) and
      Enum.all?(others, fn q ->
        clear?({p.x, p.y}, q.body, 18) and clear?({q.x, q.y}, p.body, 18)
      end)
  end

  # An 18-unit square lattice lies inside the circle. Rival heads remove a
  # 34-unit disc; every remaining edge stays >16 units from them. A DFS walk
  # visits each free edge at most twice, so placement has finite O(grid+body)
  # work (plus candidate sorting) and never compresses retained mass into a repeatedly overlapping dot.
  # Each grid edge is four 4.5-unit segments: corners preserve exact length.
  def place(p, others, c) do
    index = body_index(others)
    straight_place(p, others, c, index) || lattice_place(p, others, c, index)
  end

  # Most returns need only a short ordinary body. Try a fixed set of straight
  # paths first; the finite lattice below remains the guaranteed fallback.
  defp straight_place(p, others, c, index) do
    length = c["starter_length"] + p.score * c["length_per_point"]
    radius = c["arena_radius"] - c["head_radius"]
    candidates = for x <- -2..2, y <- -2..2, do: {x * 54.0, y * 54.0}
    candidates = Enum.sort_by(candidates, fn {x, y} -> {x * x + y * y, y, x} end)

    Enum.find_value(candidates, fn {x, y} ->
      tail = {x - :math.cos(p.angle) * length, y - :math.sin(p.angle) * length}
      {a, b} = tail

      if x * x + y * y <= radius * radius and a * a + b * b <= radius * radius and
           clear_index?({x, y}, index) and
           Enum.all?(others, &(segment_distance({&1.x, &1.y}, {x, y}, tail) > 18)) do
        step = c["return_sample_step"]

        body =
          for i <- 0..ceil(length / step) do
            distance = min(i * step, length)
            {x - :math.cos(p.angle) * distance, y - :math.sin(p.angle) * distance}
          end

        %{p | x: x, y: y, body: body, boosting: false}
      end
    end)
  end

  defp lattice_place(p, others, c, index) do
    spacing = c["return_grid_step"]
    bound = floor((c["arena_radius"] / :math.sqrt(2) - c["head_radius"] - 1) / spacing)
    cells = for y <- -bound..bound, x <- -bound..bound, do: {x, y}

    free =
      cells
      |> Enum.reject(fn {x, y} ->
        Enum.any?(others, fn q ->
          :math.pow(x * spacing - q.x, 2) + :math.pow(y * spacing - q.y, 2) <= 34 * 34
        end)
      end)
      |> MapSet.new()

    length = c["starter_length"] + p.score * c["length_per_point"]

    # Compute components once. A cluster of rival heads can enclose a small
    # pocket; do not repeatedly search that pocket or extend immunity in it.
    viable = free |> components() |> Enum.filter(&(2 * (MapSet.size(&1) - 1) * spacing >= length))

    candidates =
      viable
      |> Enum.flat_map(&MapSet.to_list/1)
      |> Enum.sort_by(fn {x, y} -> {x * x + y * y, y, x} end)

    {x, y} =
      cell =
      Enum.find(candidates, fn {x, y} ->
        clear_index?({x * spacing * 1.0, y * spacing * 1.0}, index)
      end) || raise "Snake return geometry exceeded its saved supply-derived bounds"

    head = {x * spacing * 1.0, y * spacing * 1.0}
    {:ok, path} = walk([cell], MapSet.new([cell]), free, [cell], ceil(length / spacing), bound)
    body = sample(path, spacing, c["return_sample_step"], length)
    [{x, y}, {a, b} | _] = body
    angle = :math.atan2(y - b, x - a)
    {x, y} = head
    %{p | x: x, y: y, angle: angle, body: body, boosting: false}
  end

  defp components(free), do: components(free, [])

  defp components(free, found) do
    case Enum.take(free, 1) do
      [] ->
        found

      [cell] ->
        {component, remaining} = flood([cell], MapSet.delete(free, cell), MapSet.new([cell]))
        components(remaining, [component | found])
    end
  end

  defp flood([], free, component), do: {component, free}

  defp flood([{x, y} | rest], free, component) do
    neighbors =
      Enum.filter([{x + 1, y}, {x, y + 1}, {x - 1, y}, {x, y - 1}], &MapSet.member?(free, &1))

    flood(
      neighbors ++ rest,
      Enum.reduce(neighbors, free, &MapSet.delete(&2, &1)),
      Enum.reduce(neighbors, component, &MapSet.put(&2, &1))
    )
  end

  defp walk(_stack, _seen, _free, path, 0, _bound), do: {:ok, Enum.reverse(path)}
  defp walk([], _, _, _, _, _), do: :short

  defp walk([{x, y} | rest] = stack, seen, free, path, remaining, bound) do
    # Follow alternating rows when possible; obstacles may require finite backtracking.
    direction = if rem(y + bound, 2) == 0, do: 1, else: -1

    next =
      Enum.find(
        [{x + direction, y}, {x, y + 1}, {x - direction, y}, {x, y - 1}],
        &(MapSet.member?(free, &1) and not MapSet.member?(seen, &1))
      )

    cond do
      next ->
        walk([next | stack], MapSet.put(seen, next), free, [next | path], remaining - 1, bound)

      rest != [] ->
        walk(rest, seen, free, [hd(rest) | path], remaining - 1, bound)

      true ->
        :short
    end
  end

  defp sample([head | rest], spacing, step, length) do
    {x, y} = head
    start = {x * spacing * 1.0, y * spacing * 1.0}

    {_remaining, _point, reversed} =
      Enum.reduce_while(rest, {length, start, [start]}, fn {a, b}, {remaining, {x, y}, points} ->
        a = a * spacing * 1.0
        b = b * spacing * 1.0
        distance = min(spacing, remaining)

        {points, last} =
          Enum.reduce(1..ceil(distance / step), {points, {x, y}}, fn i, {points, _} ->
            t = min(i * step, distance) / spacing
            point = {x + (a - x) * t, y + (b - y) * t}
            {[point | points], point}
          end)

        if remaining <= spacing,
          do: {:halt, {0, last, points}},
          else: {:cont, {remaining - spacing, last, points}}
      end)

    Enum.reverse(reversed)
  end

  # Segment lengths in admitted states are <=7.5 (boost). The return lattice
  # segments are <=4.5. Index every intersected 36-unit cell once per segment;
  # nearest-body checks inspect only the surrounding nine cells.
  defp body_index(others) do
    Enum.reduce(others, %{}, fn p, index ->
      Enum.reduce(segments(p.body), index, fn {{x, y}, {a, b}} = segment, index ->
        for i <- floor(min(x, a) / 36)..floor(max(x, a) / 36),
            j <- floor(min(y, b) / 36)..floor(max(y, b) / 36),
            reduce: index do
          acc -> Map.update(acc, {i, j}, [segment], &[segment | &1])
        end
      end)
    end)
  end

  defp clear_index?({x, y} = point, index) do
    Enum.all?(
      for(
        i <- (floor(x / 36) - 1)..(floor(x / 36) + 1),
        j <- (floor(y / 36) - 1)..(floor(y / 36) + 1),
        segment <- Map.get(index, {i, j}, []),
        do: segment
      ),
      fn {a, b} -> segment_distance(point, a, b) > 18 end
    )
  end

  defp clear?(point, body, clearance),
    do: Enum.all?(segments(body), fn {a, b} -> segment_distance(point, a, b) > clearance end)

  defp segments(body), do: Enum.zip(body, tl(body))

  def segment_distance({x, y}, {a, b}, {c, d}) do
    dx = c - a
    dy = d - b

    t =
      if dx * dx + dy * dy == 0,
        do: 0,
        else: min(1.0, max(0.0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)))

    :math.sqrt(:math.pow(x - a - t * dx, 2) + :math.pow(y - b - t * dy, 2))
  end
end
