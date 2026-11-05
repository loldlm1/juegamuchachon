defmodule Juegamuchachon.Games.SnakeContactTest do
  use ExUnit.Case, async: true

  alias Juegamuchachon.Games.{
    Contracts,
    Integration,
    Snake,
    SnakeComebackProfile,
    SnakeContactProfile,
    SnakeContact
  }

  test "explicit immutable contact reader preserves all previous mechanics" do
    {:ok, q} = SnakeContactProfile.quote()
    {:ok, c} = Contracts.freeze(q)
    assert c["adapter"] == "snake-contact-v1"
    assert c["game_release"] == "0.1.0"
    assert c["contact_version"] == "swept-head-body-v1"
    assert Contracts.valid?(c, q)
    assert Integration.adapter(c) == {:ok, Juegamuchachon.Games.SnakeBoost}

    for key <- [
          "contact_radius",
          "head_contact_radius",
          "contact_version",
          "protection_ms",
          "duration_ms"
        ] do
      refute Contracts.valid?(Map.put(c, key, 0), q)
    end

    {:ok, old_q} = SnakeComebackProfile.quote()
    {:ok, old} = Contracts.freeze(old_q)
    refute old["contact_version"]
    assert Contracts.valid?(old, old_q)
    refute Contracts.valid?(c, old_q)

    assert Enum.all?(
             Snake.init([1, 2], old, 0) |> Snake.tick(1600) |> Map.fetch!(:players),
             fn {_, p} -> p.deaths == 0 end
           )

    assert Enum.all?(Snake.init([1, 2], c, 0) |> Snake.tick(1600) |> Map.fetch!(:players), fn {_,
                                                                                               p} ->
             p.deaths == 1
           end)

    for attrs <- [nil, %{score: 9}, %{contact_radius: 0}, %{duration_ms: 1000}] do
      assert {:error, :infeasible_profile} = SnakeContactProfile.quote(attrs)
    end

    assert {:error, :unsupported_contract} = Integration.adapter(Map.put(c, "contact_radius", 0))
    assert SnakeContactProfile.valid_contract?(c)
    refute SnakeContactProfile.valid_contract?(%{})
    refute SnakeContactProfile.valid_contract?(nil)
    refute SnakeContactProfile.validate_outcome(%{}, c, [1, 2]) == :ok
    assert {:error, :invalid_outcome} = SnakeContactProfile.validate_outcome(nil, c, [1, 2])
  end

  test "self crossings are harmless while a swept head hits another persistent body" do
    {state, c} = state()
    p = positioned(state.players[1], -20, 0, [{-20, 0}, {-22, 0}, {0, -20}, {0, 20}])
    q = %{positioned(state.players[2], 0, 100, [{0, 100}, {0, -20}, {0, 20}]) | score: 100}
    moved = %{1 => %{p | x: 20.0}, 2 => q}
    assert SnakeContact.collisions(%{1 => p, 2 => q}, moved, c, 0) == MapSet.new([1])
    assert SnakeContact.collisions(%{1 => p}, %{1 => %{p | x: 20.0}}, c, 0) == MapSet.new()
  end

  test "opposite boosted head sweeps cross between separated endpoints without account-order priority" do
    {state, c} = state()
    p = positioned(state.players[1], -3.75, 0, [{-3.75, 0}, {-8.25, 0}])
    q = positioned(state.players[2], 3.75, 15.5, [{3.75, 15.5}, {8.25, 15.5}])
    moved = %{1 => %{p | x: 3.75}, 2 => %{q | x: -3.75}}

    for ids <- [[1, 2], [2, 1]] do
      before = Map.new(ids, &{&1, %{1 => p, 2 => q}[&1]})
      assert SnakeContact.collisions(before, moved, c, 0) == MapSet.new([1, 2])
    end
  end

  test "ordinary and boosted tangential sweeps hit a persistent tail between clear endpoints" do
    {state, c} = state()

    for {step, y} <- [{4.5, 13.9}, {7.5, 13.6}] do
      p = positioned(state.players[1], -step / 2, y, [{-step / 2, y}, {-step / 2 - 4.5, y}])
      q = positioned(state.players[2], 0, -40, [{0, -40}, {0, 0}])
      assert :math.sqrt((step / 2) ** 2 + y * y) > c["contact_radius"]
      moved = %{1 => %{p | x: step / 2}, 2 => %{q | y: -44.5}}
      assert SnakeContact.collisions(%{1 => p, 2 => q}, moved, c, 0) == MapSet.new([1])
    end
  end

  test "perpendicular simultaneous head sweeps have no size priority" do
    {state, c} = state()
    p = positioned(state.players[1], -20, 0, [{-20, 0}, {-22, 0}])
    q = positioned(state.players[2], 0, -20, [{0, -20}, {0, -22}])
    moved = %{1 => %{p | x: 20.0}, 2 => %{q | y: 20.0, score: 100}}
    assert SnakeContact.collisions(%{1 => p, 2 => q}, moved, c, 0) == MapSet.new([1, 2])
  end

  test "a future trail does not kill an earlier passer, but an already created trail does" do
    {state, c} = state()
    # Zero clearance isolates temporal ordering independently of the production16-unit tube.
    c = c |> Map.put("contact_radius", 0.001) |> Map.put("head_contact_radius", 0.001)
    p = positioned(state.players[1], -1, 0, [{-1, 0}, {-2, 0}])
    q = positioned(state.players[2], 0, -9, [{0, -9}, {0, -10}])
    moved = %{1 => %{p | x: 9.0}, 2 => %{q | y: 1.0}}
    assert SnakeContact.collisions(%{1 => p, 2 => q}, moved, c, 0) == MapSet.new([2])
  end

  test "retracting tail occupancy follows its actual lifetime rather than the entire swept box" do
    {state, c} = state()
    c = c |> Map.put("contact_radius", 0.001) |> Map.put("head_contact_radius", 0.001)
    p = positioned(state.players[1], -1, -40, [{-1, -40}, {-2, -40}])
    q = positioned(state.players[2], 0, 0, [{0, 0}, {0, -48}])
    moved = %{1 => %{p | x: 9.0}, 2 => %{q | y: 20.0}}
    # Tail at s40 remains until t.4; the first head crosses at t.1.
    assert SnakeContact.collisions(%{1 => p, 2 => q}, moved, c, 0) == MapSet.new([1])
    late = %{p | x: -9.0}

    assert SnakeContact.collisions(%{1 => late, 2 => q}, %{moved | 1 => %{late | x: 1.0}}, c, 0) ==
             MapSet.new()
  end

  test "protected opponents and heads are harmless in both directions, including final protected interval" do
    {state, c} = state()
    p = positioned(state.players[1], -4, 0, [{-4, 0}, {-10, 0}])
    q = positioned(state.players[2], 4, 0, [{4, 0}, {10, 0}])

    for protected <- [1, 2] do
      before = Map.update!(%{1 => p, 2 => q}, protected, &%{&1 | protected_until_ms: 2000})
      moved = %{1 => %{before[1] | x: 4.0}, 2 => %{before[2] | x: -4.0}}
      assert SnakeContact.collisions(before, moved, c, 1950) == MapSet.new()
      assert SnakeContact.collisions(before, moved, c, 2000) == MapSet.new([1, 2])
    end
  end

  test "visible body radius6 and head radius8 determine contact and near-miss boundaries" do
    {state, c} = state()
    q = %{positioned(state.players[2], 0, 100, [{0, 100}, {0, -20}, {0, 20}]) | score: 100}

    for {x, hit} <- [{13.99, true}, {14.01, false}] do
      p = positioned(state.players[1], x, 0, [{x, 0}, {x + 1, 0}])

      assert MapSet.member?(
               SnakeContact.collisions(%{1 => p, 2 => q}, %{1 => p, 2 => q}, c, 0),
               1
             ) == hit
    end

    for {x, hit} <- [{15.99, true}, {16.01, false}] do
      p = positioned(state.players[1], 0, 0, [{0, 0}, {-1, 0}])
      q = positioned(state.players[2], x, 0, [{x, 0}, {x + 1, 0}])

      assert MapSet.member?(
               SnakeContact.collisions(%{1 => p, 2 => q}, %{1 => p, 2 => q}, c, 0),
               1
             ) == hit
    end
  end

  test "boundary plus rival head and body causes exactly one loss and bundle before food at the deadline" do
    {state, c} = state()
    p = positioned(state.players[1], 391, 0, [{391, 0}, {386, 0}])
    q = positioned(state.players[2], 389, 0, [{389, 0}, {384, 0}])
    p = %{p | score: 9, angle: 0.0, target: 0.0}
    q = %{q | score: 9, angle: 0.0, target: 0.0}

    state = %{
      state
      | players: %{1 => p, 2 => q},
        tick: 5999,
        elapsed_ms: 299_950,
        food: [%{id: 1, x: 395.0, y: 0.0, kind: :natural, value: 1}],
        next_food: 2,
        natural_introduced: 19
    }

    final = Snake.tick(state, c["duration_ms"])

    assert Enum.all?(final.players, fn {_, p} ->
             p.deaths == 1 && p.score == 6 && p.last_loss == 3 && p.last_drop == 1
           end)

    assert Enum.count(final.food, &(&1.kind == :collision)) == 2
    assert Enum.any?(final.food, &(&1.id == 1))
    assert Snake.finished?(final)
    assert Snake.tick(final, 400_000) == final
  end

  test "an already mutually colliding actor remains a body hazard in the same atomic update" do
    {state, c} = state()
    one = positioned(state.players[1], 0, 0, for(i <- 0..11, do: {-min(i * 4.5, 48), 0.0}))
    two = positioned(state.players[2], 10, 0, [{10.0, 0.0}, {14.5, 0.0}])
    three = positioned(state.players[1], -20, 16, [{-20.0, 16.0}, {-20.0, 20.5}])
    before = %{1 => one, 2 => two, 3 => three}
    moved = %{1 => %{one | x: 4.5}, 2 => %{two | x: 5.5}, 3 => %{three | y: 11.5}}
    assert SnakeContact.collisions(before, moved, c, 0) == MapSet.new([1, 2, 3])
  end

  test "simultaneous protected expiry relocates mutually safely once and does not extend immunity" do
    {state, c} = state()

    players =
      Map.new(state.players, fn {id, p} ->
        {id,
         %{
           p
           | x: 0.0,
             y: 0.0,
             angle: 0.0,
             target: 0.0,
             body: [{0.0, 0.0}, {-4.5, 0.0}],
             protected_until_ms: 2000
         }}
      end)

    state = %{state | players: players, tick: 39, elapsed_ms: 1950}
    expired = Snake.tick(state, 2000)

    for {id, p} <- expired.players do
      assert p.protected_until_ms == 2000
      assert p.deaths == 0
      others = for {other, q} <- expired.players, other != id, do: q
      assert Juegamuchachon.Games.SnakeComeback.safe?(p, others, c)
    end

    assert Enum.all?(Snake.tick(expired, 2050).players, fn {_, p} -> p.deaths == 0 end)
  end

  test "an exact-origin contact drops valid food without dividing by a boundary projection distance" do
    {state, _c} = state()

    players =
      Map.new(state.players, fn {id, p} ->
        x = if id == 1, do: -4.5, else: 4.5
        angle = if id == 1, do: 0.0, else: :math.pi()

        {id,
         %{
           p
           | x: x,
             y: 0.0,
             angle: angle,
             target: angle,
             score: 9,
             body: [{x, 0.0}, {x - :math.cos(angle) * 4.5, 0.0}]
         }}
      end)

    state = %{state | players: players, food: [], natural_introduced: 18}
    lost = Snake.tick(state, 50)
    assert Enum.all?(lost.players, fn {_, p} -> p.deaths == 1 && p.last_drop == 4 end)
    assert Enum.all?(lost.food, &(&1.value == 4 && abs(&1.x) < 0.001 && abs(&1.y) < 0.001))
  end

  test "supply-bounded dense curved trails have finite indexed contact work and disclose local cost" do
    {:ok, q} = SnakeContactProfile.quote()
    {:ok, c} = Contracts.freeze(q)
    state = Snake.init(Enum.to_list(1..12), c, 0)
    r = 30.1
    delta = 2 * :math.asin(4.5 / (2 * r))
    center = (r + 14.3) / :math.sqrt(2)

    body =
      for i <- 0..ceil(1328 / 4.5) do
        angle = -min(i * 4.5, 1328) / 4.5 * delta
        {center + r * :math.cos(angle), center + r * :math.sin(angle)}
      end

    players =
      Map.new(state.players, fn {id, p} ->
        if id == 1 do
          {id, %{p | x: 0.0, y: 0.0, score: 320, body: [{0.0, 0.0}, {-4.5, 0.0}]}}
        else
          [{x, y} | _] = body
          {id, %{p | x: x, y: y, score: 320, body: body}}
        end
      end)

    # Synthetic dense geometry supplements genuine public routes; the aggregate
    # held mass3840 respects the maximum issuance, with no extra food value.
    {cost, hits} =
      :timer.tc(fn -> SnakeContact.collisions(players, players, state.contract, 299_950) end)

    refute MapSet.member?(hits, 1)
    assert MapSet.size(hits) == 11
    points = Enum.sum(for {_, p} <- players, do: length(p.body))
    assert points <= 3582

    IO.puts(
      "CONTACT_DENSE_GEOMETRY:" <>
        Jason.encode!(%{players: 12, held_mass: 3840, body_points: points, contact_us: cost})
    )
  end

  defp state do
    {:ok, q} = SnakeContactProfile.quote()
    {:ok, c} = Contracts.freeze(q)
    {Snake.init([1, 2], c, 0), c}
  end

  defp positioned(p, x, y, body), do: %{p | x: x * 1.0, y: y * 1.0, body: body}
end
