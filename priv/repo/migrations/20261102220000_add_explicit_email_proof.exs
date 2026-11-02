defmodule Juegamuchachon.Repo.Migrations.AddExplicitEmailProof do
  use Ecto.Migration

  def change do
    # Historical confirmed_at includes manual/fake confirmation. Never infer proof.
    alter table(:users) do
      add :email_verified_at, :utc_datetime
      add :email_verified_address, :citext
      add :email_verification_source, :text
    end

    alter table(:users_tokens) do
      add :delivery_source, :text
    end

    create constraint(:users, :users_email_proof_complete,
             check: """
             (email_verified_at IS NULL AND email_verified_address IS NULL AND email_verification_source IS NULL)
             OR (email_verified_at IS NOT NULL AND email_verified_address IS NOT NULL
                 AND email_verification_source IS NOT NULL AND email_verification_source IN ('smtp', 'test_protocol'))
             """
           )
  end
end
