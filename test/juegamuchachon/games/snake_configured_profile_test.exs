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

  test "new current configured contact offers preserve saved configured comeback and boost readers" do
    assert {:ok, current} = SnakeConfiguredProfile.quote(%{duration_seconds: 30})
    assert current.rules_version == "snake-configured-contact-rules-v1"
    assert {:ok, c} = Contracts.freeze(current)

    assert {c["adapter"], c["duration_ms"], c["collision_version"], c["protection_ms"]} ==
             {"snake-configured-contact-v1", 30_000, "boundary-retention-v1", 2000}

    assert {c["contact_version"], c["contact_radius"], c["head_contact_radius"]} ==
             {"swept-head-body-v1", 14, 16}

    boundary = %{current | rules_version: "snake-configured-comeback-rules-v1"}
    assert {:ok, saved_boundary} = Contracts.freeze(boundary)
    assert saved_boundary["adapter"] == "snake-configured-comeback-v1"
    refute saved_boundary["contact_version"]
    assert saved_boundary["collision_version"] == "boundary-retention-v1"
    assert SnakeConfiguredProfile.valid_contract?(saved_boundary)

    for {saved, expected} <- [{c, 1}, {saved_boundary, 0}] do
      state =
        Juegamuchachon.Games.Snake.init([1, 2], saved, 0) |> Juegamuchachon.Games.Snake.tick(1600)

      assert Enum.all?(state.players, fn {_, p} -> p.deaths == expected end)
    end

    old = %{current | rules_version: "snake-configured-rules-v1"}
    assert {:ok, legacy} = Contracts.freeze(old)
    assert legacy["adapter"] == "snake-configured-v1"
    refute Map.has_key?(legacy, "collision_version")
    assert SnakeConfiguredProfile.valid_contract?(legacy)
    refute SnakeConfiguredProfile.valid_contract?(Map.put(c, "protection_ms", 1))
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
