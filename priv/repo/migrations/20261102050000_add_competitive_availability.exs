defmodule Juegamuchachon.Repo.Migrations.AddCompetitiveAvailability do
  use Ecto.Migration

  def change do
    alter table(:room_settings) do
      add :competition_enabled, :boolean, null: false, default: true
    end
  end
end
