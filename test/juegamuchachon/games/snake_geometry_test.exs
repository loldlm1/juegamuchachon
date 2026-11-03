defmodule Juegamuchachon.Games.SnakeGeometryTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.{Contracts, Snake, SnakePreview, SnakeProfile}

  test "immutable saved tuning rejects unsupported economics, release and runtime labels" do
    room = SnakePreview.quote()
    {:ok, contract} = SnakeProfile.freeze(room)
    assert Contracts.valid?(contract, room)

    for {key, value} <- [
          {:entry_minor, 1000},
          {:fee_basis_points, 1000},
          {:game_release, "0.1.1"},
          {:max_players, 3}
        ] do
      assert {:error, :unsupported_contract} = Contracts.freeze(Map.put(room, key, value))
    end

    for {key, value} <- [
          {"duration_ms", 10_000},
          {"adapter", "Elixir.System"},
          {"payout_version", "winner"},
          {"speed_per_second", 9999}
        ] do
      refute Contracts.valid?(Map.put(contract, key, value), room)

      assert {:error, :invalid_outcome} =
               Contracts.validate_outcome(%{}, Map.put(contract, key, value), [1, 2])
    end
  end

  test "finite input angles cannot choose mass or replace fixture command vocabulary" do
    for angle <- [-:math.pi(), 0, :math.pi()] do
      assert {:ok, _} = Snake.validate_input(%{"seq" => 1, "angle" => angle})
    end

    for command <- [
          %{"seq" => 1, "angle" => 4},
          %{"seq" => 1, "angle" => "0"},
          %{"seq" => 1, "action" => "right"},
          %{"seq" => 1, "angle" => 0, "score" => 500},
          nil,
          []
        ] do
      assert {:error, :invalid_input} = Snake.validate_input(command)
    end
  end

  test "ordinary speed and turn limit are independent of body size; delayed time is finite" do
    {:ok, contract} = SnakeProfile.freeze(SnakePreview.quote())
    state = Snake.init([1, 2], contract, 0)
    # Supplemental synthetic maximal-body geometry, never outcome/settlement evidence.
    # Keep food away from both paths so this isolates speed and body bounds.
    state = %{state | food: for(i <- 1..40, do: %{id: i, x: i * 2.0 - 40, y: 300.0})}
    state = put_in(state.players[2].score, 640)
    state = Snake.input(state, 1, :math.pi(), 0)
    advanced = Snake.tick(state, 50)
    a = advanced.players[1]
    b = advanced.players[2]
    assert_in_delta distance(state.players[1], a), 4.5, 0.000001
    assert_in_delta distance(state.players[2], b), 4.5, 0.000001
    assert_in_delta a.angle, 0.15, 0.000001
    assert_in_delta body_length(a.body), 48, 0.000001
    assert body_length(b.body) <= 48 + 640 * 4
    terminal = Snake.tick(advanced, 999_999)
    assert Snake.finished?(terminal)
    assert terminal.elapsed_ms == 300_000
    assert terminal.tick == 6000
    assert Snake.tick(terminal, 9_999_999) == terminal
    assert length(terminal.players[2].body) <= 582
    assert byte_size(Jason.encode!(Snake.snapshot(terminal))) < 100_000
    assert Enum.all?(terminal.food, fn food -> food.x * food.x + food.y * food.y <= 397 * 397 end)
    assert terminal.natural_introduced <= 640
  end

  test "saved outcome validates tied ranks, total mass and complete roster" do
    {:ok, contract} = SnakeProfile.freeze(SnakePreview.quote())
    outcome = Snake.init([1, 2], contract, 0) |> Snake.tick(300_000) |> Snake.outcome()
    assert :ok = Contracts.validate_outcome(outcome, contract, [1, 2])

    for scores <- [[{1, 641}, {2, 0}], [{1, 400}, {2, 400}], [{1, -1}, {2, 0}], [{1, 0}, {1, 0}]] do
      bad = Map.put(outcome, "players", SnakeProfile.ranked(scores))
      assert {:error, :invalid_outcome} = Contracts.validate_outcome(bad, contract, [1, 2])
    end

    equal =
      Map.put(outcome, "players", [
        %{"user_id" => 1, "score" => 0, "rank" => 1},
        %{"user_id" => 2, "score" => 0, "rank" => 2}
      ])

    assert {:error, :invalid_outcome} = Contracts.validate_outcome(equal, contract, [1, 2])
  end

  defp distance(a, b), do: :math.sqrt(:math.pow(a.x - b.x, 2) + :math.pow(a.y - b.y, 2))
  defp body_length([_]), do: 0

  defp body_length([{x, y}, {a, b} = next | rest]),
    do: :math.sqrt(:math.pow(x - a, 2) + :math.pow(y - b, 2)) + body_length([next | rest])
end
