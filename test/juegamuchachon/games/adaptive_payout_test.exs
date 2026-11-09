defmodule Juegamuchachon.Games.AdaptivePayoutTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.AdaptivePayout

  @default %{"entry_minor" => 10_000, "fee_basis_points" => 1500, "precision_minor" => 100}

  # Published policy expectations, confirmed against the unmodified legacy reader.
  @prizes %{
    2 => [12_000, 5000],
    3 => [12_100, 8600, 4800],
    4 => [12_200, 9800, 7500, 4500],
    5 => [12_300, 10_300, 8900, 6700, 4300],
    6 => [12_400, 10_900, 9600, 8100, 6000, 4000]
  }

  test "actual supported roster schedules conserve the Bote with one fee" do
    for {n, expected} <- @prizes do
      assert AdaptivePayout.schedule(@default, n) == expected
      assert Enum.sum(expected) + div(n * 10_000 * 1500, 10_000) == n * 10_000
    end

    assert Enum.map(AdaptivePayout.schedule(@default, 6), &(&1 - 10_000)) ==
             [2400, 900, -400, -1900, -4000, -6000]
  end

  test "precision tests exactly the caller's counts and retains hundredths when necessary" do
    assert AdaptivePayout.precision(10_000, 1500, 2..6) == 100
    assert AdaptivePayout.precision(10_000, 1500, 2..12) == 100
    assert AdaptivePayout.precision(200, 0, [2]) == 100
    assert AdaptivePayout.precision(200, 0, 2..12) == 1
    assert AdaptivePayout.precision(10_000, 1550, 2..6) == 1
    assert AdaptivePayout.precision(100, 8350, 2..12) == 1
    assert AdaptivePayout.precision(100, 9900, 2..12) == 1
    assert AdaptivePayout.precision(100, 9910, 2..12) == nil
    assert AdaptivePayout.precision(10_000, 10_000, 2..6) == nil
    assert AdaptivePayout.precision(750_000_000_000, 1500, 2..12) == 100
  end

  test "fractional schedules and allocation boundaries retain their exact values" do
    c = %{@default | "fee_basis_points" => 1550, "precision_minor" => 1}
    assert AdaptivePayout.schedule(c, 2) == [11_929, 4971]
    assert AdaptivePayout.schedule(c, 3) == [12_028, 8599, 4723]
    assert AdaptivePayout.schedule(c, 6) == [12_327, 10_803, 9530, 8050, 6013, 3977]

    minimum = %{"entry_minor" => 100, "fee_basis_points" => 9900, "precision_minor" => 1}
    for n <- 2..12, do: assert(AdaptivePayout.schedule(minimum, n) == List.duplicate(1, n))

    for n <- [1, 13] do
      assert_raise FunctionClauseError, fn -> AdaptivePayout.schedule(@default, n) end
    end

    assert_raise MatchError, fn ->
      AdaptivePayout.schedule(%{c | "precision_minor" => 100}, 3)
    end
  end

  test "all-zero ties split the whole available pool equally at every new roster size" do
    for n <- 2..6 do
      ps = participants(Enum.reverse(1..n))
      rows = Enum.map(ps, &%{"user_id" => &1.user_id, "rank" => 1, "score" => 0})

      {awards, fees} =
        AdaptivePayout.distribution(
          @default,
          %{"players" => rows},
          ps,
          n * 8500,
          n * 1500,
          10_000
        )

      assert Enum.map(awards, fn {p, amount} -> {p.user_id, amount} end) ==
               Enum.map(ps, &{&1.user_id, 8500})

      assert fees == Map.new(ps, &{&1.user_id, 1500})
      assert Enum.sum(Enum.map(awards, &elem(&1, 1))) + Enum.sum(Map.values(fees)) == n * 10_000
    end
  end

  test "top-three tie shares occupied prizes and residual cents by ascending saved user ID" do
    ps = participants([60, 20, 40, 10, 50, 30])

    rows = [
      row(30, 1, 9),
      row(10, 1, 9),
      row(20, 1, 9),
      row(40, 4, 4),
      row(50, 5, 3),
      row(60, 6, 2)
    ]

    {awards, fees} =
      AdaptivePayout.distribution(@default, %{"players" => rows}, ps, 51_000, 9000, 10_000)

    assert Enum.map(awards, fn {p, amount} -> {p.user_id, amount} end) ==
             [{60, 4000}, {20, 10_967}, {40, 8100}, {10, 10_967}, {50, 6000}, {30, 10_966}]

    assert fees == %{10 => 1500, 20 => 1500, 30 => 1500, 40 => 1500, 50 => 1500, 60 => 1500}
    assert 10_967 + 10_967 + 10_966 == 32_900
  end

  test "prize and fee residuals conserve fractional money independently of participant order" do
    c = %{"entry_minor" => 100, "fee_basis_points" => 8350, "precision_minor" => 1}
    ps = participants([30, 20, 10])
    rows = [row(30, 1, 0), row(20, 1, 0), row(10, 1, 0)]
    {awards, fees} = AdaptivePayout.distribution(c, %{"players" => rows}, ps, 50, 250, 100)

    assert Enum.map(awards, fn {p, amount} -> {p.user_id, amount} end) == [
             {30, 16},
             {20, 17},
             {10, 17}
           ]

    assert fees == %{10 => 84, 20 => 83, 30 => 83}
    assert 16 + 17 + 17 + Enum.sum(Map.values(fees)) == 300
  end

  test "distribution refuses a pool or entry inconsistent with the saved schedule" do
    ps = participants([1, 2])
    outcome = %{"players" => [row(1, 1, 9), row(2, 2, 1)]}

    assert_raise MatchError, fn ->
      AdaptivePayout.distribution(@default, outcome, ps, 17_001, 3000, 10_000)
    end

    assert_raise MatchError, fn ->
      AdaptivePayout.distribution(@default, outcome, ps, 17_000, 3000, 9999)
    end
  end

  defp participants(ids), do: Enum.map(ids, &%{user_id: &1})
  defp row(id, rank, score), do: %{"user_id" => id, "rank" => rank, "score" => score}
end
