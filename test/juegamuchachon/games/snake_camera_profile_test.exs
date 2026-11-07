defmodule Juegamuchachon.Games.SnakeCameraProfileTest do
  use Juegamuchachon.DataCase, async: false

  alias Juegamuchachon.Games.{
    Contracts,
    Integration,
    SnakeBoost,
    SnakeFeedbackProfile,
    SnakeCameraProfile
  }

  alias Juegamuchachon.Rooms.Room

  test "compatible camera patch preserves saved feedback mechanics and every financial condition" do
    for n <- [2, 12], seconds <- [30, 300] do
      {:ok, old_quote} = SnakeFeedbackProfile.quote(%{max_players: n, duration_seconds: seconds})
      assert {:ok, old} = Contracts.freeze(old_quote)
      quote = %{old_quote | game_release: "0.5.1"}
      assert {:ok, contract} = Contracts.freeze(quote)
      assert Map.delete(contract, "game_release") == Map.delete(old, "game_release")
      assert contract["game_release"] == "0.5.1"
      assert Integration.profile(quote) == {:ok, SnakeCameraProfile}
      assert Integration.contract_profile(contract) == {:ok, SnakeCameraProfile}
      assert Integration.adapter(contract) == {:ok, SnakeBoost}
      assert {:ok, row} = Repo.insert(struct(Room, quote), mode: :savepoint)
      assert Contracts.valid?(contract, row)

      for key <-
            ~w(game_release rules_version adapter feedback_version boost_quantum_ms entry_minor) do
        refute SnakeCameraProfile.valid_contract?(Map.put(contract, key, nil))
      end

      assert Contracts.freeze(old_quote) == {:ok, old}
      assert Integration.contract_profile(old) == {:ok, SnakeFeedbackProfile}
      assert {:error, :unsupported_contract} = Contracts.freeze(%{quote | game_release: "0.5.2"})

      assert {:error, :unsupported_contract} =
               Integration.adapter(Map.put(contract, "game_release", "0.5.2"))

      outcome = %{
        "version" => 1,
        "rules_version" => quote.rules_version,
        "payout_version" => "snake-adaptive-v1",
        "elapsed_ms" => seconds * 1000,
        "players" => Enum.map(1..n, &%{"user_id" => &1, "score" => 0, "rank" => 1})
      }

      assert :ok = Contracts.validate_outcome(outcome, contract, Enum.to_list(1..n))

      assert {:error, :invalid_outcome} =
               Contracts.validate_outcome(
                 Map.put(outcome, "elapsed_ms", 1),
                 contract,
                 Enum.to_list(1..n)
               )

      assert SnakeCameraProfile.schedule(contract, n) == SnakeFeedbackProfile.schedule(old, n)

      assert SnakeCameraProfile.receipt_version(contract) ==
               SnakeFeedbackProfile.receipt_version(old)
    end

    assert {:error, _} = SnakeCameraProfile.quote(%{duration_seconds: 1})
    assert {:error, :unsupported_contract} = SnakeCameraProfile.freeze(%{})
    refute SnakeCameraProfile.valid_contract?(nil)
    refute SnakeCameraProfile.valid_contract?(%{})
  end
end
