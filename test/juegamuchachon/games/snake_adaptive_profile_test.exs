defmodule Juegamuchachon.Games.SnakeAdaptiveProfileTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.{Contracts, SnakeAdaptiveProfile, SnakePreview, SnakeProfile}

  @schedules %{
    2 => [120, 50],
    3 => [121, 86, 48],
    4 => [122, 98, 75, 45],
    5 => [123, 103, 89, 67, 43],
    6 => [124, 109, 96, 81, 60, 40],
    7 => [125, 112, 101, 90, 73, 56, 38],
    8 => [126, 115, 106, 95, 84, 68, 51, 35],
    9 => [127, 117, 109, 100, 90, 78, 63, 48, 33],
    10 => [128, 120, 113, 104, 95, 86, 72, 58, 44, 30],
    11 => [129, 122, 116, 108, 99, 91, 80, 67, 54, 41, 28],
    12 => [130, 124, 119, 111, 103, 95, 88, 75, 63, 50, 37, 25]
  }

  test "every published and intervening whole schedule is exact and frozen separately from legacy" do
    {:ok, quote} = SnakeAdaptiveProfile.quote(%{})
    {:ok, contract} = Contracts.freeze(quote)
    assert contract["precision_minor"] == 100

    for {n, prizes} <- @schedules do
      assert SnakeAdaptiveProfile.schedule(contract, n) == Enum.map(prizes, &(&1 * 100))
      assert Enum.sum(SnakeAdaptiveProfile.schedule(contract, n)) + n * 1500 == n * 10_000
    end

    {:ok, legacy} = SnakeProfile.freeze(SnakePreview.quote())
    assert legacy["payout_version"] == "snake-duel-v1"
    assert Contracts.valid?(legacy, SnakePreview.quote())
    refute Contracts.valid?(Map.put(contract, "precision_minor", 1), quote)
    refute SnakeAdaptiveProfile.valid_contract?(Map.put(contract, "boost_cost_mass", 0))
  end

  test "one precision is selected by feasibility over all counts, including whole inversions" do
    for {attrs, precision, n, prizes} <- [
          {%{fee_basis_points: 1550}, 1, 2, [11929, 4971]},
          {%{fee_basis_points: 1550}, 1, 3, [12028, 8599, 4723]},
          {%{fee_basis_points: 1550}, 1, 6, [12327, 10803, 9530, 8050, 6013, 3977]},
          {%{entry_minor: 200, fee_basis_points: 0}, 1, 5, [289, 245, 209, 157, 100]},
          {%{fee_basis_points: 9800}, 1, 5, [289, 245, 209, 157, 100]},
          {%{entry_minor: 100}, 1, 3, [121, 86, 48]},
          {%{entry_minor: 100, fee_basis_points: 8350}, 1, 3, [23, 17, 10]},
          {%{entry_minor: 100, fee_basis_points: 8350}, 1, 12,
           [25, 24, 23, 22, 20, 18, 17, 15, 12, 10, 7, 5]}
        ] do
      {:ok, quote} = SnakeAdaptiveProfile.quote(attrs)
      {:ok, c} = Contracts.freeze(quote)
      assert c["precision_minor"] == precision
      assert SnakeAdaptiveProfile.schedule(c, n) == prizes

      for count <- 2..12 do
        awards = SnakeAdaptiveProfile.schedule(c, count)
        assert Enum.all?(awards, &(&1 > 0))
        assert awards == Enum.sort(awards, :desc)

        assert Enum.sum(awards) ==
                 count * quote.entry_minor -
                   div(count * quote.entry_minor * quote.fee_basis_points, 10_000)
      end
    end
  end

  test "reject infeasible full profiles and malformed conditions before offer construction" do
    for attrs <- [
          %{entry_minor: 100, fee_basis_points: 9910},
          %{fee_basis_points: 10000},
          %{entry_minor: 101},
          %{max_players: 13},
          %{fee_basis_points: -1},
          %{unknown: 1}
        ] do
      assert {:error, :infeasible_profile} = SnakeAdaptiveProfile.quote(attrs)
    end

    for attrs <- [%{entry_minor: 100, fee_basis_points: 9900}, %{fee_basis_points: 9999}] do
      {:ok, quote} = SnakeAdaptiveProfile.quote(attrs)
      {:ok, c} = Contracts.freeze(quote)
      for n <- 2..12, do: assert(SnakeAdaptiveProfile.schedule(c, n) == List.duplicate(1, n))
    end
  end

  test "every occupied tied block shares only its own prizes in saved order" do
    {:ok, q} = SnakeAdaptiveProfile.quote(%{})
    {:ok, c} = Contracts.freeze(q)

    for n <- 2..12, size <- 2..n, offset <- 0..(n - size) do
      # Saved order intentionally differs from score order.
      ps = for id <- 1..n, do: %{user_id: id}

      scores =
        Enum.with_index(Enum.reverse(1..n), fn id, i ->
          {id, if(i in offset..(offset + size - 1), do: n - offset, else: n - i)}
        end)

      outcome = %{"players" => SnakeProfile.ranked(scores)}
      pool = n * 8500
      {awards, fees} = SnakeAdaptiveProfile.distribution(c, outcome, ps, pool, n * 1500, 10_000)
      ordinary = SnakeAdaptiveProfile.schedule(c, n)
      block = Enum.slice(outcome["players"], offset, size)
      tied_ids = Enum.map(block, & &1["user_id"]) |> Enum.sort()
      total = Enum.slice(ordinary, offset, size) |> Enum.sum()
      prizes = Map.new(awards, fn {p, amount} -> {p.user_id, amount} end)

      for {id, i} <- Enum.with_index(tied_ids),
          do: assert(prizes[id] == div(total, size) + if(i < rem(total, size), do: 1, else: 0))

      for {row, i} <- Enum.with_index(outcome["players"]),
          row["user_id"] not in tied_ids,
          do: assert(prizes[row["user_id"]] == Enum.at(ordinary, i))

      assert Enum.sum(Map.values(prizes)) + Enum.sum(Map.values(fees)) == n * 10_000
    end
  end
end
