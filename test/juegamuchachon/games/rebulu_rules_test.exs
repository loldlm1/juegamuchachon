defmodule Juegamuchachon.Games.RebuluRulesTest do
  use ExUnit.Case, async: true
  import Bitwise
  alias Juegamuchachon.Games.Rebulu.Rules

  @fixtures "test/fixtures/rebulu-rules.json" |> File.read!() |> Jason.decode!()

  # The local source RNG is a test-only scripted picker. Competition uses HMAC.
  defp pick(types, {seed, count}) do
    x = bxor(seed, seed <<< 13) |> band(0xFFFFFFFF)
    x = bxor(x, x >>> 17)
    x = bxor(x, x <<< 5) |> band(0xFFFFFFFF)
    {Enum.at(types, div(x * length(types), 4_294_967_296)), {x, count + 1}}
  end

  defp state(grid), do: %{Rules.new({17, 0}, &pick/2) | grid: grid}
  defp p([r, c]), do: {r, c}

  test "independent frozen source opening, complete cascade, full refill draw sites" do
    opening = @fixtures["opening"]
    s = Rules.new({opening["seed"], 0}, &pick/2)
    assert s.grid == opening["grid"]
    assert s.rng == {opening["nextSeed"], opening["draws"]}
    bad = @fixtures["invalidSwap"]

    assert {:error, :illegal_action} ==
             Rules.begin_action(s, {:swap, p(bad["from_"]), p(bad["to"])})

    oracle = @fixtures["ordinaryCascade"]

    assert {:ok, next, frames} =
             Rules.act(s, {:swap, p(oracle["from_"]), p(oracle["to"])}, &pick/2)

    assert next.grid == oracle["grid"]
    assert next.score == oracle["score"]
    assert next.rng == {oracle["nextSeed"], oracle["totalDraws"]}

    assert Enum.filter(frames, &(&1["kind"] == "clear")) |> Enum.map(& &1["score"]) ==
             oracle["stageScores"]

    hole = put_in(s.grid, [Access.at(0), Access.at(0)], 0)
    {filled, rng} = Rules.refill(hole, [1, 2, 3, 4], s.rng, &pick/2)
    assert hd(hd(filled)) == @fixtures["singleHoleRefill"]["type"]

    assert rng ==
             {@fixtures["singleHoleRefill"]["nextSeed"],
              opening["draws"] + @fixtures["singleHoleRefill"]["draws"]}
  end

  for fixture <- @fixtures["stages"] do
    @fixture fixture
    test "independent source stage #{@fixture["name"]}" do
      {s, popped} = Rules.match_stage(state(@fixture["grid"]), @fixture["round"])
      assert s.score == @fixture["score"]

      powers =
        for {row, r} <- Enum.with_index(s.grid),
            {t, c} <- Enum.with_index(row),
            t >= 7,
            do: [r, c, t]

      assert powers == @fixture["powers"]
      if @fixture["firstPopped"], do: assert(hd(popped).position == p(@fixture["firstPopped"]))
      assert length(Enum.uniq_by(popped, & &1.position)) == length(popped)
    end
  end

  test "FIFO siblings, colour targeting and origin-first powers use frozen source expectations" do
    f = @fixtures["sourceSiblingStage"]
    {s, popped} = Rules.match_stage(state(f["grid"]), f["round"])
    assert s.score == f["scoreDelta"]
    assert length(popped) == f["popped"]
    assert Enum.at(s.grid, 4) == f["expectedRow"]
    f = @fixtures["sourceColourStage"]
    {s, _} = Rules.pop_batch(state(f["grid"]), [p(f["tap"])])
    assert s.score == f["scoreDelta"]

    assert for(
             {row, r} <- Enum.with_index(s.grid),
             {t, c} <- Enum.with_index(row),
             t > 0,
             do: [r, c, t]
           ) == f["survivors"]

    for {type, pos, score} <- [{8, {4, 3}, 19}, {9, {4, 3}, 25}, {7, {4, 3}, 37}, {7, {0, 0}, 16}] do
      s = state(@fixtures["deadboard"]["grid"])
      s = %{s | grid: Rules.put(s.grid, pos, type)}
      assert {:ok, s, _} = Rules.begin_action(s, {:tap, pos})
      assert s.score == score
    end

    for f <- @fixtures["specialSwaps"] do
      a = p(f["from"])
      b = p(f["to"])
      s = state(@fixtures["deadboard"]["grid"])
      s = %{s | grid: s.grid |> Rules.put(a, f["type"]) |> Rules.put(b, f["type"])}
      assert {:ok, s, _} = Rules.begin_action(s, {:swap, a, b})
      assert s.score == f["scoreDelta"]

      if f["survivingSpecial"],
        do: assert(Rules.get(s.grid, p(f["survivingSpecial"])) == f["type"])
    end
  end

  test "minute/deadline boundaries reject new actions and accepted work retains its phase" do
    for f <- @fixtures["boundaries"] do
      s = state(@fixtures["deadboard"]["grid"])
      s = %{s | grid: Rules.put(s.grid, {4, 3}, 8)} |> Rules.advance(f["elapsed"])
      assert s.phase == f["phase"]
      assert s.remaining_ms == f["remaining"]

      if f["accept"] do
        assert {:ok, s, action} = Rules.begin_action(s, {:tap, {4, 3}})
        s = Rules.advance(s, 180_000)
        {s, action} = Rules.complete(s, action, &pick/2)
        assert action.phase == f["phase"]
        assert Enum.all?(action.frames, &(&1["phase"] == f["phase"]))
        assert s.remaining_ms == 0
        assert {:error, :finished} = Rules.begin_action(s, {:tap, {4, 3}})
      else
        assert {:error, :finished} = Rules.begin_action(s, {:tap, {4, 3}})
        assert s.score == 0
      end
    end
  end

  test "bounded deadboard fallback and last permitted cascade preserve finite earned state" do
    s = state(@fixtures["deadboard"]["grid"]) |> Rules.advance(60_000)
    assert not Rules.legal_action?(s.grid)
    identity = fn types, rng -> {List.last(types), rng} end
    {s, recovery} = Rules.recover(s, false, [1, 2, 3, 4, 5], identity)
    assert recovery == %{kind: "fallback", attempts: 32}
    assert s.grid == @fixtures["boundedFallback"]["expectedGrid"]
    assert Rules.matches(s.grid) == []
    assert Rules.legal_action?(s.grid)
    assert s.score == 0 and s.remaining_ms == 120_000
    impossible = state(List.duplicate(List.duplicate(8, 7), 9))
    {blocked, recovery} = Rules.recover(impossible, true, [1, 2, 3, 4], identity)
    assert recovery.kind == "blocked"
    assert blocked.grid == impossible.grid and blocked.status == :ended
    s = state(@fixtures["deadboard"]["grid"])

    {:ok, s, action} =
      Rules.begin_action(%{s | grid: Rules.put(s.grid, {0, 0}, 8)}, {:tap, {0, 0}})

    grid =
      @fixtures["deadboard"]["grid"]
      |> Rules.put({0, 0}, 0)
      |> Rules.put({1, 0}, 1)
      |> Rules.put({2, 0}, 1)

    {s, action} =
      Rules.continue(%{s | grid: grid}, %{action | round: 63}, fn types, rng ->
        {hd(types), rng}
      end)

    assert action.done and action.round == 64
    assert s.score == 19 and s.remaining_ms == 180_000
    assert Rules.matches(s.grid) == []
  end
end
