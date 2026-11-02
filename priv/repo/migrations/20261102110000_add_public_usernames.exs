defmodule Juegamuchachon.Repo.Migrations.AddPublicUsernames do
  use Ecto.Migration

  def change do
    alter table(:users) do
      add :username, :citext
    end

    create unique_index(:users, [:username])

    create constraint(:users, :users_username_format,
             check: "username IS NULL OR (username::text COLLATE \"C\") ~ '^[A-Za-z0-9_]{3,20}$'"
           )
  end
end
