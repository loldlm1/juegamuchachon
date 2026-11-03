defmodule Juegamuchachon.Repo.Migrations.ScopeGameSettings do
  use Ecto.Migration

  def up do
    create table(:game_room_settings, primary_key: false) do
      add :game_key, :string, primary_key: true
      add :gate_id, references(:room_settings, on_delete: :delete_all), null: false, default: 1
      add :max_active_rooms, :integer, null: false
      add :practice_enabled, :boolean, null: false
      add :competition_enabled, :boolean, null: false
      add :min_players, :integer, null: false
      add :max_players, :integer, null: false
      add :entry_minor, :bigint, null: false
      add :fee_basis_points, :integer, null: false
      add :fee_version, :string, null: false
      add :rules_version, :string, null: false
      add :duration_seconds, :integer, null: false
      timestamps(type: :utc_datetime)
    end

    create constraint(:game_room_settings, :game_room_settings_bounds,
             check:
               "gate_id = 1 AND game_key IN ('internal-integration','snake-primitive') AND max_active_rooms BETWEEN 1 AND 100 AND min_players = 2 AND max_players BETWEEN 2 AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND ((game_key = 'internal-integration' AND duration_seconds IN (10,90)) OR (game_key = 'snake-primitive' AND duration_seconds BETWEEN 30 AND 300 AND entry_minor % 100 = 0 AND rules_version IN ('snake-configured-rules-v1','snake-configured-comeback-rules-v1') AND fee_version = 'snake-adaptive-fee-v1'))"
           )

    # Copy only future fixture defaults. Never rewrite a room, contract or receipt.
    execute """
    INSERT INTO game_room_settings (game_key,gate_id,max_active_rooms,practice_enabled,competition_enabled,min_players,max_players,entry_minor,fee_basis_points,fee_version,rules_version,duration_seconds,inserted_at,updated_at)
    SELECT 'internal-integration',id,max_active_rooms,practice_enabled,competition_enabled,min_players,max_players,entry_minor,fee_basis_points,fee_version,rules_version,CASE WHEN rules_version='fixture-rules-short-v1' THEN 10 ELSE 90 END,inserted_at,updated_at FROM room_settings WHERE id=1
    """

    alter table(:rooms), do: add(:duration_seconds, :integer)
    # Extend the live constraint rather than replacing it with a stale branch's
    # list. This composes with the independently introduced comeback rule.
    execute """
    DO $$ DECLARE old_check text; BEGIN
      SELECT pg_get_expr(conbin, conrelid) INTO old_check FROM pg_constraint WHERE conrelid='rooms'::regclass AND conname='room_quote_bounds';
      ALTER TABLE rooms DROP CONSTRAINT room_quote_bounds;
      EXECUTE 'ALTER TABLE rooms ADD CONSTRAINT room_quote_bounds CHECK ((game_key <> ''snake-primitive'' OR game_release IS NOT NULL) AND ((duration_seconds IS NULL AND (' || old_check || ')) OR (game_key = ''snake-primitive'' AND game_release = ''0.1.0'' AND status IN (''waiting'',''running'',''cancelled'',''finished'') AND min_players = 2 AND max_players BETWEEN 2 AND 12 AND entry_minor > 0 AND entry_minor % 100 = 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180 AND duration_seconds IS NOT NULL AND duration_seconds BETWEEN 30 AND 300 AND rules_version IN (''snake-configured-rules-v1'',''snake-configured-comeback-rules-v1'') AND fee_version = ''snake-adaptive-fee-v1'')))';
    END $$;
    """
  end

  def down, do: raise("Game settings and saved conditions require compatible forward migrations")
end
