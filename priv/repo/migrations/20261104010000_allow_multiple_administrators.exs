defmodule Juegamuchachon.Repo.Migrations.AllowMultipleAdministrators do
  use Ecto.Migration

  def up do
    drop unique_index(:users, [:role], name: :users_single_admin)
    drop constraint(:users, :users_email_proof_complete)

    create constraint(:users, :users_email_proof_complete,
             check: """
             (email_verified_at IS NULL AND email_verified_address IS NULL AND email_verification_source IS NULL)
             OR (email_verified_at IS NOT NULL AND email_verified_address IS NOT NULL
                 AND email_verification_source IS NOT NULL
                 AND (email_verification_source IN ('smtp', 'test_protocol')
                      OR (email_verification_source = 'staging_agent' AND role = 'admin'
                          AND username IS NOT NULL AND username::text = 'staging_agent'
                          AND email::text = 'staging-agent@juegamuchachon.invalid'
                          AND email_verified_address::text = email::text)))
             """
           )
  end

  # Incompatible data makes rollback fail closed. Never remove administrators or
  # fabricate mailbox proof to make an older binary eligible for this schema.
  def down do
    drop constraint(:users, :users_email_proof_complete)

    create constraint(:users, :users_email_proof_complete,
             check: """
             (email_verified_at IS NULL AND email_verified_address IS NULL AND email_verification_source IS NULL)
             OR (email_verified_at IS NOT NULL AND email_verified_address IS NOT NULL
                 AND email_verification_source IS NOT NULL AND email_verification_source IN ('smtp', 'test_protocol'))
             """
           )

    create unique_index(:users, [:role], where: "role = 'admin'", name: :users_single_admin)
  end
end
