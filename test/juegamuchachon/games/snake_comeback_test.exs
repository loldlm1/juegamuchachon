defmodule Juegamuchachon.Games.SnakeComebackTest do
  use ExUnit.Case, async: true

  alias Juegamuchachon.Games.{
    Contracts,
    Integration,
    Snake,
    SnakeAdaptiveProfile,
    SnakeComeback,
    SnakeComebackProfile,
    SnakePreview,
    SnakeProfile
  }

  test "exact relative checkpoints, interpolation neighbors, floor, odd, zero and repeated mass" do
    for duration <- [1000, 300_000, 600_000] do
      for {fraction, expected} <- [{0, 0}, {20, 0}, {40, 20}, {60, 40}, {80, 60}, {100, 70}] do
        assert SnakeComeback.retained(100, div(duration * fraction, 100), duration) == expected
      end

      assert SnakeComeback.retained(999, div(duration, 5), duration) == 0
      assert SnakeComeback.retained(999, div(duration, 5) + 1, duration) == div(999, duration)
      assert SnakeComeback.retained(100, div(duration * 3, 10), duration) == 10
      assert SnakeComeback.retained(100, div(duration * 9, 10), duration) == 65
      assert SnakeComeback.retained(9, div(duration, 2), duration) == 2
      assert SnakeComeback.retained(2, div(duration, 2), duration) == 0
      assert SnakeComeback.retained(0, duration, duration) == 0
      assert SnakeComeback.retained(9, duration, duration) == 6

      for {percent, base, left, right} <- [
            {20, 0, 0, 10},
            {40, 2, 10, 10},
            {60, 4, 10, 10},
            {80, 6, 10, 5}
          ] do
        time = div(duration * percent, 100)
        assert SnakeComeback.retained(10 * duration, time - 1, duration) == base * duration - left

        assert SnakeComeback.retained(10 * duration, time + 1, duration) ==
                 base * duration + right
      end

      assert SnakeComeback.retained(10 * duration, duration - 1, duration) == 7 * duration - 5
    end
  end

  test "new immutable variant preserves old contracts and rejects mass/time/protection changes" do
    {:ok, q} = SnakeComebackProfile.quote()
    {:ok, c} = Contracts.freeze(q)
    assert c["game_release"] == "0.1.0"
    assert {:ok, Juegamuchachon.Games.SnakeBoost} = Integration.adapter(c)
    assert Contracts.valid?(c, q)

    for {key, value} <- [
          {"protection_ms", 4000},
          {"return_grid_step", 1},
          {"duration_ms", 1000},
          {"boost_cost_mass", 0}
        ] do
      refute Contracts.valid?(Map.put(c, key, value), q)
    end

    for quote <- [SnakePreview.quote(), elem(SnakeAdaptiveProfile.quote(), 1)] do
      {:ok, old} = Contracts.freeze(quote)
      assert Contracts.valid?(old, quote)
      refute old["collision_version"]

      assert Snake.init([1, 2], old, 0)
             |> Snake.tick(10_000)
             |> Snake.snapshot()
             |> Map.get("players")
             |> Enum.all?(&(not Map.has_key?(&1, "protected_ms")))
    end

    {:ok, legacy} = SnakeProfile.freeze(SnakePreview.quote())
    refute Contracts.valid?(c, SnakePreview.quote())
    assert Integration.adapter(legacy) == {:ok, Snake}
  end

  test "all roster counts restore maximum legitimate retained mass with exact in-bounds safe geometry" do
    {:ok, q} = SnakeComebackProfile.quote()
    {:ok, c} = Contracts.freeze(q)

    for n <- 2..12 do
      state = Snake.init(Enum.to_list(1..n), c, 0)
      mass = SnakeComeback.retained(320 * n, 300_000, 300_000)
      p = %{state.players[1] | score: mass}
      # Head discs can surround a small component; remaining bodies share the
      # rest of the supply. Synthetic geometry supplements public earned-mass journeys.
      others =
        for i <- 1..(n - 1) do
          phi = 2 * :math.pi() * i / (n - 1)
          x = 120 * :math.cos(phi)
          y = 120 * :math.sin(phi)

          %{
            state.players[i + 1]
            | x: x,
              y: y,
              body: for(j <- 0..11, do: {x - min(j * 4.5, 48), y})
          }
        end

      returned = SnakeComeback.place(p, others, state.contract)
      assert SnakeComeback.safe?(returned, others, state.contract)
      assert_in_delta length_of(returned.body), 48 + mass * 4, 0.00001
      assert length(returned.body) <= ceil((48 + mass * 4) / 4.5) + 2
      # DFS traverses an edge at most twice; visible occupied length remains
      # proportional to mass instead of folding it repeatedly into one dot.
      assert length(Enum.uniq(returned.body)) >= div(length(returned.body), 2)

      assert Enum.all?(Enum.zip(returned.body, tl(returned.body)), fn {a, b} ->
               distance(a, b) <= 4.500001
             end)

      assert returned.score == mass
    end
  end

  test "supply and grid geometry guarantee a head-clear main component with enough exact body route" do
    for n <- 2..12 do
      radius = 400 * :math.sqrt(n / 2)
      width = 2 * floor((radius / :math.sqrt(2) - 9) / 18) + 1
      cells = width * width
      body_radius = 18 + 18 / :math.sqrt(2)
      head_radius = 34 + 18 / :math.sqrt(2)
      other_length = 48 * (n - 1) + 4 * 320 * n

      body_excluded =
        ceil((2 * body_radius * other_length + :math.pi() * body_radius ** 2 * (n - 1)) / 324)

      cluster_boxes = ceil(2 * head_radius ** 2 * n ** 2 / 324)
      assert 2 * head_radius * (n - 1) < width * 18
      assert cells - body_excluded - cluster_boxes > 0
      max_length = 48 + 4 * SnakeComeback.retained(320 * n, 300_000, 300_000)
      assert 2 * (cells - cluster_boxes - 1) * 18 >= max_length
    end
  end

  test "protected actors cannot collect or lose, expiry relocates safely once without extending immunity" do
    {state, c} = state()
    p = %{state.players[1] | x: 391.0, y: 0.0, angle: 0.0, target: 0.0, protected_until_ms: 2000}

    state = %{
      state
      | players: Map.put(state.players, 1, p),
        food: [%{id: 1, x: 392.0, y: 0.0, kind: :natural, value: 1}]
    }

    advanced = Snake.tick(state, 50)
    assert advanced.players[1].score == 0
    assert advanced.players[1].deaths == 0
    assert advanced.players[1].protected_until_ms == 2000
    assert length(advanced.food) == 1
    assert SnakeComeback.safe?(advanced.players[1], [advanced.players[2]], c)
    # Force a protected overlap at the final interval, never an outcome.
    p = %{
      advanced.players[1]
      | x: advanced.players[2].x,
        y: advanced.players[2].y,
        body: advanced.players[2].body
    }

    state = %{advanced | tick: 39, elapsed_ms: 1950, players: Map.put(advanced.players, 1, p)}
    advanced = Snake.tick(state, 2000)
    assert advanced.players[1].protected_until_ms == 2000
    assert advanced.players[1].deaths == 0
    assert SnakeComeback.safe?(advanced.players[1], [advanced.players[2]], c)
  end

  test "simultaneously expiring protected returns become mutually safe without another immunity interval" do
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

    state = %{state | players: players, tick: 39, elapsed_ms: 1950, food: []}
    final = Snake.tick(state, 2000)
    assert SnakeComeback.safe?(final.players[1], [final.players[2]], c)
    assert SnakeComeback.safe?(final.players[2], [final.players[1]], c)

    assert Enum.all?(final.players, fn {_, p} ->
             p.protected_until_ms == 2000 and p.deaths == 0
           end)
  end

  test "deadline crossing loses before food, preserves spent boost and never runs a later return" do
    {state, _} = state()

    p = %{
      state.players[1]
      | x: 391.0,
        y: 0.0,
        angle: 0.0,
        target: 0.0,
        score: 9,
        boost: true,
        boost_until_ms: 300_000,
        boost_credit_ms: 0
    }

    state = %{
      state
      | tick: 5999,
        elapsed_ms: 299_950,
        players: Map.put(state.players, 1, p),
        food: [%{id: 1, x: 395.0, y: 0.0, kind: :natural, value: 1}],
        natural_introduced: 40
    }

    final = Snake.tick(state, 300_000)
    # pay one, then floor(8 * .7)
    assert final.players[1].score == 5
    assert final.players[1].last_loss == 3
    assert final.players[1].boost_credit_ms == 200
    assert Enum.any?(final.food, &(&1.id == 1))
    assert Enum.sum(for f <- final.food, f.kind == :collision, do: f.value) == 1
    # no post-deadline return
    assert final.players[1].x > 392
    assert Snake.tick(final, 900_000) == final
    assert Snake.finished?(final)
  end

  test "natural target ignores exact collision bundles and supply/state/messages remain bounded" do
    {state, _} = state(12)
    # Deliberately conservative stress above the reachable collision budget.
    # It checks no expiry/erasure, not attainability. The separate workload below
    # conserves natural + held + 2*collision <= introduced.
    food = for id <- 1..3600, do: %{id: id, x: 900.0, y: 0.0, kind: :collision, value: 1}

    state = %{
      state
      | food: food,
        next_food: 3601,
        tick: 5999,
        elapsed_ms: 299_950,
        natural_introduced: 3828
    }

    final = Snake.tick(state, 300_000)
    assert Enum.count(final.food, &(&1.kind == :collision)) == 3600
    assert Enum.count(final.food, &(&1.kind == :natural)) == 12
    assert final.natural_introduced == 3840
    assert length(final.food) <= 3840
    assert byte_size(Jason.encode!(Snake.snapshot(final))) < 600_000
    assert Enum.sum(Enum.map(final.food, & &1.value)) <= final.natural_introduced
  end

  test "a combined twelve-player workload preserves the exact collision and natural budgets" do
    {state, _} = state(12)
    collision = for id <- 1..1800, do: %{id: id, x: 900.0, y: 0.0, kind: :collision, value: 1}
    natural = for id <- 1801..2028, do: %{id: id, x: 901.0, y: 0.0, kind: :natural, value: 1}

    state = %{
      state
      | food: collision ++ natural,
        next_food: 2029,
        tick: 5999,
        elapsed_ms: 299_950,
        natural_introduced: 3828
    }

    final = Snake.tick(state, 300_000)
    assert Enum.count(final.food, &(&1.kind == :collision)) == 1800
    assert Enum.count(final.food, &(&1.kind == :natural)) == 240
    assert final.natural_introduced == 3840

    assert Enum.sum(
             Enum.map(final.food, fn f -> f.value * if(f.kind == :collision, do: 2, else: 1) end)
           ) == 3840

    assert byte_size(Jason.encode!(Snake.snapshot(final))) < 400_000
  end

  defp state(n \\ 2) do
    {:ok, q} = SnakeComebackProfile.quote()
    {:ok, c} = Contracts.freeze(q)
    state = Snake.init(Enum.to_list(1..n), c, 0)
    {state, state.contract}
  end

  defp length_of(body),
    do: body |> Enum.zip(tl(body)) |> Enum.map(fn {a, b} -> distance(a, b) end) |> Enum.sum()

  defp distance({x, y}, {a, b}), do: :math.sqrt((x - a) ** 2 + (y - b) ** 2)
end
