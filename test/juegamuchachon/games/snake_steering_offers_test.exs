defmodule Juegamuchachon.Games.SnakeSteeringOffersTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.{Catalog, Practice, Rooms}
  alias Juegamuchachon.Games.{Contracts, SnakeSteeringProfile, SnakeConfiguredProfile}
  alias Juegamuchachon.Rooms.{GameSettings, Room, Settings}

  test "PostgreSQL admits only the new release/rules pair and retains every old configured offer" do
    {:ok, q} = SnakeSteeringProfile.quote(%{duration_seconds: 30})

    changeset =
      struct(Room, q)
      |> Ecto.Changeset.change()
      |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

    assert {:ok, row} = Repo.insert(changeset, mode: :savepoint)
    assert {:ok, c} = Contracts.freeze(row)
    assert c["game_release"] == "0.2.0"

    for invalid <- [
          Map.put(q, :game_release, "0.1.0"),
          Map.put(q, :game_release, nil),
          Map.put(q, :rules_version, "snake-configured-contact-rules-v1"),
          Map.put(q, :duration_seconds, nil)
        ] do
      cs =
        struct(Room, invalid)
        |> Ecto.Changeset.change()
        |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

      assert {:error, _} = Repo.insert(cs, mode: :savepoint)
    end

    {:ok, old} = SnakeConfiguredProfile.quote(%{duration_seconds: 30})

    for rules <- [
          "snake-configured-rules-v1",
          "snake-configured-comeback-rules-v1",
          "snake-configured-contact-rules-v1"
        ] do
      assert {:ok, old_row} =
               Repo.insert(struct(Room, %{old | rules_version: rules}), mode: :savepoint)

      assert {:ok, old_contract} = Contracts.freeze(old_row)
      assert old_contract["game_release"] == "0.1.0"
      refute old_contract["movement_version"]
    end
  end

  test "new current room and practice offers share the new conditions without altering historical profile helpers" do
    old = Application.fetch_env(:juegamuchachon, :snake_preview_enabled)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :snake_preview_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :snake_preview_enabled)
      end
    end)

    assert {:ok, row} = Rooms.open_game_room("snake-primitive")

    assert {row.game_release, row.rules_version} ==
             {"0.5.0", "snake-configured-feedback-rules-v1"}

    assert {:ok, profile} = Practice.snake_profile()
    assert profile["game_release"] == "0.5.0"
    assert profile["rules_version"] == row.rules_version
    assert Catalog.snake_preview().game_release == "0.5.0"
    assert {:ok, old} = SnakeConfiguredProfile.quote()
    assert old.game_release == "0.1.0"
    assert GameSettings.rules("snake-primitive") == ["snake-configured-feedback-rules-v1"]
    gate = Repo.get!(Settings, 1)

    assert Repo.transact(fn -> {:ok, GameSettings.ensure!("snake-primitive", gate)} end)
           |> elem(0) == :ok
  end
end
