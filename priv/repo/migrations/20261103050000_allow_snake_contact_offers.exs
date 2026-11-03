defmodule Juegamuchachon.Repo.Migrations.AllowSnakeContactOffers do
  use Ecto.Migration

  def up do
    # Canonical050000 follows the accepted per-game040000 schema. Retain the
    # actual prior constraint expressions, including independently composed030000.
    execute """
    DO $$
    DECLARE previous_check text;
    DECLARE previous_child_check text;
    DECLARE common_contact text := 'status IN (''waiting'',''running'',''cancelled'',''finished'') AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180 AND game_key = ''snake-primitive'' AND game_release IS NOT NULL AND game_release = ''0.1.0'' AND entry_minor % 100 = 0 AND fee_version = ''snake-adaptive-fee-v1''';
    BEGIN
      IF to_regclass('game_room_settings') IS NULL OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'rooms' AND column_name = 'duration_seconds'
      ) THEN
        RAISE EXCEPTION 'Apply per-game settings040000 before contact offers050000';
      END IF;
      SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_check
        FROM pg_constraint WHERE conrelid = 'rooms'::regclass AND conname = 'room_quote_bounds';
      SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_child_check
        FROM pg_constraint WHERE conrelid = 'game_room_settings'::regclass AND conname = 'game_room_settings_bounds';
      IF position('snake-configured-comeback-rules-v1' IN previous_child_check) = 0 THEN
        RAISE EXCEPTION 'Missing saved configured comeback settings constraint';
      END IF;
      ALTER TABLE rooms DROP CONSTRAINT room_quote_bounds;
      EXECUTE 'ALTER TABLE rooms ADD CONSTRAINT room_quote_bounds CHECK ((game_key <> ''snake-primitive'' OR game_release IS NOT NULL) AND ((' || previous_check || ') OR (' || common_contact || ' AND rules_version = ''snake-contact-rules-v1'' AND duration_seconds IS NULL) OR (' || common_contact || ' AND rules_version = ''snake-configured-contact-rules-v1'' AND duration_seconds IS NOT NULL AND duration_seconds BETWEEN 30 AND 300)))';
      ALTER TABLE game_room_settings DROP CONSTRAINT game_room_settings_bounds;
      EXECUTE 'ALTER TABLE game_room_settings ADD CONSTRAINT game_room_settings_bounds CHECK ((' || previous_child_check || ') OR (' || replace(previous_child_check, quote_literal('snake-configured-comeback-rules-v1'), quote_literal('snake-configured-contact-rules-v1')) || '))';
    END $$;
    """
  end

  def down do
    raise "Contact offers preserve saved rules; drain and use a compatible reader before rollback"
  end
end
