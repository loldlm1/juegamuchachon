defmodule Juegamuchachon.Games.SnakeConfiguredProfileTest do
  use ExUnit.Case, async: true

  alias Juegamuchachon.Games.{
    Contracts,
    Integration,
    SnakeAdaptiveProfile,
    SnakeConfiguredProfile
  }

  test "bounded configured durations freeze exact conditions and use the same all-count precision policy" do
    for seconds <- [30, 60, 300], fee <- [0, 1500, 1550, 9999] do
      assert {:ok, room} =
               SnakeConfiguredProfile.quote(%{duration_seconds: seconds, fee_basis_points: fee})

      assert {:ok, c} = Contracts.freeze(room)
      assert c["duration_ms"] == 1000 * seconds
      assert SnakeConfiguredProfile.valid_contract?(c)
      assert {:ok, Juegamuchachon.Games.SnakeBoost} = Integration.adapter(c)
      assert {:ok, original} = SnakeAdaptiveProfile.quote(%{fee_basis_points: fee})
      assert {:ok, adaptive} = Contracts.freeze(original)
      assert c["precision_minor"] == adaptive["precision_minor"]

      for n <- 2..12 do
        awards = SnakeConfiguredProfile.schedule(c, n)
        assert awards == SnakeAdaptiveProfile.schedule(adaptive, n)
        ids = Enum.to_list(1..n)

        outcome = %{
          "version" => 1,
          "elapsed_ms" => seconds * 1000,
          "rules_version" => room.rules_version,
          "payout_version" => "snake-adaptive-v1",
          "players" => Enum.map(ids, &%{"user_id" => &1, "rank" => 1, "score" => 0})
        }

        assert :ok = Contracts.validate_outcome(outcome, c, ids)

        assert {:error, :invalid_outcome} =
                 Contracts.validate_outcome(
                   Map.put(outcome, "elapsed_ms", seconds * 1000 + 1),
                   c,
                   ids
                 )
      end

      refute SnakeConfiguredProfile.valid_contract?(Map.put(c, "tick_ms", 1))
      refute SnakeConfiguredProfile.valid_contract?(Map.put(c, "duration_ms", seconds * 1000 + 1))
    end
  end

  test "malformed and infeasible conditions never become new offers" do
    for attrs <- [
          %{duration_seconds: 29},
          %{duration_seconds: 301},
          %{duration_seconds: "60"},
          %{fee_basis_points: 10000},
          %{entry_minor: 150},
          %{entry_minor: 100, fee_basis_points: 9910},
          %{winner: 1},
          []
        ] do
      assert {:error, :infeasible_profile} = SnakeConfiguredProfile.quote(attrs)
    end

    refute SnakeConfiguredProfile.valid_contract?(nil)
    assert {:error, :invalid_outcome} = SnakeConfiguredProfile.validate_outcome(nil, %{}, [])
  end
end
