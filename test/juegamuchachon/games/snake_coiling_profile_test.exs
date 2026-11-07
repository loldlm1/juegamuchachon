defmodule Juegamuchachon.Games.SnakeCoilingProfileTest do
  use Juegamuchachon.DataCase, async: false

  alias Juegamuchachon.Games.{
    Contracts,
    Integration,
    Snake,
    SnakeSteering,
    SnakeCoilingProfile,
    SnakeImpulsoProfile,
    SnakeSteeringProfile
  }

  alias Juegamuchachon.Rooms.Room

  test "immutable candidate changes only selected turning identity and curve, preserving 500ms and every financial condition" do
    for seconds <- [30, 300], n <- 2..12 do
      attrs = %{duration_seconds: seconds, max_players: n}
      assert {:ok, q} = SnakeCoilingProfile.quote(attrs)
      assert {:ok, c} = Contracts.freeze(q)
      assert Integration.adapter(c) == {:ok, Juegamuchachon.Games.SnakeBoost}
      assert SnakeCoilingProfile.valid_contract?(c)
      assert {:ok, old_q} = SnakeImpulsoProfile.quote(attrs)
      assert {:ok, old} = Contracts.freeze(old_q)

      changed =
        ~w(game_release rules_version adapter movement_version turn_radius_length_divisor turn_radius_arena_divisor)

      assert Map.drop(c, changed) == Map.drop(old, changed)
      for key <- changed, do: refute(SnakeCoilingProfile.valid_contract?(Map.put(c, key, nil)))
      assert {:ok, row} = Repo.insert(struct(Room, q), mode: :savepoint)
      assert Contracts.valid?(c, row)

      for invalid <- [
            Map.put(q, :game_release, "0.3.0"),
            Map.put(q, :rules_version, old_q.rules_version)
          ] do
        cs =
          struct(Room, invalid)
          |> Ecto.Changeset.change()
          |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

        assert {:error, _} = Repo.insert(cs, mode: :savepoint)
      end

      outcome = %{
        "version" => 1,
        "rules_version" => q.rules_version,
        "payout_version" => "snake-adaptive-v1",
        "elapsed_ms" => seconds * 1000,
        "players" => Enum.map(1..n, &%{"user_id" => &1, "score" => 0, "rank" => 1})
      }

      assert :ok = Contracts.validate_outcome(outcome, c, Enum.to_list(1..n))

      assert {:error, :invalid_outcome} =
               Contracts.validate_outcome(
                 Map.put(outcome, "elapsed_ms", seconds * 1000 - 1),
                 c,
                 Enum.to_list(1..n)
               )

      assert SnakeCoilingProfile.schedule(c, n) == SnakeImpulsoProfile.schedule(old, n)
      assert SnakeCoilingProfile.receipt_version(c) == SnakeImpulsoProfile.receipt_version(old)
    end

    refute SnakeCoilingProfile.valid_contract?(nil)
    refute SnakeCoilingProfile.valid_contract?(%{})
    assert {:error, :unsupported_contract} = SnakeCoilingProfile.freeze(%{})
    assert {:error, :invalid_outcome} = SnakeCoilingProfile.validate_outcome(nil, %{}, [])
    assert {:error, :invalid_outcome} = SnakeCoilingProfile.validate_outcome(%{}, %{}, [])
  end

  test "small, medium, long and capped radii retain the speed cap across supported rosters" do
    for n <- [2, 6, 12] do
      {:ok, q} = SnakeCoilingProfile.quote(%{max_players: n})
      {:ok, c} = Contracts.freeze(q)
      scaled = Snake.init(Enum.to_list(1..n), c, 0).contract

      for score <- [0, 20, 40, 120, (20 + 300) * n] do
        r = min(400 * :math.sqrt(n / 2) / 10, 30 + score / 16)
        assert_in_delta SnakeSteering.radius(scaled, score), r, 1.0e-12

        for speed <- [90, 150],
            do:
              assert_in_delta(
                SnakeSteering.turn_per_step(scaled, score, speed),
                min(0.15, speed * 0.05 / r),
                1.0e-12
              )
      end
    end

    for profile <- [SnakeSteeringProfile, SnakeImpulsoProfile] do
      {:ok, q} = profile.quote()
      {:ok, c} = Contracts.freeze(q)
      assert c["movement_version"] == "size-aware-radius-v1"
      assert SnakeSteering.radius(c, 40) == 50
      assert c["turn_radius_arena_divisor"] == 4
      assert c["turn_radius_length_divisor"] == 8
    end
  end
end
