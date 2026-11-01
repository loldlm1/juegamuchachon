defmodule Juegamuchachon.Repo.Migrations.RecordRegistrationDeclarations do
  use Ecto.Migration

  def change do
    alter table(:users) do
      add :terms_version, :string, null: false
      add :terms_accepted_at, :utc_datetime, null: false
      add :adult_declared_at, :utc_datetime, null: false
    end
  end
end
