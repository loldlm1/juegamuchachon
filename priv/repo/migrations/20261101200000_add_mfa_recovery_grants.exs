defmodule Juegamuchachon.Repo.Migrations.AddMfaRecoveryGrants do
  use Ecto.Migration

  def change do
    alter table(:admin_credentials) do
      add :recovery_required, :boolean, null: false, default: false
    end

    alter table(:users_tokens) do
      add :mfa_recovery_version, :integer
      add :mfa_recovery_expires_at, :utc_datetime
    end
  end
end
