defmodule Juegamuchachon.Games.SnakeDisplayProfileTest do
  use Juegamuchachon.DataCase, async: false

  alias Juegamuchachon.Games.{
    Contracts,
    Integration,
    SnakeBoost,
    SnakeFeedbackProfile,
    SnakeDisplayProfile
  }

  alias Juegamuchachon.Rooms.Room

  test "compatible display patch preserves saved feedback mechanics and every financial condition" do
    for n <- [2, 12], seconds <- [30, 300] do
      {:ok, old_quote} = SnakeFeedbackProfile.quote(%{max_players: n, duration_seconds: seconds})
      assert {:ok, old} = Contracts.freeze(old_quote)
      quote = %{old_quote | game_release: "0.5.2"}
      assert {:ok, contract} = Contracts.freeze(quote)
      assert Map.delete(contract, "game_release") == Map.delete(old, "game_release")
      assert contract["game_release"] == "0.5.2"
      assert Integration.profile(quote) == {:ok, SnakeDisplayProfile}
      assert Integration.contract_profile(contract) == {:ok, SnakeDisplayProfile}
      assert Integration.adapter(contract) == {:ok, SnakeBoost}
      assert {:ok, row} = Repo.insert(struct(Room, quote), mode: :savepoint)
      assert Contracts.valid?(contract, row)

      for invalid <- [
            %{quote | game_release: "0.5.3"},
            %{quote | rules_version: "snake-configured-coiling-rules-v1"},
            %{quote | duration_seconds: 29},
            %{quote | duration_seconds: 301},
            %{quote | entry_minor: quote.entry_minor + 1}
          ] do
        changeset =
          struct(Room, invalid)
          |> Ecto.Changeset.change()
          |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

        assert {:error, _} = Repo.insert(changeset, mode: :savepoint)
      end

      for key <-
            ~w(game_release rules_version adapter feedback_version boost_quantum_ms entry_minor) do
        refute SnakeDisplayProfile.valid_contract?(Map.put(contract, key, nil))
      end

      assert Contracts.freeze(old_quote) == {:ok, old}
      assert Integration.contract_profile(old) == {:ok, SnakeFeedbackProfile}
      assert {:error, :unsupported_contract} = Contracts.freeze(%{quote | game_release: "0.5.3"})

      assert {:error, :unsupported_contract} =
               Integration.adapter(Map.put(contract, "game_release", "0.5.3"))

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

      assert SnakeDisplayProfile.schedule(contract, n) == SnakeFeedbackProfile.schedule(old, n)

      assert SnakeDisplayProfile.receipt_version(contract) ==
               SnakeFeedbackProfile.receipt_version(old)
    end

    assert {:error, _} = SnakeDisplayProfile.quote(%{duration_seconds: 1})
    assert {:error, :unsupported_contract} = SnakeDisplayProfile.freeze(%{})
    refute SnakeDisplayProfile.valid_contract?(nil)
    refute SnakeDisplayProfile.valid_contract?(%{})
  end

  test "new defaults leave every saved offered release and amount unchanged" do
    alias Juegamuchachon.{Catalog, Practice, Rooms}
    previous = Application.fetch_env(:juegamuchachon, :snake_preview_enabled)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :snake_preview_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :snake_preview_enabled)
      end
    end)

    for {profile, i} <-
          Enum.with_index([
            Juegamuchachon.Games.SnakeSteeringProfile,
            Juegamuchachon.Games.SnakeImpulsoProfile,
            Juegamuchachon.Games.SnakeCoilingProfile,
            Juegamuchachon.Games.SnakeFeedbackProfile,
            Juegamuchachon.Games.SnakeCameraProfile
          ]) do
      {:ok, quote} =
        profile.quote(%{entry_minor: 10_000 + i * 1000, duration_seconds: 30 + i, max_players: 2})

      row = Repo.insert!(struct(Room, quote))
      {:ok, contract} = Contracts.freeze(row)
      assert {:ok, fresh} = Rooms.open_game_room("snake-primitive")
      assert fresh.game_release == "0.5.2"
      assert Repo.get!(Room, row.id) == row
      assert Contracts.freeze(row) == {:ok, contract}
      assert Integration.contract_profile(contract) == {:ok, profile}
      assert Integration.adapter(contract) == {:ok, SnakeBoost}
      Repo.delete!(fresh)
      Repo.delete!(row)
    end

    assert {:ok, practice} = Practice.snake_profile()
    assert practice["game_release"] == "0.5.2"
    assert Catalog.snake_preview().game_release == "0.5.2"
  end
end
