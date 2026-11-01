defmodule Juegamuchachon.Repo.Migrations.CreateCatalog do
  use Ecto.Migration

  def change do
    create table(:games) do
      add :slug, :text, null: false
      add :title, :text, null: false
      add :category, :text, null: false
      add :public, :boolean, null: false, default: true
      add :competition_enabled, :boolean, null: false, default: false
      add :practice_enabled, :boolean, null: false, default: false
      add :integration, :text
      timestamps(type: :utc_datetime)
    end

    create unique_index(:games, [:slug])

    execute """
            INSERT INTO games (slug,title,category,inserted_at,updated_at)
            VALUES ('personalizado','Juego personalizado','Personalizados',now(),now())
            """,
            "DELETE FROM games WHERE slug = 'personalizado'"
  end
end
