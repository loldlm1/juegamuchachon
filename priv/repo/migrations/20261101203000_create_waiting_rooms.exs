defmodule Juegamuchachon.Repo.Migrations.CreateWaitingRooms do
  use Ecto.Migration

  def change do
    alter table(:wallets) do
      add :incoming_capacity_minor, :bigint, null: false, default: 0
    end

    create constraint(:wallets, :wallet_total_capacity,
             check:
               "incoming_capacity_minor >= 0 AND available_minor::numeric + reserved_minor + incoming_capacity_minor <= 9000000000000"
           )

    create table(:room_settings, primary_key: false) do
      add :id, :integer, primary_key: true
      add :max_active_rooms, :integer, null: false, default: 2
      add :min_players, :integer, null: false, default: 2
      add :max_players, :integer, null: false, default: 12
      add :entry_minor, :bigint, null: false, default: 1000
      add :fee_basis_points, :integer, null: false, default: 1500
      add :fee_version, :string, null: false, default: "fixture-fee-v1"
      add :rules_version, :string, null: false, default: "fixture-rules-v1"
      timestamps(type: :utc_datetime)
    end

    create constraint(:room_settings, :room_settings_bounds,
             check:
               "id = 1 AND max_active_rooms BETWEEN 1 AND 100 AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000"
           )

    create table(:rooms, primary_key: false) do
      add :id, :uuid, primary_key: true
      add :game_key, :string, null: false
      add :status, :string, null: false, default: "waiting"
      add :min_players, :integer, null: false
      add :max_players, :integer, null: false
      add :entry_minor, :bigint, null: false
      add :fee_basis_points, :integer, null: false
      add :fee_version, :string, null: false
      add :rules_version, :string, null: false
      add :start_after_seconds, :integer, null: false, default: 180
      timestamps(type: :utc_datetime)
    end

    create constraint(:rooms, :room_quote_bounds,
             check:
               "game_key = 'internal-integration' AND status IN ('waiting','running','cancelled','finished') AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180"
           )

    create table(:room_participations, primary_key: false) do
      add :id, :uuid, primary_key: true
      add :sequence, :bigserial, null: false
      add :room_id, references(:rooms, type: :uuid, on_delete: :delete_all), null: false
      add :user_id, references(:users), null: false
      add :status, :string, null: false, default: "waiting"
      add :join_operation_id, references(:wallet_operations, type: :uuid), null: false
      add :leave_operation_id, references(:wallet_operations, type: :uuid)
      timestamps(type: :utc_datetime)
    end

    create unique_index(:room_participations, [:user_id],
             where: "status IN ('waiting','running')",
             name: :one_competitive_participation
           )

    create unique_index(:room_participations, [:join_operation_id])
    create index(:room_participations, [:room_id, :status])

    create constraint(:room_participations, :participation_phase,
             check: "status IN ('waiting','running','left','cancelled')"
           )
  end
end
