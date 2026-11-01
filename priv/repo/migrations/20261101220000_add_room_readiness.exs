defmodule Juegamuchachon.Repo.Migrations.AddRoomReadiness do
  use Ecto.Migration

  def change do
    alter table(:rooms) do
      add :countdown_deadline, :utc_datetime
      add :started_at, :utc_datetime
    end

    alter table(:room_participations) do
      add :ready, :boolean, null: false, default: false
      add :connected_once, :boolean, null: false, default: false

      add :connect_by, :utc_datetime,
        null: false,
        default: fragment("CURRENT_TIMESTAMP + interval '30 seconds'")
    end

    create table(:matches, primary_key: false) do
      add :id, :uuid, primary_key: true
      add :room_id, references(:rooms, type: :uuid, on_delete: :delete_all), null: false
      add :status, :string, null: false, default: "running"
      add :started_at, :utc_datetime, null: false
      timestamps(type: :utc_datetime)
    end

    create unique_index(:matches, [:room_id])
    create constraint(:matches, :initial_match_phase, check: "status = 'running'")

    alter table(:room_participations) do
      add :match_id, references(:matches, type: :uuid, on_delete: :delete_all)
      add :commit_operation_id, references(:wallet_operations, type: :uuid)
    end

    create unique_index(:room_participations, [:commit_operation_id],
             where: "commit_operation_id IS NOT NULL"
           )

    create table(:room_connections, primary_key: false) do
      add :id, :uuid, primary_key: true

      add :participation_id,
          references(:room_participations, type: :uuid, on_delete: :delete_all), null: false

      # A short-lived cache reference: revocation must not acquire child-row locks.
      add :session_token_id, :bigint, null: false
      add :expires_at, :utc_datetime, null: false
      timestamps(type: :utc_datetime)
    end

    create index(:room_connections, [:participation_id])
    create index(:room_connections, [:expires_at])
    create index(:room_connections, [:session_token_id])
  end
end
