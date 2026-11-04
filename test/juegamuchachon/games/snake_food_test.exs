defmodule Juegamuchachon.Games.SnakeFoodTest do
  use ExUnit.Case, async: true

  alias Juegamuchachon.Games.{
    Snake,
    SnakeProfile,
    SnakePreview,
    SnakeAdaptiveProfile,
    SnakeComebackProfile,
    SnakeContactProfile,
    SnakeConfiguredProfile
  }

  test "saved profiles preserve inclusive signed-edge swept pickup and exact near misses" do
    for c <- contracts(), edge <- [-64.0, -32.0, 0.0, 32.0, 64.0], side <- [-1, 1] do
      # Endpoints are both outside the pickup circle: only the swept interior
      # touches it. Exact cell-aligned food coordinates also exercise negatives.
      state = positioned(c, edge - 2.25, edge - side * 11)
      tangent = food(1, edge, edge)
      miss = food(2, edge, edge + side * 0.000001)
      result = Snake.tick(%{state | food: [tangent, miss]}, 50)
      assert result.players[1].score == 1
      assert result.food == [miss]
      assert_in_delta body_length(result.players[1].body), 52, 0.000001
      assert result.contract["game_release"] == "0.1.0"
    end
  end

  test "both inclusive sweep endpoint bounds collect at signed coordinate boundaries" do
    for c <- contracts(), edge <- [-32.0, 0.0, 32.0], endpoint <- [:old, :new] do
      x = if endpoint == :old, do: edge + 11, else: edge - 11 - 4.5
      state = positioned(c, x, 0.0)
      result = Snake.tick(%{state | food: [food(1, edge, 0.0)]}, 50)
      assert result.players[1].score == 1
      assert result.food == []
    end
  end

  test "earned boost pays before an interior tangential collision-bundle pickup exactly once" do
    {:ok, q} = SnakeAdaptiveProfile.quote()
    {:ok, c} = SnakeAdaptiveProfile.freeze(q)
    state = positioned(c, -3.75, -11.0)
    state = put_in(state.players[1].score, 1)
    bundle = %{food(1, 0.0, 0.0) | kind: :collision, value: 7}
    state = Snake.input(%{state | food: [bundle]}, 1, %{angle: 0.0, boost: true}, 0)
    result = Snake.tick(state, 50)
    assert result.players[1].boosting
    assert_in_delta result.players[1].x, 3.75, 0.000001
    assert result.players[1].score == 7
    assert_in_delta body_length(result.players[1].body), 55.5, 0.000001
    assert_in_delta body_length(Snake.tick(result, 200).players[1].body), 76, 0.000001
    assert result.food == []
    assert Snake.tick(result, 50) == result
  end

  test "nearest swept distance wins before user identity, and exact ties give one whole bundle" do
    {:ok, q} = SnakeAdaptiveProfile.quote()
    {:ok, c} = SnakeAdaptiveProfile.freeze(q)

    for {y, expected} <- [{9.0, 2}, {10.0, 1}] do
      state = positioned(c, -2.25, 10.0)
      rival = at(state.players[2], -2.25, -y)
      state = put_in(state.players[2], rival)
      bundle = %{food(1, 0.0, 0.0) | kind: :collision, value: 7}
      result = Snake.tick(%{state | food: [bundle, food(2, 0.0, 0.0)]}, 50)
      assert result.players[expected].score == 8
      assert result.players[3 - expected].score == 0
      assert result.food == []
      assert Enum.sum(for {_, p} <- result.players, do: p.score) == 8
    end
  end

  test "remaining food order and deterministic replacement are unchanged" do
    {:ok, c} = SnakeProfile.freeze(SnakePreview.quote())
    state = positioned(c, -2.25, 0.0)
    a = food(1, 100.0, 100.0)
    eaten = food(2, 0.0, 0.0)
    b = food(3, -100.0, -100.0)
    state = %{state | food: [a, eaten, b], tick: 19, elapsed_ms: 950, next_food: 4}
    result = Snake.tick(state, 1000)
    assert result.players[1].score == 1
    assert Enum.drop(result.food, 2) == [b, a]
    assert Enum.map(Enum.take(result.food, 2), & &1.id) == [5, 4]
    assert result.natural_introduced == state.natural_introduced + 2
    assert Snake.tick(state, 1000) == result
  end

  test "legacy heads outside the arena retain swept pickup and wholly distant food order" do
    {:ok, c} = SnakeProfile.freeze(SnakePreview.quote())
    state = positioned(c, -410.0, 0.0)
    result = Snake.tick(%{state | food: [food(1, -397.0, 0.0)]}, 50)
    assert result.players[1].score == 1
    assert result.players[1].deaths == 0
    assert result.food == []

    state = positioned(c, 420.0, 0.0)
    state = put_in(state.players[2], at(state.players[2], 440.0, 0.0))
    remaining = [food(1, -100.0, 0.0), food(2, 100.0, 0.0)]
    result = Snake.tick(%{state | food: remaining}, 50)
    assert result.food == remaining
    assert Enum.all?(result.players, fn {_, p} -> p.score == 0 end)
  end

  defp contracts do
    {:ok, duel} = SnakeProfile.freeze(SnakePreview.quote())

    fixed =
      for module <- [SnakeAdaptiveProfile, SnakeComebackProfile, SnakeContactProfile] do
        {:ok, q} = module.quote()
        {:ok, c} = module.freeze(q)
        c
      end

    configured =
      for rules <- [
            "snake-configured-rules-v1",
            "snake-configured-comeback-rules-v1",
            "snake-configured-contact-rules-v1"
          ],
          duration <- [30, 300] do
        {:ok, q} = SnakeConfiguredProfile.quote(%{duration_seconds: duration})
        {:ok, c} = SnakeConfiguredProfile.freeze(%{q | rules_version: rules})
        c
      end

    [duel | fixed ++ configured]
  end

  # Supplemental geometry only; primary acceptance remains the unchanged real
  # authenticated HTTP/LiveView/Channel journey and ordinary settlement.
  defp positioned(c, x, y) do
    state = Snake.init([1, 2], c, 0)
    players = %{1 => at(state.players[1], x, y), 2 => at(state.players[2], 200.0, 200.0)}
    %{state | players: players}
  end

  defp at(p, x, y) do
    body = for i <- 0..11, do: {x - min(i * 4.5, 48), y}
    %{p | x: x, y: y, angle: 0.0, target: 0.0, body: body}
  end

  defp food(id, x, y), do: %{id: id, x: x, y: y, kind: :natural, value: 1}
  defp body_length([_]), do: 0.0

  defp body_length([{x, y}, {a, b} = next | rest]),
    do: :math.sqrt((x - a) ** 2 + (y - b) ** 2) + body_length([next | rest])
end
