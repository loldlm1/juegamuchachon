defmodule Juegamuchachon.Games.RebuluLiveStandingsTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.{RebuluProfile, Rebulu.Standings}

  defp contract(attrs \\ %{}) do
    {:ok, quote} = RebuluProfile.quote(attrs)
    {:ok, c} = RebuluProfile.freeze(quote)
    c
  end

  defp names(n), do: Map.new(1..n, &{&1, "player_#{&1}"})

  defp project(c, scores, own \\ 1) do
    {:ok, prepared} = Standings.prepare(c, names(map_size(scores)), scores)
    Standings.personalize(prepared, own)
  end

  test "independent two-through-six schedules and signed nets use frozen terms" do
    expectations = %{
      2 => [12000, 5000],
      3 => [12100, 8600, 4800],
      4 => [12200, 9800, 7500, 4500],
      5 => [12300, 10300, 8900, 6700, 4300],
      6 => [12400, 10900, 9600, 8100, 6000, 4000]
    }

    for {n, expected} <- expectations do
      view = project(contract(), Map.new(1..n, &{&1, n - &1}))
      assert view["entry_minor"] == 10000
      assert Enum.map(view["rows"], & &1["prize_minor"]) == expected
      assert Enum.map(view["rows"], & &1["net_minor"]) == Enum.map(expected, &(&1 - 10000))
      assert Enum.map(view["rows"], & &1["rank"]) == Enum.to_list(1..n)

      for row <- view["rows"],
          do:
            assert(Enum.sort(Map.keys(row)) == ~w(net_minor own prize_minor rank score username))

      assert Enum.count(view["rows"], & &1["own"]) == 1
    end
  end

  test "all zero, occupied ties, exact fractional and residual cents are stable by saved ID" do
    for n <- 2..6 do
      rows = project(contract(), Map.new(1..n, &{&1, 0}))["rows"]

      assert Enum.all?(
               rows,
               &(&1["rank"] == 1 and &1["prize_minor"] == 8500 and &1["net_minor"] == -1500)
             )
    end

    rows = project(contract(), %{1 => 9, 2 => 9, 3 => 9, 4 => 4, 5 => 3, 6 => 2}, 3)["rows"]
    assert Enum.map(rows, & &1["rank"]) == [1, 1, 1, 4, 5, 6]
    assert Enum.map(rows, & &1["prize_minor"]) == [10967, 10967, 10966, 8100, 6000, 4000]
    assert Enum.at(rows, 2)["own"]
    rows = project(contract(%{fee_basis_points: 1550}), %{1 => 2, 2 => 1})["rows"]
    assert Enum.map(rows, & &1["prize_minor"]) == [11929, 4971]

    rows =
      project(contract(%{entry_minor: 100, fee_basis_points: 8350}), %{1 => 0, 2 => 0, 3 => 0})[
        "rows"
      ]

    assert Enum.map(rows, & &1["prize_minor"]) == [17, 17, 16]
    assert Enum.map(rows, & &1["net_minor"]) == [-83, -83, -84]

    assert Enum.map(project(contract(), %{1 => 1, 2 => 9, 3 => 9})["rows"], & &1["username"]) == [
             "player_2",
             "player_3",
             "player_1"
           ]
  end

  test "invalid roster, score, label and saved terms fail closed; only valid durable outcome projects terminal" do
    c = contract()

    for {labels, scores} <- [
          {%{}, %{}},
          {names(1), %{1 => 0}},
          {names(7), Map.new(1..7, &{&1, 0})},
          {names(2), %{1 => 0, 3 => 0}},
          {names(2), %{1 => -1, 2 => 0}},
          {names(2), %{1 => 1.5, 2 => 0}},
          {names(2), %{1 => 5_760_000_001, 2 => 0}},
          {%{1 => "", 2 => "valid"}, %{1 => 0, 2 => 0}},
          {%{1 => String.duplicate("x", 21), 2 => "valid"}, %{1 => 0, 2 => 0}}
        ] do
      assert {:error, :invalid_standings} = Standings.prepare(c, labels, scores)
    end

    assert {:error, :invalid_standings} =
             Standings.prepare(%{c | "entry_minor" => 999}, names(2), %{1 => 0, 2 => 0})

    assert {:error, :invalid_standings} = Standings.prepare(nil, nil, nil)

    outcome = %{
      "version" => 1,
      "rules_version" => c["rules_version"],
      "payout_version" => c["payout_version"],
      "elapsed_ms" => 180_000,
      "players" => RebuluProfile.ranked([{1, 7}, {2, 0}])
    }

    assert {:ok, prepared} = Standings.saved(c, names(2), outcome)
    assert Standings.personalize(prepared, 1) == project(c, %{1 => 7, 2 => 0})

    assert {:error, :invalid_standings} =
             Standings.saved(c, names(2), %{outcome | "elapsed_ms" => 0})

    assert {:error, :invalid_standings} = Standings.saved(c, names(2), nil)
  end
end
