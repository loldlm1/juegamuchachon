defmodule Juegamuchachon.Games.SnakeContact do
  @moduledoc "Continuous rival head/trail geometry within one simultaneous authoritative tick."
  alias Juegamuchachon.Games.SnakeComeback
  @cell 36
  @epsilon 1.0e-10

  def collisions(before, moved, c, previous) do
    # Keep immutable trajectories beside each eligible actor for this one call;
    # pair/index scans reuse them without repeated saved-player lookups.
    actors =
      for {id, p} <- moved,
          old = before[id],
          not SnakeComeback.protected?(old, previous),
          do: {id, old, p}

    radius = c["contact_radius"]
    head_radius = c["head_contact_radius"]

    heads =
      for {id, old, p} <- actors,
          {other, qold, q} <- actors,
          id < other,
          head_contact?(old, p, qold, q, head_radius),
          reduce: MapSet.new() do
        hits -> hits |> MapSet.put(id) |> MapSet.put(other)
      end

    victims = Enum.reject(actors, fn {id, _, _} -> MapSet.member?(heads, id) end)
    index = if victims == [], do: %{}, else: index(actors, victims, c)

    for {id, old, p} <- victims,
        old_contact?(id, old, p, index, radius) or
          Enum.any?(actors, fn {other, qold, q} ->
            other != id and new_contact?(old, p, qold, q, radius)
          end),
        reduce: heads do
      hits -> MapSet.put(hits, id)
    end
  end

  # Prior trail points stay stationary until the moving tail withdraws them.
  # A point u along a segment at arc s is occupied while D*t+s+length*u<=L.
  # Segments have admitted length <=7.5, including return lattice repeated edges.
  defp index(actors, victims, c) do
    radius = c["contact_radius"]

    Enum.reduce(actors, %{}, fn {id, old, p}, index ->
      {left, right, bottom, top} =
        Enum.reduce(old.body, {old.x, old.x, old.y, old.y}, fn {x, y}, {l, r, b, t} ->
          {min(l, x), max(r, x), min(b, y), max(t, y)}
        end)

      relevant =
        Enum.any?(victims, fn {other, qold, q} ->
          other != id and
            max(min(qold.x, q.x), left) <= min(max(qold.x, q.x), right) + radius and
            max(min(qold.y, q.y), bottom) <= min(max(qold.y, q.y), top) + radius
        end)

      if relevant do
        distance = distance({old.x, old.y}, {p.x, p.y})
        length = c["starter_length"] + p.score * c["length_per_point"]

        old.body
        |> Enum.zip(tl(old.body))
        |> Enum.reduce({index, 0.0}, fn {{x, y} = a, {z, w} = b}, {index, arc} ->
          segment_length = distance(a, b)

          entry = {id, a, b, distance, segment_length, arc - length}

          index =
            if arc > length do
              index
            else
              for i <- floor(min(x, z) / @cell)..floor(max(x, z) / @cell),
                  j <- floor(min(y, w) / @cell)..floor(max(y, w) / @cell),
                  reduce: index do
                acc -> Map.update(acc, {i, j}, [entry], &[entry | &1])
              end
            end

          {index, arc + segment_length}
        end)
        |> elem(0)
      else
        index
      end
    end)
  end

  defp old_contact?(id, old, p, index, radius) do
    cells =
      for i <-
            floor((min(old.x, p.x) - radius) / @cell)..floor((max(old.x, p.x) + radius) / @cell),
          j <-
            floor((min(old.y, p.y) - radius) / @cell)..floor((max(old.y, p.y) + radius) / @cell),
          do: {i, j}

    Enum.any?(cells, fn cell ->
      Enum.any?(Map.get(index, cell, []), fn {other, {x, y} = a, {z, w} = b, distance,
                                              segment_length, excess} ->
        if other != id and
             max(min(old.x, p.x), min(x, z)) <= min(max(old.x, p.x), max(x, z)) + radius and
             max(min(old.y, p.y), min(y, w)) <= min(max(old.y, p.y), max(y, w)) + radius do
          domain =
            clip([{0.0, 0.0}, {1.0, 0.0}, {1.0, 1.0}, {0.0, 1.0}], fn {t, u} ->
              distance * t + segment_length * u + excess
            end)

          domain != [] and contact?(old, p, a, b, domain, radius)
        else
          false
        end
      end)
    end)
  end

  defp head_contact?(old, p, qold, q, radius) do
    x = old.x - qold.x
    y = old.y - qold.y
    a = p.x - q.x
    b = p.y - q.y

    min(x, a) <= radius and max(x, a) >= -radius and min(y, b) <= radius and max(y, b) >= -radius and
      SnakeComeback.segment_distance({0.0, 0.0}, {x, y}, {a, b}) <= radius
  end

  # The new trail point u is created at time u: only 0<=u<=t<=1 exists.
  # Its diagonal u=t is the exact moving head/head test, symmetric for both actors.
  defp new_contact?(old, p, qold, q, radius) do
    if new_boxes_overlap?(old, p, qold, q, radius) do
      contact?(old, p, {qold.x, qold.y}, {q.x, q.y}, [{0.0, 0.0}, {1.0, 0.0}, {1.0, 1.0}], radius)
    else
      false
    end
  end

  defp new_boxes_overlap?(old, p, qold, q, radius) do
    max(min(old.x, p.x), min(qold.x, q.x)) <= min(max(old.x, p.x), max(qold.x, q.x)) + radius and
      max(min(old.y, p.y), min(qold.y, q.y)) <= min(max(old.y, p.y), max(qold.y, q.y)) + radius
  end

  # The relative vector is affine in head time t and trail coordinate u.
  # Its image of this clipped convex time domain is a convex polygon. Distance
  # to it therefore handles stationary/growing/retracting segments without sampling.
  defp contact?(old, p, {x, y}, {a, b}, domain, radius) do
    polygon =
      Enum.map(domain, fn {t, u} ->
        {old.x + (p.x - old.x) * t - x - (a - x) * u, old.y + (p.y - old.y) * t - y - (b - y) * u}
      end)

    edges = Enum.zip(polygon, tl(polygon) ++ [hd(polygon)])

    Enum.any?(edges, fn {a, b} -> SnakeComeback.segment_distance({0.0, 0.0}, a, b) <= radius end) or
      inside?(edges)
  end

  defp inside?(edges) do
    crosses = Enum.map(edges, fn {{x, y}, {a, b}} -> x * b - y * a end)

    abs(Enum.sum(crosses)) > @epsilon and
      (Enum.all?(crosses, &(&1 >= -@epsilon)) or Enum.all?(crosses, &(&1 <= @epsilon)))
  end

  defp clip(polygon, signed) do
    polygon
    |> Enum.zip(tl(polygon) ++ [hd(polygon)])
    |> Enum.flat_map(fn {a, b} ->
      fa = signed.(a)
      fb = signed.(b)

      cond do
        fa <= @epsilon and fb <= @epsilon ->
          [b]

        fa > @epsilon and fb > @epsilon ->
          []

        true ->
          {x, y} = a
          {z, w} = b
          t = fa / (fa - fb)
          crossing = {x + (z - x) * t, y + (w - y) * t}
          if fb <= @epsilon, do: [crossing, b], else: [crossing]
      end
    end)
  end

  defp distance({x, y}, {a, b}), do: :math.sqrt((x - a) * (x - a) + (y - b) * (y - b))
end
