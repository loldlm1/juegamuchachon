defmodule Juegamuchachon.Repo.Migrations.CreateExactWallets do
  use Ecto.Migration

  def up do
    create table(:wallets, primary_key: false) do
      add :user_id, references(:users), primary_key: true
      add :available_minor, :bigint, null: false, default: 0
      add :reserved_minor, :bigint, null: false, default: 0
      timestamps(type: :utc_datetime)
    end

    create constraint(:wallets, :wallet_amount_bounds,
             check:
               "available_minor BETWEEN 0 AND 9000000000000 AND reserved_minor BETWEEN 0 AND 9000000000000"
           )

    create table(:wallet_operations, primary_key: false) do
      add :id, :uuid, primary_key: true
      add :user_id, references(:users), null: false
      add :kind, :string, null: false
      add :status, :string, null: false
      add :amount_minor, :bigint, null: false
      add :currency, :string, null: false, default: "VES_TEST"
      timestamps(type: :utc_datetime)
    end

    create constraint(:wallet_operations, :operation_amount_bounds,
             check: "amount_minor BETWEEN 1 AND 9000000000000 AND currency = 'VES_TEST'"
           )

    create index(:wallet_operations, [:user_id, :inserted_at])

    create table(:ledger_entries) do
      add :operation_id, references(:wallet_operations, type: :uuid, on_delete: :delete_all),
        null: false

      add :account, :string, null: false
      add :delta_minor, :bigint, null: false
      timestamps(type: :utc_datetime, updated_at: false)
    end

    create index(:ledger_entries, [:operation_id])
    create index(:ledger_entries, [:account])

    create constraint(:ledger_entries, :ledger_nonzero_delta,
             check: "delta_minor <> 0 AND delta_minor BETWEEN -9000000000000 AND 9000000000000"
           )

    execute """
    CREATE FUNCTION verify_ledger_balance() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE target uuid;
    BEGIN
      target := COALESCE(NEW.operation_id, OLD.operation_id);
      IF (SELECT COALESCE(SUM(delta_minor), 0) FROM ledger_entries WHERE operation_id = target) <> 0 THEN
        RAISE EXCEPTION 'unbalanced ledger operation' USING ERRCODE = '23514';
      END IF;
      IF TG_OP = 'UPDATE' AND OLD.operation_id IS DISTINCT FROM NEW.operation_id THEN
        IF (SELECT COALESCE(SUM(delta_minor), 0) FROM ledger_entries WHERE operation_id = OLD.operation_id) <> 0 THEN
          RAISE EXCEPTION 'unbalanced original ledger operation' USING ERRCODE = '23514';
        END IF;
      END IF;
      RETURN NULL;
    END;
    $$;
    """

    execute """
    CREATE CONSTRAINT TRIGGER balanced_ledger_operation
    AFTER INSERT OR UPDATE OR DELETE ON ledger_entries
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verify_ledger_balance();
    """
  end

  def down do
    drop table(:ledger_entries)
    execute "DROP FUNCTION verify_ledger_balance()"
    drop table(:wallet_operations)
    drop table(:wallets)
  end
end
