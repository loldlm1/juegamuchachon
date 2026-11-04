defmodule Juegamuchachon.Games.SnakeSteeringTest do
  use ExUnit.Case, async: true

  alias Juegamuchachon.Games.{
    Contracts,
    Integration,
    Snake,
    SnakeConfiguredProfile,
    SnakeContact,
    SnakeSteering,
    SnakeSteeringProfile
  }

  test "new steering offers have an exact independent release without rewriting saved contact rules" do
    assert {:ok, q} = SnakeSteeringProfile.quote(%{duration_seconds: 30})
    assert {q.game_release, q.rules_version} == {"0.2.0", "snake-configured-steering-rules-v1"}
    assert {:ok, c} = Contracts.freeze(q)
    assert c["adapter"] == "snake-configured-steering-v1"
    assert c["camera"] == "own-follow-520"
    assert c["movement_version"] == "size-aware-radius-v1"
    assert c["duration_ms"] == 30_000
    assert Contracts.valid?(c, q)
    assert Integration.adapter(c) == {:ok, Juegamuchachon.Games.SnakeBoost}

    for key <-
          ~w(game_release rules_version duration_ms camera movement_version turn_radius_base turn_radius_length_divisor turn_radius_arena_divisor) do
      refute SnakeSteeringProfile.valid_contract?(Map.put(c, key, nil))
    end

    {:ok, old_q} = SnakeConfiguredProfile.quote(%{duration_seconds: 30})
    {:ok, old} = Contracts.freeze(old_q)
    assert old_q.game_release == "0.1.0"
    assert old["adapter"] == "snake-configured-contact-v1"
    assert old["camera"] == "own-follow-880"
    refute Map.has_key?(old, "movement_version")
    assert Contracts.valid?(old, old_q)
    refute Contracts.valid?(c, old_q)
    refute Contracts.valid?(old, q)
  end

  test "steering preserves all participant-count prizes, precision and finite outcomes" do
    for seconds <- [30, 60, 300], fee <- [0, 1500, 1550, 9999] do
      {:ok, q} = SnakeSteeringProfile.quote(%{duration_seconds: seconds, fee_basis_points: fee})
      {:ok, c} = Contracts.freeze(q)

      {:ok, old_q} =
        SnakeConfiguredProfile.quote(%{duration_seconds: seconds, fee_basis_points: fee})

      {:ok, old} = Contracts.freeze(old_q)

      for n <- 2..12 do
        assert SnakeSteeringProfile.schedule(c, n) == SnakeConfiguredProfile.schedule(old, n)
        ids = Enum.to_list(1..n)

        outcome = %{
          "version" => 1,
          "elapsed_ms" => seconds * 1000,
          "rules_version" => q.rules_version,
          "payout_version" => "snake-adaptive-v1",
          "players" => Enum.map(ids, &%{"user_id" => &1, "rank" => 1, "score" => 0})
        }

        assert :ok = Contracts.validate_outcome(outcome, c, ids)

        assert {:error, :invalid_outcome} =
                 Contracts.validate_outcome(
                   Map.put(outcome, "elapsed_ms", seconds * 1000 - 1),
                   c,
                   ids
                 )
      end
    end
  end

  test "the saved legacy turn repeats a tight ring and remains unchanged" do
    state = prepared(SnakeConfiguredProfile, 100)
    assert_in_delta turn_once(state).players[1].angle, 0.15, 1.0e-12
    after_lap = turn_ticks(state, 42)
    assert distance(state.players[1], after_lap.players[1]) < 1
    assert after_lap.players[1].deaths == 0
  end

  test "size-aware turning excludes that tight repeated lap while allowing harmless own-body crossing" do
    state = prepared(SnakeSteeringProfile, 100)
    after_lap = turn_ticks(state, 42)
    assert distance(state.players[1], after_lap.players[1]) > 100
    assert after_lap.players[1].deaths == 0
    assert after_lap.players[1].score == 100

    p = %{
      state.players[1]
      | x: -20.0,
        y: 0.0,
        body: [{-20.0, 0.0}, {-22.0, 0.0}, {0.0, -20.0}, {0.0, 20.0}]
    }

    assert SnakeContact.collisions(%{1 => p}, %{1 => %{p | x: 20.0}}, state.contract, 50_000) ==
             MapSet.new()
  end

  test "small, medium and maximum snakes turn progressively wider within the arena-relative cap" do
    for {score, expected} <- [{0, 30.0}, {36, 48.0}, {100, 80.0}, {638, 100.0}] do
      state = prepared(SnakeSteeringProfile, score)
      assert_in_delta SnakeSteering.radius(state.contract, score), expected, 1.0e-12
      assert_in_delta turn_once(state).players[1].angle, 4.5 / expected, 1.0e-12
    end

    {:ok, q} = SnakeSteeringProfile.quote()
    {:ok, c} = Contracts.freeze(q)
    state = Snake.init(Enum.to_list(1..12), c, 0)

    assert_in_delta SnakeSteering.radius(state.contract, 3840),
                    state.contract["arena_radius"] / 4,
                    1.0e-12

    assert 48 + 4 * 3840 > 2 * :math.pi() * SnakeSteering.radius(state.contract, 3840)
  end

  test "boost still prepays earned mass and cannot tighten the selected radius" do
    state = prepared(SnakeSteeringProfile, 100)
    boosted = turn_once(state, true).players[1]
    assert boosted.boosting
    assert boosted.score == 99
    assert boosted.boost_credit_ms == 200
    assert_in_delta boosted.angle, 7.5 / 79.5, 1.0e-12
    assert_in_delta distance(state.players[1], boosted), 7.5, 1.0e-12
  end

  test "maximum duel steering remains usable near a boundary without automatic direction or a new collision rule" do
    state = prepared(SnakeSteeringProfile, 600)

    p = %{
      state.players[1]
      | x: 200.0,
        y: -100.0,
        body: Enum.map(state.players[1].body, fn {x, y} -> {x, y - 100} end)
    }

    state = put_in(state.players[1], p)
    turned = turn_ticks(state, 70)
    assert turned.players[1].deaths == 0
    assert turned.players[1].angle < -3.0
    assert distance(%{x: 0, y: 0}, turned.players[1]) < 392
  end

  test "late collision retention and protected return keep their existing mass and boost rules" do
    state = prepared(SnakeSteeringProfile, 101)

    p = %{
      state.players[1]
      | x: 391.0,
        y: 0.0,
        angle: 0.0,
        target: 0.0,
        body: [{391.0, 0.0}, {343.0, 0.0}]
    }

    state = %{state | players: Map.put(state.players, 1, p), tick: 4799, elapsed_ms: 239_950}
    returned = Snake.tick(state, 240_000)
    p = returned.players[1]

    assert {p.score, p.deaths, p.last_loss, p.last_drop, p.protected_until_ms} ==
             {60, 1, 41, 20, 242_000}

    assert Enum.any?(returned.food, &(&1.kind == :collision and &1.value == 20))
    heading = p.angle + :math.pi() / 2
    angle = :math.atan2(:math.sin(heading), :math.cos(heading))

    protected =
      returned |> Snake.input(1, %{angle: angle, boost: true}, 240_000) |> Snake.tick(240_050)

    assert protected.players[1].score == 60
    refute protected.players[1].boosting

    change =
      :math.atan2(
        :math.sin(protected.players[1].angle - p.angle),
        :math.cos(protected.players[1].angle - p.angle)
      )

    assert_in_delta change, 4.5 / 60, 1.0e-12
  end

  test "steering profiles reject unknown fields, malformed durations and unsupported outcomes" do
    for value <- [nil, [], %{duration_seconds: 29}, %{duration_seconds: 301}, %{winner: 1}] do
      assert {:error, :infeasible_profile} = SnakeSteeringProfile.quote(value)
    end

    refute SnakeSteeringProfile.valid_contract?(nil)
    assert {:error, :unsupported_contract} = SnakeSteeringProfile.freeze(%{})
    assert {:error, :invalid_outcome} = SnakeSteeringProfile.validate_outcome(nil, %{}, [])

    assert {:error, :invalid_outcome} =
             SnakeSteeringProfile.validate_outcome(
               %{"rules_version" => "snake-configured-contact-rules-v1"},
               %{},
               [1, 2]
             )
  end

  defp prepared(profile, score) do
    {:ok, q} = profile.quote()
    {:ok, c} = Contracts.freeze(q)
    state = Snake.init([1, 2], c, 0)

    p = %{
      state.players[1]
      | x: 200.0,
        y: 0.0,
        angle: 0.0,
        target: 0.0,
        score: score,
        body: [{200.0, 0.0}, {152.0, 0.0}]
    }

    other = %{
      state.players[2]
      | x: -200.0,
        y: -200.0,
        angle: 0.0,
        target: 0.0,
        body: [{-200.0, -200.0}, {-248.0, -200.0}]
    }

    elapsed = max(50_000, ceil((score - 40) / 2) * 1000)
    introduced = min(score + 40, 40 + div(elapsed, 1000) * 2)

    food =
      for i <- Enum.take(1..40, introduced - score),
          do: %{id: i, x: -300.0 + i * 2, y: -100.0, kind: :natural, value: 1}

    %{
      state
      | players: %{1 => p, 2 => other},
        food: food,
        natural_introduced: introduced,
        elapsed_ms: elapsed,
        tick: div(elapsed, 50),
        next_food: 41
    }
  end

  defp turn_once(state, boost \\ false) do
    heading = state.players[1].angle + :math.pi() / 2
    angle = :math.atan2(:math.sin(heading), :math.cos(heading))

    state
    |> Snake.input(1, %{angle: angle, boost: boost}, state.tick * 50)
    |> Snake.tick((state.tick + 1) * 50)
  end

  defp turn_ticks(state, count), do: Enum.reduce(1..count, state, fn _, s -> turn_once(s) end)
  defp distance(a, b), do: :math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
end
