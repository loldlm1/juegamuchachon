defmodule Juegamuchachon.Repo.Migrations.AddAccountMailBudgets do
  use Ecto.Migration

  def change do
    create table(:account_mail_budgets, primary_key: false) do
      add :key, :binary, primary_key: true
      add :kind, :string, null: false
      add :attempts, {:array, :utc_datetime}, null: false
      add :expires_at, :utc_datetime, null: false
    end

    create index(:account_mail_budgets, [:expires_at])

    create index(:users_tokens, [:inserted_at],
             name: :users_tokens_account_mail_expiry,
             where: "context = 'login' OR context LIKE 'change:%'"
           )

    create constraint(:account_mail_budgets, :account_mail_budget_bounds,
             check: """
             octet_length(key) = 32 AND
             ((kind = 'recipient' AND cardinality(attempts) BETWEEN 1 AND 5) OR
              (kind = 'staging' AND cardinality(attempts) BETWEEN 1 AND 100))
             """
           )
  end
end
