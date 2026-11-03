defmodule Juegamuchachon.Games.SnakeOfferConstraintsTest do
  use Juegamuchachon.DataCase, async: false

  alias Juegamuchachon.Games.{
    InternalFixture,
    SnakeAdaptiveProfile,
    SnakeComebackProfile,
    SnakeContactProfile
  }

  alias Juegamuchachon.Rooms.{Room, Settings}

  for profile <- [SnakeAdaptiveProfile, SnakeComebackProfile, SnakeContactProfile] do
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

  test "the historical internal fixture still accepts its explicit NULL release" do
    quote = InternalFixture.quote(%Settings{})

    assert {:ok, %Room{game_key: "internal-integration", game_release: nil}} =
             Repo.insert(struct(Room, quote), mode: :savepoint)
  end
end
