defmodule Juegamuchachon.Repo.Migrations.AddPrivateMockTransferReceipts do
  use Ecto.Migration

  def change do
    create table(:mock_transfer_receipts, primary_key: false) do
      add :id, :uuid, primary_key: true
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :kind, :string, null: false
      add :amount_minor, :bigint, null: false
      add :currency, :string, null: false, default: "VES_TEST"
      add :outcome, :string, null: false
      timestamps(type: :utc_datetime)
    end

    create constraint(:mock_transfer_receipts, :mock_transfer_bounds,
             check:
               "kind IN ('recharge','withdrawal') AND outcome IN ('pending','completed','failed') AND currency='VES_TEST' AND amount_minor BETWEEN 1 AND 9000000000000"
           )
  end
end
