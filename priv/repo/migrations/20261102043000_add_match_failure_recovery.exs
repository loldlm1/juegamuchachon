defmodule Juegamuchachon.Repo.Migrations.AddMatchFailureRecovery do
  use Ecto.Migration

  def up do
    alter table(:matches) do
      add :refunded_at, :utc_datetime
      add :recovery_last_attempt_at, :utc_datetime_usec
      add :recovery_error, :string
    end

    drop constraint(:matches, :finite_match_phase)
    drop constraint(:matches, :terminal_outcome_consistent)
    drop constraint(:matches, :settlement_receipt_consistent)

    create constraint(:matches, :finite_match_phase,
             check:
               "status IN ('running','pending_settlement','interrupted','settled','refunded')"
           )

    create constraint(:matches, :terminal_outcome_consistent,
             check:
               "(status IN ('pending_settlement','settled') AND outcome IS NOT NULL AND outcome_saved_at IS NOT NULL) OR (status IN ('running','interrupted') AND outcome IS NULL AND outcome_saved_at IS NULL) OR (status = 'refunded' AND ((outcome IS NULL AND outcome_saved_at IS NULL) OR (outcome IS NOT NULL AND outcome_saved_at IS NOT NULL)))"
           )

    create constraint(:matches, :settlement_receipt_consistent,
             check:
               "COALESCE((status = 'settled' AND financial_receipt IS NOT NULL AND financial_receipt->>'decision' = 'settled' AND settled_at IS NOT NULL AND refunded_at IS NULL) OR (status = 'refunded' AND financial_receipt IS NOT NULL AND financial_receipt->>'decision' = 'refunded' AND refunded_at IS NOT NULL AND settled_at IS NULL) OR (status NOT IN ('settled','refunded') AND financial_receipt IS NULL AND settled_at IS NULL AND refunded_at IS NULL), false)"
           )

    create index(:matches, [:status, :recovery_last_attempt_at])
    drop constraint(:room_participations, :participation_phase)

    create constraint(:room_participations, :participation_phase,
             check: "status IN ('waiting','running','left','cancelled','finished','refunded')"
           )

    create constraint(:room_participations, :refund_amount_consistent,
             check:
               "COALESCE(status <> 'refunded' OR (prize_minor = 0 AND net_minor = 0 AND settlement_operation_id IS NOT NULL), false)"
           )
  end

  def down do
    # Refuse an older schema while refund decisions exist. Never erase them to roll back code.
    drop constraint(:room_participations, :refund_amount_consistent)
    drop constraint(:room_participations, :participation_phase)

    create constraint(:room_participations, :participation_phase,
             check: "status IN ('waiting','running','left','cancelled','finished')"
           )

    drop index(:matches, [:status, :recovery_last_attempt_at])
    drop constraint(:matches, :settlement_receipt_consistent)
    drop constraint(:matches, :terminal_outcome_consistent)
    drop constraint(:matches, :finite_match_phase)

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

    alter table(:matches) do
      remove :refunded_at
      remove :recovery_last_attempt_at
      remove :recovery_error
    end
  end
end
