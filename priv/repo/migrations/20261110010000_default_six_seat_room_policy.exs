defmodule Juegamuchachon.Repo.Migrations.DefaultSixSeatRoomPolicy do
  use Ecto.Migration

  def up do
    # Defaults affect new configuration only. Existing row 1/admin choices may
    # be deliberate, including an explicit 2; never guess and overwrite them.
    alter table(:room_settings) do
      modify :max_active_rooms, :integer, default: 4, null: false
      modify :max_players, :integer, default: 6, null: false
    end

    # Historical CHECKs/rows, contracts and twelve-way results stay unchanged.
  end

  def down, do: raise("Room policy defaults require a compatible forward migration")
end
