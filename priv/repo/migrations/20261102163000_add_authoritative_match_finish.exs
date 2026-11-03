defmodule Juegamuchachon.Repo.Migrations.AddAuthoritativeMatchFinish do
  use Ecto.Migration

  def change do
    alter table(:matches) do
      add :runtime_started_at, :utc_datetime_usec
      add :finished_at, :utc_datetime_usec
    end

    # Historical outcomes have no proven runtime/wall-clock pairing. Keep them
    # readable without inventing a finish instant from room start/save/payment.
    create constraint(:matches, :authoritative_finish_consistent,
             check:
               "finished_at IS NULL OR (runtime_started_at IS NOT NULL AND finished_at >= runtime_started_at AND outcome IS NOT NULL AND status IN ('pending_settlement','settled','refunded'))"
           )

    create index(:matches, [:finished_at],
             where: "status = 'settled' AND finished_at IS NOT NULL"
           )
  end
end
