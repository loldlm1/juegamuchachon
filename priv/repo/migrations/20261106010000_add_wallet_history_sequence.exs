defmodule Juegamuchachon.Repo.Migrations.AddWalletHistorySequence do
  use Ecto.Migration

  def up do
    execute "ALTER TABLE wallet_operations ADD COLUMN history_sequence bigint GENERATED ALWAYS AS IDENTITY"

    execute """
    CREATE FUNCTION preserve_wallet_history_sequence() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NEW.history_sequence IS DISTINCT FROM OLD.history_sequence THEN
        RAISE EXCEPTION 'immutable wallet history sequence' USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END;
    $$;
    """

    execute """
    CREATE TRIGGER immutable_wallet_history_sequence BEFORE UPDATE ON wallet_operations
    FOR EACH ROW EXECUTE FUNCTION preserve_wallet_history_sequence();
    """
  end

  def down do
    execute "DROP TRIGGER immutable_wallet_history_sequence ON wallet_operations"
    execute "DROP FUNCTION preserve_wallet_history_sequence()"
    execute "ALTER TABLE wallet_operations DROP COLUMN history_sequence"
  end
end
