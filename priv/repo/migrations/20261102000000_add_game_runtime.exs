defmodule Juegamuchachon.Repo.Migrations.AddGameRuntime do
  use Ecto.Migration

  def change do
    drop constraint(:matches, :initial_match_phase)

    alter table(:matches) do
      add :runtime_boot_id, :uuid
      add :runtime_instance_id, :uuid
      add :contract, :map
      add :outcome, :map
      add :outcome_saved_at, :utc_datetime
    end

    create constraint(:matches, :finite_match_phase,
             check: "status IN ('running','pending_settlement','interrupted')"
           )

    create constraint(:matches, :terminal_outcome_consistent,
             check:
               "(status = 'pending_settlement' AND outcome IS NOT NULL AND outcome_saved_at IS NOT NULL) OR (status <> 'pending_settlement' AND outcome IS NULL AND outcome_saved_at IS NULL)"
           )
  end
end
