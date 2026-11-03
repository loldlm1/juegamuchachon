defmodule Juegamuchachon.RoomsQuoteIntegrityTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.Repo

  for {label, rules, release, duration} <- [
        {"configured null release", "snake-configured-rules-v1", nil, 60},
        {"configured null duration", "snake-configured-rules-v1", "0.1.0", nil},
        {"adaptive null release", "snake-adaptive-boost-rules-v1", nil, nil},
        {"configured comeback null release", "snake-configured-comeback-rules-v1", nil, 60},
        {"configured comeback null duration", "snake-configured-comeback-rules-v1", "0.1.0", nil}
      ] do
    @rules rules
    @release release
    @duration duration
    test "SQL rejects #{label} without relying on application validation" do
      result =
        Repo.query(
          """
          INSERT INTO rooms(id,game_key,game_release,status,min_players,max_players,entry_minor,fee_basis_points,fee_version,rules_version,start_after_seconds,duration_seconds,inserted_at,updated_at)
          VALUES(gen_random_uuid(),'snake-primitive',$1,'waiting',2,2,10000,1500,'snake-adaptive-fee-v1',$2,180,$3,now(),now())
          """,
          [@release, @rules, @duration],
          mode: :savepoint
        )

      assert {:error, %Postgrex.Error{postgres: %{code: :check_violation}}} = result
    end
  end
end
