defmodule Juegamuchachon.Games.SnakeOfferConstraintsTest do
  use Juegamuchachon.DataCase, async: false

  alias Juegamuchachon.Games.{
    InternalFixture,
    SnakeAdaptiveProfile,
    SnakeComebackProfile,
    SnakeContactProfile,
    SnakeConfiguredProfile
  }

  alias Juegamuchachon.Rooms.{Room, Settings}

  for profile <- [
        SnakeAdaptiveProfile,
        SnakeComebackProfile,
        SnakeContactProfile,
        SnakeConfiguredProfile
      ] do
    @profile profile
    test "PostgreSQL requires a release for #{inspect(profile)} even when CHECK equality would be NULL" do
      {:ok, quote} = @profile.quote()

      changeset =
        quote
        |> Map.put(:game_release, nil)
        |> then(&struct(Room, &1))
        |> Ecto.Changeset.change()
        |> Ecto.Changeset.check_constraint(:game_release, name: :room_quote_bounds)

      assert {:error, changeset} = Repo.insert(changeset, mode: :savepoint)
      assert changeset.errors[:game_release]
    end
  end

  test "PostgreSQL admits the explicit configured contact offer with bounded non-null duration" do
    {:ok, q} = Juegamuchachon.Games.SnakeConfiguredProfile.quote(%{duration_seconds: 30})
    q = Map.put(q, :rules_version, "snake-configured-contact-rules-v1")

    changeset =
      struct(Room, q)
      |> Ecto.Changeset.change()
      |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

    assert {:ok, _} = Repo.insert(changeset, mode: :savepoint)

    for rules <- ["snake-configured-rules-v1", "snake-configured-comeback-rules-v1"] do
      old = Map.put(q, :rules_version, rules)
      assert {:ok, row} = Repo.insert(struct(Room, old), mode: :savepoint)
      assert {:ok, _} = Juegamuchachon.Games.Contracts.freeze(row)
    end

    for invalid <- [
          Map.put(q, :duration_seconds, nil),
          Map.put(q, :duration_seconds, 29),
          Map.put(q, :duration_seconds, 301),
          Map.put(q, :game_release, nil)
        ] do
      cs =
        struct(Room, invalid)
        |> Ecto.Changeset.change()
        |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

      assert {:error, _} = Repo.insert(cs, mode: :savepoint)
    end

    {:ok, immutable} = SnakeContactProfile.quote()

    cs =
      struct(Room, Map.put(immutable, :duration_seconds, 30))
      |> Ecto.Changeset.change()
      |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

    assert {:error, _} = Repo.insert(cs, mode: :savepoint)
  end

  test "PostgreSQL accepts current contact game settings while preserving older configured rule hints" do
    Repo.insert!(%Settings{id: 1}, on_conflict: :nothing)
    alias Juegamuchachon.Rooms.GameSettings

    q =
      GameSettings.get("snake-primitive")
      |> Map.put(:rules_version, "snake-configured-contact-rules-v1")

    changeset =
      q
      |> Ecto.Changeset.change()
      |> Ecto.Changeset.check_constraint(:rules_version, name: :game_room_settings_bounds)

    assert {:ok, child} = Repo.insert(changeset, mode: :savepoint)

    for rules <- [
          "snake-configured-rules-v1",
          "snake-configured-comeback-rules-v1",
          "snake-configured-contact-rules-v1"
        ] do
      assert {:ok, _} =
               child
               |> Ecto.Changeset.change(rules_version: rules)
               |> Repo.update(mode: :savepoint)
    end

    invalid =
      child
      |> Ecto.Changeset.change(rules_version: "unpublished")
      |> Ecto.Changeset.check_constraint(:rules_version, name: :game_room_settings_bounds)

    assert {:error, _} = Repo.update(invalid, mode: :savepoint)
  end

  test "the historical internal fixture still accepts its explicit NULL release" do
    quote = InternalFixture.quote(%Settings{})

    assert {:ok, %Room{game_key: "internal-integration", game_release: nil}} =
             Repo.insert(struct(Room, quote), mode: :savepoint)
  end
end
