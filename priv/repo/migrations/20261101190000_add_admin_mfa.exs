defmodule Juegamuchachon.Repo.Migrations.AddAdminMFA do
  use Ecto.Migration

  def change do
    alter table(:users) do
      add :role, :text, null: false, default: "player"
    end

    create constraint(:users, :users_valid_role, check: "role IN ('player', 'admin')")
    create unique_index(:users, [:role], where: "role = 'admin'", name: :users_single_admin)

    alter table(:users_tokens) do
      add :mfa_verified_at, :utc_datetime
      add :mfa_version, :integer
    end

    create table(:admin_credentials) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :secret_ciphertext, :binary, null: false
      add :enrollment_session_id, references(:users_tokens, on_delete: :nilify_all)
      add :enrollment_expires_at, :utc_datetime
      add :activated_at, :utc_datetime
      add :last_totp_step, :bigint, null: false, default: -1
      add :version, :integer, null: false, default: 0
      add :recovery_code_hashes, {:array, :binary}, null: false, default: []
      timestamps(type: :utc_datetime)
    end

    create unique_index(:admin_credentials, [:user_id])
  end
end
