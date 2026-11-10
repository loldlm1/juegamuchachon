defmodule Juegamuchachon.Games.RebuluTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.{Rebulu, RebuluProfile}
  alias Juegamuchachon.Games.Rebulu.Rules

  defp contract do
    {:ok, q} = RebuluProfile.quote()
    {:ok, c} = RebuluProfile.freeze(q)
    c
  end

  defp action(grid) do
    Enum.find_value(for(r <- 0..8, c <- 0..6, do: {r, c}), fn {r, c} = a ->
      Enum.find_value([{r + 1, c}, {r, c + 1}], fn b ->
        if Rules.legal_swap?(grid, a, b), do: {:swap, a, b}
      end)
    end)
  end

  test "independent frozen 2–6 release uses adaptive policy and rejects mutable or foreign contracts" do
    c = contract()
    assert c["game_key"] == "rebulu" and c["game_release"] == "0.1.0"
    assert c["min_players"] == 2 and c["max_players"] == 6
    assert c["duration_ms"] == 180_000 and c["start_after_seconds"] == 60
    assert c["payout_version"] == "rebulu-adaptive-v1" and c["payout_policy"] == "adaptive-v1"
    assert c["precision_minor"] == 100
    assert RebuluProfile.valid_contract?(c)

    for {key, value} <- [
          {"duration_ms", 180_001},
          {"cascade_rounds", 65},
          {"max_players", 7},
          {"seed", 5},
          {"game_key", "snake-primitive"}
        ] do
      refute RebuluProfile.valid_contract?(Map.put(c, key, value))
    end

    for attrs <- [
          %{max_players: 1},
          %{max_players: 7},
          %{entry_minor: 10001},
          %{fee_basis_points: 10000},
          %{duration_seconds: 60},
          %{seed: 1}
        ] do
      assert {:error, _} = RebuluProfile.quote(attrs)
    end

    for n <- 2..6 do
      assert {:ok, q} = RebuluProfile.quote(%{max_players: n})
      assert {:ok, _} = RebuluProfile.freeze(q)
    end

    assert {:error, :invalid_outcome} = RebuluProfile.validate_outcome(%{}, c, [1, 2])
  end

  test "one common opening; independent future stream per participant; no RNG in own/common/final projections" do
    c = contract()

    for n <- 2..6 do
      s = Rebulu.init(Enum.to_list(1..n), c, 100)
      assert s.players |> Map.values() |> Enum.map(& &1.grid) |> Enum.uniq() |> length() == 1
      assert s.players |> Map.values() |> Enum.map(& &1.rng.key) |> Enum.uniq() |> length() == n
      common = Rebulu.snapshot(s)
      assert Enum.sort(Map.keys(common)) == ~w(duration_ms elapsed_ms)
      before = s.players[2]
      input = action(s.players[1].grid)
      assert {:ok, next, reply} = Rebulu.accept_input(s, 1, input, 100)
      assert length(reply["frames"]) in 1..194

      assert Enum.all?(
               reply["frames"],
               &(Enum.sort(Map.keys(&1)) --
                   ~w(kind grid score phase ordinaryTypes combo popped from to moves spawned) ==
                   [])
             )

      assert next.players[2] == before
      assert next.players[1].rng.counter > s.players[1].rng.counter
      own = Rebulu.own_snapshot(next, 1)
      assert Enum.sort(Map.keys(own)) == ~w(board phase score)
      assert own["board"] == next.players[1].grid
      assert next.players[1].score > 0
      assert {:error, :cadence} = Rebulu.accept_input(next, 1, action(next.players[1].grid), 349)
      assert {:ok, _, _} = Rebulu.accept_input(next, 1, action(next.players[1].grid), 350)
      assert {:error, :unauthorized} = Rebulu.accept_input(next, 999, input, 100)
      assert {:error, :not_started} = Rebulu.accept_input(s, 1, input, 99)
      assert {:error, :finished} = Rebulu.accept_input(s, 1, input, 180_100)
      ended = Rebulu.tick(next, 180_100)
      assert Rebulu.finished?(ended)
      out = Rebulu.outcome(ended)
      assert :ok = RebuluProfile.validate_outcome(out, c, Enum.to_list(1..n))

      assert Enum.sort(Map.keys(out)) ==
               ~w(elapsed_ms payout_version players rules_version version)

      assert Enum.all?(out["players"], &(Enum.sort(Map.keys(&1)) == ~w(rank score user_id)))

      assert {:error, :invalid_outcome} =
               RebuluProfile.validate_outcome(
                 put_in(out, ["players", Access.at(0), "score"], -1),
                 c,
                 Enum.to_list(1..n)
               )
    end
  end

  test "private constructor accepts only an exact fixture key bundle and reproduces independent futures" do
    c = contract()
    roster = [3, 7, 12]

    keys = %{
      opening: :binary.copy(<<0>>, 32),
      future: Map.new(roster, &{&1, :binary.copy(<<&1>>, 32)})
    }

    a = Rebulu.init_with_keys(roster, c, 0, keys)
    assert a == Rebulu.init_with_keys(roster, c, 0, keys)
    assert a.players[3].grid == a.players[7].grid
    assert a.players[3].rng.key == keys.future[3]

    assert_raise ArgumentError, fn ->
      Rebulu.init_with_keys(roster, c, 0, %{keys | future: Map.delete(keys.future, 7)})
    end

    assert_raise ArgumentError, fn ->
      Rebulu.init_with_keys(roster, c, 0, %{keys | future: Map.new(roster, &{&1, keys.opening})})
    end

    assert_raise ArgumentError, fn -> Rebulu.init_with_keys([3], c, 0, keys) end
  end

  test "strict client schema permits only sequence and bounded source action coordinates" do
    valid = %{
      "seq" => 1,
      "action" => %{
        "kind" => "swap",
        "from" => %{"row" => 0, "column" => 1},
        "to" => %{"row" => 1, "column" => 1}
      }
    }

    assert {:ok, {:swap, {0, 1}, {1, 1}}} = Rebulu.validate_input(valid)

    assert {:ok, {:tap, {8, 6}}} =
             Rebulu.validate_input(%{
               "seq" => 1,
               "action" => %{"kind" => "tap", "at" => %{"row" => 8, "column" => 6}}
             })

    for payload <- [
          nil,
          [],
          %{},
          Map.put(valid, "user_id", 2),
          Map.put(valid, "score", 99),
          put_in(valid, ["action", "seed"], 1),
          put_in(valid, ["action", "from", "row"], 9),
          put_in(valid, ["action", "to", "column"], 7),
          put_in(valid, ["action", "to", "row"], 1.0)
        ] do
      assert {:error, :invalid_input} = Rebulu.validate_input(payload)
    end
  end

  test "saved contract and outcome numbers retain exact integer types before financial interpretation" do
    c = contract()

    for key <- ~w(tick_ms duration_ms min_players max_players entry_minor precision_minor) do
      refute RebuluProfile.valid_contract?(Map.put(c, key, c[key] / 1))
    end
  end

  test "saved outcome rejects floating ranks for distinct and tied scores before distribution" do
    c = contract()

    for scores <- [[{1, 10}, {2, 0}], [{1, 0}, {2, 0}]] do
      outcome = %{
        "version" => 1,
        "rules_version" => c["rules_version"],
        "payout_version" => c["payout_version"],
        "elapsed_ms" => 180_000,
        "players" => RebuluProfile.ranked(scores)
      }

      assert :ok = RebuluProfile.validate_outcome(outcome, c, [1, 2])
      float_rank = update_in(outcome, ["players", Access.at(0), "rank"], &(&1 / 1))
      assert {:error, :invalid_outcome} = RebuluProfile.validate_outcome(float_rank, c, [1, 2])

      for key <- ~w(version elapsed_ms) do
        assert {:error, :invalid_outcome} =
                 RebuluProfile.validate_outcome(Map.put(outcome, key, outcome[key] / 1), c, [1, 2])
      end
    end
  end

  test "baseline game settings admit only a feasible whole-entry two-to-six saved offer" do
    {:ok, q} = RebuluProfile.quote()
    settings = struct(Juegamuchachon.Rooms.GameSettings, q)
    assert Juegamuchachon.Rooms.GameSettings.changeset(settings, %{}).valid?

    for attrs <- [
          %{max_players: 7},
          %{entry_minor: 10001},
          %{fee_basis_points: 10000},
          %{duration_seconds: 179},
          %{min_players: 1}
        ] do
      refute Juegamuchachon.Rooms.GameSettings.changeset(settings, attrs).valid?
    end
  end
end
