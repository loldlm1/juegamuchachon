defmodule Juegamuchachon.Games.SnakeBoostTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.{Snake, SnakeBoost, SnakePreview, SnakeProfile}

  test "boost validates only bounded steering and a boolean held action" do
    assert {:ok, %{angle: angle, boost: true}} =
             SnakeBoost.validate_input(%{"seq" => 1, "angle" => 0, "boost" => true})

    assert angle == 0.0

    for attrs <- [
          %{"seq" => 1, "angle" => 0},
          %{"seq" => 1, "angle" => 0, "boost" => 1},
          %{"seq" => 1, "angle" => 4, "boost" => true},
          %{"seq" => 1, "angle" => 0, "boost" => true, "cost" => 0},
          %{"seq" => 1, "angle" => 0, "boost" => true, "score" => 40},
          nil
        ] do
      assert {:error, :invalid_input} = SnakeBoost.validate_input(attrs)
    end

    assert {:error, :invalid_input} =
             Snake.validate_input(%{"seq" => 1, "angle" => 0, "boost" => true})
  end

  test "paid credit survives short releases; ordinary speed resumes without an unpaid step" do
    state = food_state(2) |> Snake.tick(50)
    assert state.players[1].score == 2
    initial = state.players[1]

    state = Snake.input(state, 1, %{angle: 0.0, boost: true}, 50) |> Snake.tick(100)
    assert state.players[1].score == 1
    assert_in_delta state.players[1].x - initial.x, 7.5, 0.000001
    assert_in_delta body_length(state.players[1].body), 52, 0.000001
    assert state.food == []
    assert state.natural_introduced == 40

    state =
      Enum.reduce(1..9, state, fn i, state ->
        now = 100 + (i - 1) * 100
        state = Snake.input(state, 1, %{angle: 0.0, boost: false}, now) |> Snake.tick(now + 50)
        Snake.input(state, 1, %{angle: 0.0, boost: true}, now + 50) |> Snake.tick(now + 100)
      end)

    # Ten accelerated 50-ms steps spend exactly two points despite nine releases.
    assert state.players[1].score == 0
    assert_in_delta body_length(state.players[1].body), 48, 0.000001
    before = state.players[1]
    state = Snake.tick(state, 1050)
    assert_in_delta state.players[1].x - before.x, 4.5, 0.000001
    assert state.players[1].score == 0
    refute hd(Snake.snapshot(state)["players"])["boosting"]
  end

  test "held boost requires bounded fresh input and zero mass never accelerates" do
    state = food_state(0)
    state = Snake.input(state, 1, %{angle: 0.0, boost: true}, 0) |> Snake.tick(50)
    assert_in_delta state.players[1].x, -145.5, 0.000001
    assert state.players[1].score == 0
    state = food_state(4) |> Snake.tick(50)
    state = Snake.input(state, 1, %{angle: 0.0, boost: true}, 50) |> Snake.tick(500)
    # A missing heartbeat releases held boost after 300 ms; prepaid remainder survives.
    assert state.players[1].score == 2
    refute hd(Snake.snapshot(state)["players"])["boosting"]
    before = state.players[1]
    state = Snake.tick(state, 550)
    assert_in_delta state.players[1].x - before.x, 4.5, 0.000001
    state = Snake.input(state, 1, %{angle: 0.0, boost: true}, 550) |> Snake.tick(600)
    assert state.players[1].score == 2
    assert_in_delta state.players[1].x - before.x, 12.0, 0.000001
  end

  test "legacy saved conditions retain ordinary motion and their exact snapshot vocabulary" do
    {:ok, contract} = SnakeProfile.freeze(SnakePreview.quote())
    state = Snake.init([1, 2], contract, 0)
    refute Map.has_key?(Snake.snapshot(state), "boost_enabled")
    state = Snake.input(state, 1, 0.0, 0) |> Snake.tick(50)
    assert_in_delta state.players[1].x, -145.5, 0.000001
  end

  defp food_state(count) do
    {:ok, contract} = SnakeProfile.freeze(SnakePreview.quote())

    contract =
      Map.merge(contract, %{
        "boost_speed_per_second" => 150,
        "boost_cost_mass" => 1,
        "boost_quantum_ms" => 250
      })

    state = Snake.init([1, 2], contract, 0)

    food =
      if count == 0, do: [], else: for(i <- 1..count, do: %{id: i, x: -150.0 + i / 100, y: 0.0})

    %{state | food: food}
  end

  defp body_length([_]), do: 0

  defp body_length([{x, y}, {a, b} = next | rest]),
    do: :math.sqrt(:math.pow(x - a, 2) + :math.pow(y - b, 2)) + body_length([next | rest])
end
