defmodule Juegamuchachon.Games.Bolas.Rules do
  @moduledoc "Finite authoritative Bubbo Bubbo adaptation. Source pin and logical oracle: THIRD_PARTY.md."
  alias Juegamuchachon.Games.Bolas.PrivateRandom
  @regular ~w(yellow green red blue)
  @special ~w(bomb super timer)
  @diameter 428 / 13
  @radius @diameter / 2

  def phase_at(ms), do: if(ms < 60_000, do: 1, else: if(ms < 120_000, do: 2, else: 3))
  def ordinary_ms(1), do: 3000
  def ordinary_ms(2), do: 2500
  def ordinary_ms(3), do: 2000
  def valid_angle?(a), do: is_number(a) and a >= -:math.pi() + 0.15 and a <= -0.15
  def logical_lines(s), do: Enum.reduce(s.balls, 0, &max(&1.j + 1, &2))

  def position(s, i, j) do
    offset = if s.pressure_started, do: s.row_elapsed_ms / s.row_duration_ms - 1, else: 0
    %{x: -214 + (i + 1) * @diameter / 2, y: -925 + (j + offset) * @diameter}
  end

  def new(rng, draw \\ &PrivateRandom.draw/1) do
    s = %{
      balls: [],
      queue: [],
      score: 0,
      elapsed_ms: 0,
      remaining_ms: 180_000,
      status: :playing,
      freeze_ms: 0,
      drop_group: 0,
      group_counts: %{},
      pressure_started: false,
      row_elapsed_ms: 0,
      rng: rng,
      next_id: 1,
      top_parity: 0,
      spawn_count: 0,
      heterogeneity: 0.5,
      angle: -:math.pi() / 2,
      type_counts: %{},
      phase: 1,
      row_phase: 1,
      row_duration_ms: 3000,
      row_urgent: false,
      pending_shot: nil,
      next_shot_id: 1,
      lost_at: nil,
      last_action: nil
    }

    s = Enum.reduce(1..10, s, fn _, s -> add_row(s, draw) end)
    {a, s} = next_key(s, nil, draw)
    {b, s} = next_key(s, a, draw)
    {c, s} = next_key(s, a, draw)
    %{s | queue: [a, b, c]}
  end

  defp select(s, weights, total, draw) do
    {value, rng} = draw.(s.rng)

    {key, _} =
      Enum.reduce_while(@regular, {List.last(@regular), value * total}, fn key, {_, left} ->
        left = left - Map.get(weights, key, 0)
        if left <= 0, do: {:halt, {key, left}}, else: {:cont, {key, left}}
      end)

    {key, %{s | rng: rng}}
  end

  defp grid_type(s, i, j, draw) do
    s = %{s | spawn_count: s.spawn_count + 1}

    {special, s} =
      if rem(s.spawn_count, 3) == 0 do
        {trial, rng} = draw.(s.rng)
        {trial < 0.01, %{s | rng: rng}}
      else
        {false, s}
      end

    if special do
      {choice, rng} = draw.(s.rng)
      {Enum.at(@special, min(2, floor(choice * 3))), %{s | rng: rng}}
    else
      weights = Map.new(@regular, &{&1, s.heterogeneity})

      {weights, total} =
        Enum.reduce(neighbours(s.balls, i, j), {weights, 4 * s.heterogeneity}, fn b, {w, t} ->
          {Map.update(w, b.key, s.heterogeneity + 1, &(&1 + 1)), t + 1}
        end)

      select(s, weights, total, draw)
    end
  end

  defp next_key(s, current, draw) do
    weights = if current, do: Map.put(s.type_counts, current, 0), else: s.type_counts
    select(s, weights, Enum.sum(Map.values(weights)), draw)
  end

  defp add_ball(s, i, j, key) do
    b = Map.merge(%{id: s.next_id, i: i, j: j, key: key}, position(s, i, j))
    {%{s | balls: s.balls ++ [b], next_id: s.next_id + 1}, b}
  end

  defp refresh(s), do: %{s | balls: Enum.map(s.balls, &Map.merge(&1, position(s, &1.i, &1.j)))}

  defp add_row(s, draw) do
    parity = if s.balls == [], do: 0, else: 1 - s.top_parity
    s = %{s | balls: Enum.map(s.balls, &%{&1 | j: &1.j + 1}), top_parity: parity}

    Enum.reduce(parity..24//2, s, fn i, s ->
      {key, s} = grid_type(s, i, 0, draw)
      s = %{s | type_counts: Map.update(s.type_counts, key, 1, &(&1 + 1))}
      {s, _} = add_ball(s, i, 0, key)
      s
    end)
    |> refresh()
  end

  def schedule_row(s, draw \\ &PrivateRandom.draw/1) do
    phase = phase_at(s.elapsed_ms)
    urgent = logical_lines(s) < 8

    %{
      s
      | row_phase: phase,
        row_urgent: urgent,
        row_duration_ms: if(urgent, do: 150, else: ordinary_ms(phase)),
        row_elapsed_ms: 0
    }
    |> add_row(draw)
  end

  defp neighbours(balls, i, j, distance \\ 1) do
    Enum.filter(balls, fn b ->
      dy = abs(b.j - j)
      dx = abs(b.i - i)
      dy <= distance and dx <= distance * 2 - dy and (dx != 0 or dy != 0)
    end)
    |> Enum.sort_by(&{&1.j, &1.i})
  end

  defp cluster(s, initial, matching), do: visit(s, initial, [initial], MapSet.new(), [], matching)
  defp visit(_, _, [], _, result, _), do: result

  defp visit(s, initial, [b | pending], visited, result, matching) do
    cond do
      MapSet.member?(visited, b.id) ->
        visit(s, initial, pending, visited, result, matching)

      true ->
        visited = MapSet.put(visited, b.id)
        special = b.key in @special

        if not matching or b.key == initial.key or special do
          next =
            if matching and special,
              do: [],
              else:
                neighbours(s.balls, b.i, b.j)
                |> Enum.filter(fn x ->
                  not matching or x.key not in @special or b.id == initial.id
                end)

          # JS pushes neighbours then pops the last: preserve source encounter order.
          visit(s, initial, Enum.reverse(next) ++ pending, visited, result ++ [b], matching)
        else
          visit(s, initial, pending, visited, result, matching)
        end
    end
  end

  defp valid_slot?(s, i, j) do
    bottom = Enum.reduce(s.balls, 0, &max(&1.j, &2))
    parity = rem(s.top_parity + j, 2)

    is_integer(i) and is_integer(j) and j >= 0 and j <= bottom + 1 and i >= parity and
      i <= 24 - parity and
      rem(i, 2) == parity and not Enum.any?(s.balls, &(&1.i == i and &1.j == j))
  end

  defp danger?(s), do: Enum.any?(s.balls, &(&1.y + @radius > -145))

  defp lose(s),
    do:
      if(s.status == :playing and danger?(s),
        do: %{s | status: :lost, lost_at: s.elapsed_ms},
        else: s
      )

  def attach(s, i, j, key, draw \\ &PrivateRandom.draw/1) do
    if s.status != :playing or s.remaining_ms <= 0 or s.pending_shot,
      do: {:error, :finished},
      else:
        resolve_attachment(
          s,
          i,
          j,
          key,
          %{phase: phase_at(s.elapsed_ms), accepted_at: s.elapsed_ms},
          true,
          draw
        )
  end

  defp resolve_attachment(s, i, j, key, captured, consume, draw) do
    if not valid_slot?(s, i, j) do
      {:error, :no_slot}
    else
      {s, attached} = add_ball(s, i, j, key)

      action =
        Map.merge(
          %{
            key: key,
            path: [],
            attached: attached,
            matched: [],
            detached: [],
            destroyed: [],
            powers: [],
            score_delta: 0,
            group: s.drop_group
          },
          captured
        )

      group = cluster(s, attached, true)
      specials = Enum.filter(group, &(&1.key in @special))
      valid = length(group) > 2
      s = if valid, do: %{s | drop_group: s.drop_group + 1}, else: s
      action = %{action | group: s.drop_group}

      {s, action} =
        Enum.reduce(group, {s, action}, fn b, {s, a} ->
          if (specials != [] and b.id == attached.id) or (not valid and specials == []),
            do: {s, a},
            else: remove(s, a, b, b.key not in @special, false)
        end)

      {s, action} =
        Enum.reduce(specials, {s, action}, fn b, {s, a} ->
          a = %{a | powers: a.powers ++ [b.key]}

          case b.key do
            "timer" ->
              {%{s | freeze_ms: 5000}, a}

            "super" ->
              Enum.reduce(Enum.filter(s.balls, &(&1.j == b.j)), {s, a}, fn x, {s, a} ->
                remove(s, a, x, x.key not in @special, false)
              end)

            "bomb" ->
              Enum.reduce(neighbours(s.balls, b.i, b.j, 2), {s, a}, fn x, {s, a} ->
                remove(s, a, x, true, false)
              end)
          end
        end)

      {s, action, _} =
        Enum.reduce(s.balls, {s, action, MapSet.new()}, fn b, {s, a, visited} ->
          if MapSet.member?(visited, b.id),
            do: {s, a, visited},
            else:
              (
                component = cluster(s, b, false)
                visited = Enum.reduce(component, visited, &MapSet.put(&2, &1.id))

                {s, a} =
                  if Enum.any?(component, &(&1.j == 0)),
                    do: {s, a},
                    else:
                      Enum.reduce(component, {s, a}, fn b, {s, a} ->
                        remove(s, a, b, true, true)
                      end)

                {s, a, visited}
              )
        end)

      s = if consume, do: consume_queue(s, draw), else: s
      s = if s.remaining_ms > 0, do: lose(s), else: s

      s =
        if not s.pressure_started and s.status == :playing and s.remaining_ms > 0,
          do: schedule_row(%{s | pressure_started: true}, draw),
          else: s

      {:ok, %{s | last_action: action}, action}
    end
  end

  defp remove(s, a, b, drop, detached) do
    if Enum.any?(s.balls, &(&1.id == b.id)) do
      s = %{s | balls: Enum.reject(s.balls, &(&1.id == b.id))}

      if drop do
        count = Map.get(s.group_counts, s.drop_group, 0) + 1
        points = 10 * count

        s = %{
          s
          | group_counts: Map.put(s.group_counts, s.drop_group, count),
            score: s.score + points
        }

        key = if detached, do: :detached, else: :matched
        {s, a |> Map.update!(key, &(&1 ++ [b])) |> Map.update!(:score_delta, &(&1 + points))}
      else
        {s, %{a | destroyed: a.destroyed ++ [b]}}
      end
    else
      {s, a}
    end
  end

  defp consume_queue(s, draw) do
    [_, b, c] = s.queue
    {next, s} = next_key(s, b, draw)
    %{s | queue: [b, c, next]}
  end

  def begin_shot(s, angle, draw \\ &PrivateRandom.draw/1) do
    cond do
      s.status != :playing or s.remaining_ms <= 0 ->
        {:error, :finished}

      s.pending_shot != nil ->
        {:error, :outstanding}

      not valid_angle?(angle) ->
        {:error, :invalid_input}

      true ->
        phase = phase_at(s.elapsed_ms)

        shot = %{
          id: s.next_shot_id,
          angle: angle,
          key: hd(s.queue),
          accepted_at: s.elapsed_ms,
          phase: phase,
          ordinary_row_ms: ordinary_ms(phase),
          due_at: min(180_000, s.elapsed_ms + 260)
        }

        {:ok, consume_queue(%{s | pending_shot: shot, next_shot_id: s.next_shot_id + 1}, draw)}
    end
  end

  def continue_shot(s, draw \\ &PrivateRandom.draw/1)
  def continue_shot(%{pending_shot: nil} = s, _), do: {s, nil}

  def continue_shot(s, draw) do
    shot = s.pending_shot
    s = %{s | pending_shot: nil}
    if s.lost_at != nil, do: {s, nil}, else: flight(s, shot, draw)
  end

  defp flight(s, shot, draw) do
    angle = shot.angle
    point = %{x: :math.cos(angle) * 80, y: -70 + :math.sin(angle) * 80}

    {slot, path} =
      flight_steps(s, point, :math.cos(angle) * 12, :math.sin(angle) * 12, [point], 512)

    case slot do
      nil ->
        {s, nil}

      {i, j} ->
        case resolve_attachment(
               s,
               i,
               j,
               shot.key,
               Map.take(shot, [:phase, :accepted_at]),
               false,
               draw
             ) do
          {:ok, next, a} ->
            a = %{a | path: path ++ [Map.take(a.attached, [:x, :y])]}
            {%{next | angle: angle, last_action: a}, a}

          _ ->
            {s, nil}
        end
    end
  end

  defp flight_steps(_, _, _, _, path, 0), do: {nil, path}

  defp flight_steps(s, previous, vx, vy, path, left) do
    x = previous.x + vx
    wall = 214 - @radius
    {x, vx} = if x < -wall or x > wall, do: {max(-wall, min(wall, x)), -vx}, else: {x, vx}
    p = %{x: x, y: previous.y + vy}
    path = path ++ [p]
    hit = Enum.find(s.balls, &(distance(p, &1) < @diameter * 0.9))

    cond do
      hit ->
        {snap(s, hit, previous, MapSet.new(), nil, 96), path}

      p.y <= position(s, s.top_parity, 0).y ->
        slots = for i <- s.top_parity..24//2, valid_slot?(s, i, 0), do: i

        case Enum.sort_by(slots, &abs(position(s, &1, 0).x - p.x)) do
          [] -> {nil, path}
          [i | _] -> {{i, 0}, path}
        end

      true ->
        flight_steps(s, p, vx, vy, path, left - 1)
    end
  end

  defp distance(a, b), do: :math.sqrt(:math.pow(a.x - b.x, 2) + :math.pow(a.y - b.y, 2))
  defp snap(_, _, _, _, _, 0), do: nil

  defp snap(s, current, previous, visited, side, left) do
    signature = {current.i, current.j}

    if MapSet.member?(visited, signature) do
      nil
    else
      coords =
        for {di, dj} <- [{-2, 0}, {2, 0}, {-1, 1}, {1, 1}, {-1, -1}, {1, -1}],
            do:
              Map.merge(
                %{i: current.i + di, j: current.j + dj},
                position(s, current.i + di, current.j + dj)
              )

      coords =
        Enum.filter(coords, fn p -> side == nil or previous.x < p.x == side end)
        |> Enum.sort_by(&distance(previous, &1))

      case Enum.find(Enum.take(coords, 3), &valid_slot?(s, &1.i, &1.j)) do
        nil ->
          case coords do
            [] ->
              nil

            [next | _] ->
              snap(
                s,
                next,
                previous,
                MapSet.put(visited, signature),
                if(side == nil, do: previous.x < position(s, current.i, current.j).x, else: side),
                left - 1
              )
          end

        p ->
          {p.i, p.j}
      end
    end
  end

  def advance(s, delta, draw \\ &PrivateRandom.draw/1) do
    if not is_number(delta) or delta < 0 or s.status == :finished do
      s
    else
      s = advance_steps(lose(s), min(delta, s.remaining_ms), draw)
      remaining = max(0, 180_000 - s.elapsed_ms)

      %{
        s
        | phase: phase_at(s.elapsed_ms),
          remaining_ms: remaining,
          status: if(remaining == 0, do: :finished, else: s.status)
      }
    end
  end

  defp advance_steps(s, 0, _), do: s

  defp advance_steps(s, remaining, draw) do
    pressure = s.status == :playing and s.pressure_started and s.freeze_ms == 0

    step =
      min(
        remaining,
        cond do
          s.freeze_ms > 0 -> s.freeze_ms
          pressure -> s.row_duration_ms - s.row_elapsed_ms
          true -> remaining
        end
      )

    s = %{s | elapsed_ms: s.elapsed_ms + step}

    s =
      cond do
        s.freeze_ms > 0 ->
          %{s | freeze_ms: max(0, s.freeze_ms - step)}

        pressure ->
          s = %{s | row_elapsed_ms: s.row_elapsed_ms + step} |> refresh() |> lose()

          if s.status == :playing and s.row_elapsed_ms >= s.row_duration_ms and
               s.elapsed_ms < 180_000,
             do: schedule_row(%{s | heterogeneity: s.heterogeneity + 0.01}, draw),
             else: s

        true ->
          s
      end

    advance_steps(s, remaining - step, draw)
  end

  @doc "Advance to an absolute common time, splitting at accepted flight completion."
  def tick(s, elapsed, draw \\ &PrivateRandom.draw/1) do
    target = min(180_000, max(s.elapsed_ms, elapsed))

    if s.pending_shot && s.pending_shot.due_at <= target do
      s = advance(s, max(0, s.pending_shot.due_at - s.elapsed_ms), draw)
      {s, _} = continue_shot(s, draw)
      advance(s, max(0, target - s.elapsed_ms), draw)
    else
      advance(s, target - s.elapsed_ms, draw)
    end
  end
end
