defmodule Juegamuchachon.Repo.Migrations.AddOnceOnlySettlement do
  use Ecto.Migration

  def up do
    alter table(:matches) do
      add :capacity_minor, :bigint
      add :financial_receipt, :map
      add :settled_at, :utc_datetime
      add :settlement_last_attempt_at, :utc_datetime_usec
      add :settlement_error, :string
    end

    execute "UPDATE matches m SET capacity_minor = r.entry_minor * r.max_players FROM rooms r WHERE m.room_id = r.id"

    alter table(:matches), do: modify(:capacity_minor, :bigint, null: false)

    create constraint(:matches, :match_capacity_bounds,
             check: "capacity_minor BETWEEN 1 AND 9000000000000"
           )

    drop constraint(:matches, :finite_match_phase)
    drop constraint(:matches, :terminal_outcome_consistent)

    create constraint(:matches, :finite_match_phase,
             check: "status IN ('running','pending_settlement','interrupted','settled')"
           )

    create constraint(:matches, :terminal_outcome_consistent,
             check:
               "(status IN ('pending_settlement','settled') AND outcome IS NOT NULL AND outcome_saved_at IS NOT NULL) OR (status NOT IN ('pending_settlement','settled') AND outcome IS NULL AND outcome_saved_at IS NULL)"
           )

    create constraint(:matches, :settlement_receipt_consistent,
             check:
               "(status = 'settled' AND financial_receipt IS NOT NULL AND settled_at IS NOT NULL) OR (status <> 'settled' AND financial_receipt IS NULL AND settled_at IS NULL)"
           )

    create index(:matches, [:status, :settlement_last_attempt_at])

    alter table(:room_participations) do
      add :settlement_operation_id, references(:wallet_operations, type: :uuid)
      add :prize_minor, :bigint
      add :net_minor, :bigint
    end

    create unique_index(:room_participations, [:settlement_operation_id],
             where: "settlement_operation_id IS NOT NULL"
           )

    drop constraint(:room_participations, :participation_phase)

    create constraint(:room_participations, :participation_phase,
             check: "status IN ('waiting','running','left','cancelled','finished')"
           )

    create constraint(:room_participations, :settlement_amount_bounds,
             check:
               "prize_minor IS NULL OR (prize_minor BETWEEN 0 AND 9000000000000 AND net_minor BETWEEN -9000000000000 AND 9000000000000 AND settlement_operation_id IS NOT NULL)"
           )
  end

  def down do
    # Restoring the earlier phase constraints refuses rollback with settled data.
    drop constraint(:matches, :settlement_receipt_consistent)
    drop constraint(:matches, :terminal_outcome_consistent)
    drop constraint(:matches, :finite_match_phase)

    create constraint(:matches, :finite_match_phase,
             check: "status IN ('running','pending_settlement','interrupted')"
           )

    create constraint(:matches, :terminal_outcome_consistent,
             check:
               "(status = 'pending_settlement' AND outcome IS NOT NULL AND outcome_saved_at IS NOT NULL) OR (status <> 'pending_settlement' AND outcome IS NULL AND outcome_saved_at IS NULL)"
           )

    drop constraint(:room_participations, :participation_phase)

    create constraint(:room_participations, :participation_phase,
             check: "status IN ('waiting','running','left','cancelled')"
           )

    drop constraint(:room_participations, :settlement_amount_bounds)
    drop index(:room_participations, [:settlement_operation_id])

    alter table(:room_participations) do
      remove :settlement_operation_id
      remove :prize_minor
      remove :net_minor
    end

    drop index(:matches, [:status, :settlement_last_attempt_at])
    drop constraint(:matches, :match_capacity_bounds)

    alter table(:matches) do
      remove :capacity_minor
      remove :financial_receipt
      remove :settled_at
      remove :settlement_last_attempt_at
      remove :settlement_error
    end
  end
end
