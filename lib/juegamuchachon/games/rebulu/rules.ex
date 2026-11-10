# Copyright 2025 PixiJS
#
# Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
#
# The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
#
# THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

defmodule Juegamuchachon.Games.Rebulu.Rules do
  @moduledoc "Finite 9×7 source-batches-FIFO-v1 rules; no clock, transport or wallet authority."
  # Adapted from PixiJS Open Games (MIT), pinned source/notice in assets/js/rebulu.
  alias Juegamuchachon.Games.Rebulu.PrivateRandom
  @positions for r <- 0..8, c <- 0..6, do: {r, c}
  @empty List.duplicate(List.duplicate(0, 7), 9)

  def get(grid, {r, c}) when r in 0..8 and c in 0..6, do: grid |> Enum.at(r) |> Enum.at(c)
  def get(_, _), do: nil
  def put(grid, {r, c}, type), do: List.update_at(grid, r, &List.replace_at(&1, c, type))
  def special?(type), do: type in 7..10
  defp swap(grid, a, b), do: grid |> put(a, get(grid, b)) |> put(b, get(grid, a))
  defp valid?({r, c}), do: is_integer(r) and is_integer(c) and r in 0..8 and c in 0..6
  defp valid?(_), do: false

  def new(rng, pick \\ &PrivateRandom.pick/2) do
    {grid, rng} = create([1, 2, 3, 4], rng, pick)
    s = %{grid: grid, rng: rng, score: 0, remaining_ms: 180_000, phase: 1, status: :playing}
    {s, _} = recover(s, false, [1, 2, 3, 4], pick)
    s
  end

  def advance(s, elapsed) when is_integer(elapsed) and elapsed > 0 do
    remaining = max(s.remaining_ms - elapsed, 0)

    phase =
      cond do
        remaining <= 60_000 -> 3
        remaining <= 120_000 -> 2
        true -> 1
      end

    %{
      s
      | remaining_ms: remaining,
        phase: phase,
        status: if(remaining == 0, do: :ended, else: s.status)
    }
  end

  def advance(s, _), do: s

  defp create(types, rng, pick) do
    Enum.reduce(@positions, {@empty, rng}, fn {r, c} = p, {grid, rng} ->
      # At most two forbidden types, hence at most three source selections.
      {t, rng} = placement(grid, p, types, [], rng, pick)
      {put(grid, {r, c}, t), rng}
    end)
  end

  defp placement(grid, {r, c} = p, types, excluded, rng, pick) do
    {type, rng} = pick.(types -- excluded, rng)

    if (c >= 2 and get(grid, {r, c - 1}) == type and get(grid, {r, c - 2}) == type) or
         (r >= 2 and get(grid, {r - 1, c}) == type and get(grid, {r - 2, c}) == type),
       do: placement(grid, p, types, [type | excluded], rng, pick),
       else: {type, rng}
  end

  def matches(grid) do
    lines =
      for(r <- 0..8, do: for(c <- 0..6, do: {r, c})) ++
        for c <- 0..6, do: for(r <- 0..8, do: {r, c})

    Enum.flat_map(lines, fn line ->
      line
      |> Enum.chunk_by(&get(grid, &1))
      |> Enum.filter(&(length(&1) >= 3 and get(grid, hd(&1)) not in [nil, 0]))
    end)
  end

  def legal_swap?(grid, {ar, ac} = a, {br, bc} = b) do
    valid?(a) and valid?(b) and abs(ar - br) + abs(ac - bc) == 1 and
      (special?(get(grid, a)) or special?(get(grid, b)) or
         Enum.any?(matches(swap(grid, a, b)), &(a in &1 or b in &1)))
  end

  def legal_swap?(_, _, _), do: false

  def legal_action?(grid),
    do:
      Enum.any?(@positions, fn {r, c} = p ->
        special?(get(grid, p)) or legal_swap?(grid, p, {r + 1, c}) or
          legal_swap?(grid, p, {r, c + 1})
      end)

  def special_targets(grid, type, {r, c}) do
    case type do
      8 ->
        Enum.filter(@positions, fn {rr, _} -> rr == r end)

      9 ->
        Enum.filter(@positions, fn {_, cc} -> cc == c end)

      7 ->
        Enum.filter(@positions, fn {rr, cc} ->
          d = abs(rr - r) + abs(cc - c)
          d > 0 and d <= 2
        end)

      10 ->
        {_, selected, _} =
          Enum.reduce(@positions, {%{}, 0, 0}, fn p, {counts, selected, max} ->
            type = get(grid, p)

            if type in 1..6 do
              counts = Map.update(counts, type, 1, &(&1 + 1))
              count = counts[type]
              {counts, if(count >= max, do: type, else: selected), max(max, count)}
            else
              {counts, selected, max}
            end
          end)

        Enum.filter(@positions, &(selected != 0 and get(grid, &1) == selected))

      _ ->
        []
    end
  end

  def pop_batch(s, list, caused_by_special \\ false) do
    {s, popped, effects} = mark(s, list, caused_by_special, [], [])
    effects(s, popped, effects)
  end

  defp mark(s, list, special, popped, effects) do
    Enum.reduce(list, {s, popped, effects}, fn p, {s, popped, effects} ->
      type = get(s.grid, p)

      if type in [nil, 0] do
        {s, popped, effects}
      else
        s = %{s | grid: put(s.grid, p, 0), score: s.score + if(special, do: 3, else: 1)}

        {s, popped ++ [%{position: p, type: type}],
         effects ++ if(special?(type), do: [{type, p}], else: [])}
      end
    end)
  end

  defp effects(s, popped, []), do: {s, popped}

  defp effects(s, popped, [{type, p} | tail]) do
    {s, popped, queue} = mark(s, special_targets(s.grid, type, p), true, popped, tail)
    effects(s, popped, queue)
  end

  def match_stage(s, combo) do
    matches = matches(s.grid)

    s = %{
      s
      | score: s.score + Enum.sum(Enum.map(matches, &(length(&1) + length(matches) * combo)))
    }

    {s, popped} =
      Enum.reduce([7, 8, 9, 10], {s, []}, fn type, {s, popped} ->
        current = matches(s.grid)

        if type == 7 do
          crosses =
            current
            |> List.flatten()
            |> Enum.uniq()
            |> Enum.filter(fn p -> Enum.count(current, &(p in &1)) > 1 end)

          lists = Enum.flat_map(crosses, fn p -> Enum.filter(current, &(p in &1)) end)
          {s, ps} = pop_batch(s, List.flatten(lists))
          s = %{s | grid: Enum.reduce(crosses, s.grid, &put(&2, &1, 7))}
          {s, popped ++ ps}
        else
          Enum.reduce(Enum.reverse(current), {s, popped}, fn match, {s, popped} ->
            [{r, _}, {r2, _} | _] = match

            creates =
              (type == 8 and length(match) == 4 and r != r2) or
                (type == 9 and length(match) == 4 and r == r2) or
                (type == 10 and length(match) >= 5)

            if creates do
              {s, ps} = pop_batch(s, match)

              {%{s | grid: put(s.grid, Enum.at(match, div(length(match), 2)), type)},
               popped ++ ps}
            else
              {s, popped}
            end
          end)
        end
      end)

    {s, ps} = pop_batch(s, List.flatten(matches(s.grid)))
    {s, popped ++ ps}
  end

  def begin_action(%{status: :ended}, _), do: {:error, :finished}

  def begin_action(s, action) do
    a = %{
      phase: s.phase,
      types: Enum.to_list(1..(s.phase + 3)),
      frames: [],
      round: 0,
      done: false,
      recovery: nil
    }

    case action do
      {:swap, from, to} ->
        if legal_swap?(s.grid, from, to) do
          s = %{s | grid: swap(s.grid, from, to)}
          a = frame(s, a, "swap", [], %{"from" => position(from), "to" => position(to)})
          at = Enum.find([from, to], &special?(get(s.grid, &1)))
          {s, popped} = if at, do: pop_batch(s, [at]), else: {s, []}
          {:ok, s, if(popped == [], do: a, else: frame(s, a, "clear", popped))}
        else
          {:error, :illegal_action}
        end

      {:tap, p} ->
        if valid?(p) and special?(get(s.grid, p)) do
          {s, popped} = pop_batch(s, [p])
          {:ok, s, frame(s, a, "clear", popped)}
        else
          {:error, :illegal_action}
        end

      _ ->
        {:error, :illegal_action}
    end
  end

  defp position({r, c}), do: %{"row" => r, "column" => c}

  defp frame(s, a, kind, popped, extra \\ %{}),
    do: %{
      a
      | frames:
          a.frames ++
            [
              Map.merge(
                %{
                  "kind" => kind,
                  "grid" => s.grid,
                  "score" => s.score,
                  "phase" => a.phase,
                  "ordinaryTypes" => a.types,
                  "combo" => a.round,
                  "popped" =>
                    Enum.map(popped, fn %{position: {r, c}, type: t} ->
                      %{"position" => %{"row" => r, "column" => c}, "type" => t}
                    end)
                },
                extra
              )
            ]
    }

  def continue(s, a, pick \\ &PrivateRandom.pick/2)
  def continue(s, %{done: true} = a, _pick), do: {s, a}

  def continue(s, a, pick) do
    a = %{a | round: a.round + 1}
    {s, popped} = match_stage(s, a.round)
    a = if popped == [], do: a, else: frame(s, a, "clear", popped)

    {gravity, moves} =
      Enum.reduce(0..6, {@empty, []}, fn c, {grid, moves} ->
        values = for r <- 0..8, t = get(s.grid, {r, c}), t != 0, do: {r, t}

        values
        |> Enum.with_index(9 - length(values))
        |> Enum.reduce({grid, moves}, fn {{from, t}, to}, {g, m} ->
          move = if from == to, do: [], else: [[position({from, c}), position({to, c})]]
          {put(g, {to, c}, t), m ++ move}
        end)
      end)

    spawned =
      @positions
      |> Enum.filter(&(get(gravity, &1) == 0))
      |> Enum.reverse()
      |> Enum.map(&position/1)

    {filled, rng} = refill(gravity, a.types, s.rng, pick)
    changed = filled != s.grid
    s = %{s | grid: filled, rng: rng}

    a =
      if changed, do: frame(s, a, "fall", [], %{"moves" => moves, "spawned" => spawned}), else: a

    unstable = matches(s.grid) != []

    if not unstable or a.round >= 64 do
      {s, recovery} = recover(s, unstable, a.types, pick)
      a = %{a | done: true, recovery: recovery}
      {s, if(recovery.kind == "none", do: a, else: frame(s, a, "reshuffle", []))}
    else
      {s, a}
    end
  end

  def complete(s, a, pick \\ &PrivateRandom.pick/2)
  def complete(s, %{done: true} = a, _), do: {s, a}

  def complete(s, a, pick) do
    {s, a} = continue(s, a, pick)
    complete(s, a, pick)
  end

  def act(s, action, pick \\ &PrivateRandom.pick/2) do
    with {:ok, s, a} <- begin_action(s, action) do
      {s, a} = complete(s, a, pick)
      {:ok, s, a.frames}
    end
  end

  def refill(grid, types, rng, pick \\ &PrivateRandom.pick/2) do
    {temp, rng} = create(types, rng, pick)

    {Enum.reduce(@positions, grid, fn p, g ->
       if get(g, p) == 0, do: put(g, p, get(temp, p)), else: g
     end), rng}
  end

  def recover(s, force \\ false, types \\ [1, 2, 3, 4], pick \\ &PrivateRandom.pick/2) do
    if not force and legal_action?(s.grid),
      do: {s, %{kind: "none", attempts: 0}},
      else: shuffle(s, s.grid, types, pick, 1)
  end

  defp shuffle(s, original, types, pick, attempt) when attempt <= 32 do
    {pieces, rng} =
      Enum.reduce(62..1//-1, {List.flatten(original), s.rng}, fn i, {pieces, rng} ->
        {j, rng} = pick.(Enum.to_list(0..i), rng)
        a = Enum.at(pieces, i)
        b = Enum.at(pieces, j)
        {pieces |> List.replace_at(i, b) |> List.replace_at(j, a), rng}
      end)

    candidate = Enum.chunk_every(pieces, 7)
    s = %{s | rng: rng}

    if matches(candidate) == [] and legal_action?(candidate),
      do: {%{s | grid: candidate}, %{kind: "shuffle", attempts: attempt}},
      else: shuffle(s, original, types, pick, attempt + 1)
  end

  defp shuffle(s, original, types, _pick, 33) do
    grid = for r <- 0..8, do: for(c <- 0..6, do: Enum.at(types, rem(r + c, length(types))))

    grid =
      grid
      |> put({0, 0}, hd(types))
      |> put({0, 1}, Enum.at(types, 1))
      |> put({0, 2}, hd(types))
      |> put({1, 1}, hd(types))

    grid =
      Enum.reduce(@positions, grid, fn p, g ->
        if special?(get(original, p)), do: put(g, p, get(original, p)), else: g
      end)

    if matches(grid) == [] and legal_action?(grid),
      do: {%{s | grid: grid}, %{kind: "fallback", attempts: 32}},
      else: {%{s | grid: original, status: :ended}, %{kind: "blocked", attempts: 32}}
  end
end
