defmodule Juegamuchachon.Games.SnakeFeedbackProfileTest do
  use Juegamuchachon.DataCase, async: false

  alias Juegamuchachon.Games.{
    Contracts,
    Integration,
    Snake,
    SnakeComeback,
    SnakeFeedbackProfile,
    SnakeCoilingProfile
  }

  alias Juegamuchachon.Rooms.Room

  test "new immutable feedback release preserves all coiling, financial and offered conditions" do
    for seconds <- [30, 300], n <- 2..12 do
      attrs = %{duration_seconds: seconds, max_players: n}
      assert {:ok, q} = SnakeFeedbackProfile.quote(attrs)
      assert {:ok, c} = Contracts.freeze(q)
      assert c["game_release"] == "0.5.0"
      assert c["rules_version"] == "snake-configured-feedback-rules-v1"
      assert c["adapter"] == "snake-configured-feedback-v1"
      assert c["feedback_version"] == "encounter-v1"
      assert Integration.adapter(c) == {:ok, Juegamuchachon.Games.SnakeBoost}
      assert {:ok, old_q} = SnakeCoilingProfile.quote(attrs)
      assert {:ok, old} = Contracts.freeze(old_q)
      changed = ~w(game_release rules_version adapter feedback_version)
      assert Map.drop(c, changed) == Map.drop(old, changed)
      for key <- changed, do: refute(SnakeFeedbackProfile.valid_contract?(Map.put(c, key, nil)))
      assert {:ok, row} = Repo.insert(struct(Room, q), mode: :savepoint)
      assert Contracts.valid?(c, row)

      for invalid <- [
            Map.put(q, :game_release, "0.4.0"),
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

      assert SnakeFeedbackProfile.schedule(c, n) == SnakeCoilingProfile.schedule(old, n)
      assert SnakeFeedbackProfile.receipt_version(c) == SnakeCoilingProfile.receipt_version(old)
    end

    refute SnakeFeedbackProfile.valid_contract?(nil)
    refute SnakeFeedbackProfile.valid_contract?(%{})
    assert {:error, :unsupported_contract} = SnakeFeedbackProfile.freeze(%{})
    assert {:error, :invalid_outcome} = SnakeFeedbackProfile.validate_outcome(nil, %{}, [])
    assert {:error, :invalid_outcome} = SnakeFeedbackProfile.validate_outcome(%{}, %{}, [])
  end

  test "one simultaneous boundary and opponent loss reports both causes from the same contact sets" do
    {:ok, q} = SnakeFeedbackProfile.quote(%{duration_seconds: 30})
    {:ok, c} = Contracts.freeze(q)
    state = Snake.init([1, 2], c, 0)

    p = %{
      state.players[1]
      | x: 391.0,
        y: 0.0,
        angle: 0.0,
        score: 40,
        body: [{391.0, 0.0}, {380.0, 0.0}]
    }

    q = %{
      state.players[2]
      | x: 393.0,
        y: 30.0,
        body: [{393.0, 30.0}, {393.0, 0.0}, {393.0, -30.0}]
    }

    before = %{state | players: %{1 => p, 2 => q}, elapsed_ms: 10050}
    moved = %{1 => %{p | x: 395.5}, 2 => q}
    {after_contact, _} = SnakeComeback.resolve(before, moved, 201)
    assert after_contact.players[1].deaths == 1
    assert after_contact.players[1].score == 5
    assert after_contact.players[1].last_loss == 35

    assert Snake.own_impulso(after_contact, 1)["encounter"] == %{
             "user_id" => 1,
             "cause" => "boundary_and_opponent",
             "retained_mass" => 5
           }
  end
end
