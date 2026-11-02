defmodule Juegamuchachon.Repo.Migrations.AllowPendingOwnerDeclarations do
  use Ecto.Migration

  def up do
    alter table(:users) do
      modify :terms_version, :string, null: true
      modify :terms_accepted_at, :utc_datetime, null: true
      modify :adult_declared_at, :utc_datetime, null: true
    end

    create constraint(:users, :users_declarations_or_pending_owner,
             check: """
             (terms_version IS NOT NULL AND terms_accepted_at IS NOT NULL AND adult_declared_at IS NOT NULL)
             OR
             (role = 'admin' AND confirmed_at IS NULL AND terms_version IS NULL AND terms_accepted_at IS NULL AND adult_declared_at IS NULL)
             """
           )
  end

  def down do
    # Reversing schema is not image rollback. PostgreSQL refuses this transaction
    # if a pending owner remains; never fabricate consent or delete its account.
    drop constraint(:users, :users_declarations_or_pending_owner)

    alter table(:users) do
      modify :terms_version, :string, null: false
      modify :terms_accepted_at, :utc_datetime, null: false
      modify :adult_declared_at, :utc_datetime, null: false
    end
  end
end
