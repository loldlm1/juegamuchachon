defmodule Juegamuchachon.Repo.Migrations.AcceptTermsWithoutAdultDeclaration do
  use Ecto.Migration

  def up do
    drop constraint(:users, :users_declarations_or_pending_owner)

    create constraint(:users, :users_declarations_or_pending_owner,
             check: """
             (terms_version IS NOT NULL AND terms_version <> '' AND terms_accepted_at IS NOT NULL)
             OR
             (role = 'admin' AND confirmed_at IS NULL AND terms_version IS NULL AND terms_accepted_at IS NULL AND adult_declared_at IS NULL)
             """
           )
  end

  def down do
    # PostgreSQL refuses this transaction if any new consent has no adult
    # declaration. Never fabricate a declaration or discard an account to roll back.
    drop constraint(:users, :users_declarations_or_pending_owner)

    create constraint(:users, :users_declarations_or_pending_owner,
             check: """
             (terms_version IS NOT NULL AND terms_accepted_at IS NOT NULL AND adult_declared_at IS NOT NULL)
             OR
             (role = 'admin' AND confirmed_at IS NULL AND terms_version IS NULL AND terms_accepted_at IS NULL AND adult_declared_at IS NULL)
             """
           )
  end
end
