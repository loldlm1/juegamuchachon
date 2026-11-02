defmodule Juegamuchachon.Repo.Migrations.AddPrivatePracticeAvailability do
  use Ecto.Migration

  def change do
    alter table(:room_settings) do
      add :practice_enabled, :boolean, null: false, default: true
    end
  end
end
