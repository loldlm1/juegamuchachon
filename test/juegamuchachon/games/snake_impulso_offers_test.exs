defmodule Juegamuchachon.Games.SnakeImpulsoOffersTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.Games.{Contracts, Integration, SnakeImpulsoProfile, SnakeSteeringProfile}
  alias Juegamuchachon.Rooms.Room

  test "the saved candidate changes only identity and prepaid quantum, with exact PostgreSQL release/rules pairing" do
    assert {:ok, defaults} = SnakeImpulsoProfile.quote()
    assert defaults.duration_seconds == 300
    {:ok, q} = SnakeImpulsoProfile.quote(%{duration_seconds: 30})
    {:ok, old_q} = SnakeSteeringProfile.quote(%{duration_seconds: 30})
    {:ok, old_room} = Repo.insert(struct(Room, old_q))
    {:ok, old} = Contracts.freeze(old_room)
    {:ok, room} = Repo.insert(struct(Room, q))
    {:ok, candidate} = Contracts.freeze(room)
    identities = ~w(game_release rules_version adapter boost_quantum_ms)
    assert Map.drop(candidate, identities) == Map.drop(old, identities)
    assert old["boost_quantum_ms"] == 250
    assert candidate["boost_quantum_ms"] == 500
    assert {:ok, ^old} = Contracts.freeze(Repo.get!(Room, old_room.id))
    assert {:ok, Juegamuchachon.Games.SnakeBoost} = Integration.adapter(candidate)
    refute SnakeImpulsoProfile.valid_contract?(Map.put(candidate, "boost_quantum_ms", 250))
    refute SnakeSteeringProfile.valid_contract?(candidate)
    assert {:error, :invalid_outcome} = Contracts.validate_outcome(nil, candidate, [1, 2])

    assert {:error, :unsupported_contract} =
             Integration.adapter(Map.put(candidate, "game_release", "0.2.0"))

    for invalid <- [
          Map.put(q, :game_release, "0.2.0"),
          Map.put(q, :game_release, nil),
          Map.put(q, :rules_version, old_q.rules_version)
        ] do
      cs =
        struct(Room, invalid)
        |> Ecto.Changeset.change()
        |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

      assert {:error, _} = Repo.insert(cs, mode: :savepoint)
    end
  end
end
