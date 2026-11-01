defmodule Juegamuchachon.Repo.Migrations.AddPaymentRetryOrder do
  use Ecto.Migration

  def change do
    alter table(:wallet_operations) do
      add :last_attempt_at, :utc_datetime_usec
    end
  end
end
