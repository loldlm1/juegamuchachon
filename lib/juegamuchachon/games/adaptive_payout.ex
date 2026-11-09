defmodule Juegamuchachon.Games.AdaptivePayout do
  @moduledoc """
  Shared integer arithmetic for the existing adaptive payout policy.

  Game profiles own condition, roster and outcome validation. Callers supply
  validated saved conditions and ranked outcomes; this helper neither selects a
  profile nor moves money. Amounts are exact minor units (hundredths of a chapita).
  """

  @doc "Selects whole chapitas, then hundredths, feasible at every supplied roster count."
  def precision(entry, fee, supported_counts),
    do:
      Enum.find([100, 1], fn q ->
        Enum.all?(supported_counts, &match?({:ok, _}, allocate(entry, fee, &1, q)))
      end)

  @doc "Returns prizes in rank order using the contract's saved entry, fee and precision."
  def schedule(c, n) when n in 2..12 do
    {:ok, awards} = allocate(c["entry_minor"], c["fee_basis_points"], n, c["precision_minor"])
    awards
  end

  defp allocate(entry, fee, n, q) do
    pool = n * entry - div(n * entry * fee, 10_000)
    p = div(pool, q)
    w = div(p * (n + 118), 85 * n)
    b = ceil_div(p * (110 - 5 * n), 170 * n)
    residual = p - w - (n - 1) * b

    if rem(pool, q) == 0 and residual >= 0 do
      awards =
        if n == 2 do
          [p - b, b]
        else
          weights = for k <- 1..(n - 1), do: weight(k, n - 1)
          total = Enum.sum(weights)
          floors = Enum.map(weights, &div(residual * &1, total))
          left = residual - Enum.sum(floors)

          extra =
            weights
            |> Enum.with_index()
            |> Enum.sort_by(fn {v, i} -> {-rem(residual * v, total), i} end)
            |> Enum.take(left)
            |> MapSet.new(fn {_, i} -> i end)

          [
            w
            | Enum.with_index(floors, fn value, i ->
                b + value + if(MapSet.member?(extra, i), do: 1, else: 0)
              end)
          ]
        end

      if Enum.all?(awards, &(&1 > 0)) and awards == Enum.sort(awards, :desc) and
           Enum.sum(awards) == p, do: {:ok, Enum.map(awards, &(&1 * q))}, else: :error
    else
      :error
    end
  end

  # Common denominator 200*(N-1) cancels in all proportional allocations.
  defp weight(k, d) when 11 * k <= 2 * d, do: 200 * d - 110 * k
  defp weight(k, d) when 11 * k <= 6 * d, do: 210 * d - 165 * k
  defp weight(k, d), do: 264 * (d - k)
  defp ceil_div(a, b), do: div(a + b - 1, b)

  @doc "Shares occupied tie prizes and allocates the supplied once-per-Bote fee by saved user ID."
  def distribution(c, outcome, ps, pool, fee, entry) do
    ordinary = schedule(c, length(ps))
    true = Enum.sum(ordinary) == pool and entry == c["entry_minor"]
    order = ps |> Enum.map(& &1.user_id) |> Enum.sort() |> Enum.with_index() |> Map.new()

    prizes =
      outcome["players"]
      |> Enum.chunk_by(& &1["score"])
      |> Enum.flat_map(fn block ->
        first = hd(block)["rank"] - 1
        total = ordinary |> Enum.slice(first, length(block)) |> Enum.sum()

        block
        |> Enum.sort_by(&Map.fetch!(order, &1["user_id"]))
        |> Enum.with_index(fn row, i ->
          {row["user_id"],
           div(total, length(block)) + if(i < rem(total, length(block)), do: 1, else: 0)}
        end)
      end)
      |> Map.new()

    fees =
      Map.new(order, fn {id, i} ->
        {id, div(fee, length(ps)) + if(i < rem(fee, length(ps)), do: 1, else: 0)}
      end)

    {Enum.map(ps, &{&1, Map.fetch!(prizes, &1.user_id)}), fees}
  end
end
