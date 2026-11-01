defmodule Juegamuchachon.Repo.Migrations.AddSimulatedWithdrawals do
  use Ecto.Migration

  def change do
    alter table(:wallet_operations) do
      add :parent_id, references(:wallet_operations, type: :uuid, on_delete: :delete_all)
    end

    create unique_index(:wallet_operations, [:parent_id], where: "parent_id IS NOT NULL")
    create index(:wallet_operations, [:status, :inserted_at], where: "kind = 'withdrawal'")
  end
end
