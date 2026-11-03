defmodule Juegamuchachon.Games.SnakeAdaptiveGeometryTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.{Contracts, Snake, SnakeAdaptiveProfile}

  test "area and initial one-point supply follow the actual locked roster rather than capacity" do
    {:ok, q} = SnakeAdaptiveProfile.quote()
    {:ok, c} = Contracts.freeze(q)

    for n <- 2..12 do
      state = Snake.init(Enum.to_list(1..n), c, 0)
      assert map_size(state.players) == n
      assert_in_delta state.contract["arena_radius"] ** 2, 80_000 * n, 0.000001
      assert length(state.food) == 20 * n
      assert state.natural_introduced == 20 * n
      assert Enum.all?(state.players, fn {_, p} -> p.score == 0 end)

      assert Enum.all?(state.food, fn f ->
               f.x * f.x + f.y * f.y <= (state.contract["arena_radius"] - 3) ** 2
             end)
    end
  end

  test "maximal supply has finite body/message bounds without erasing legitimate mass" do
    {:ok, q} = SnakeAdaptiveProfile.quote()
    {:ok, c} = Contracts.freeze(q)
    state = Snake.init(Enum.to_list(1..12), c, 0)
    # Synthetic geometry stress only. Actual scores/settlement are tested through
    # authenticated input, food and time in SnakeAdaptiveJourneyTest.
    state = put_in(state.players[1].score, 3840)
    phi = :math.pi() / 24

    state = %{
      state
      | food: for(i <- 1..240, do: %{id: i, x: 900 * :math.cos(phi), y: 900 * :math.sin(phi)})
    }

    state = Snake.tick(state, 300_000)
    snapshot = Snake.snapshot(state)
    own = Enum.find(snapshot["players"], &(&1["user_id"] == 1))
    assert own["score"] == 3840
    assert length(own["body"]) <= ceil((48 + 4 * 3840) / 4.5) + 2

    assert Enum.sum(Enum.map(snapshot["players"], &length(&1["body"]))) <=
             12 * 14 + ceil(4 * 3840 / 4.5)

    assert byte_size(Jason.encode!(snapshot)) < 250_000
    assert state.natural_introduced <= 3840
    assert length(state.food) <= 240
    assert Snake.tick(state, 900_000) == state
  end
end
