defmodule Juegamuchachon.Repo.Migrations.AllowBolasAuthoritativeOffers do
  use Ecto.Migration

  def up do
    # Extend the actual retained predicates: all old 12-player releases survive.
    execute """
    DO $$
    DECLARE previous_check text;
    DECLARE previous_settings text;
    DECLARE offer text := 'game_key = ''que-bolas'' AND game_release IS NOT NULL AND game_release = ''0.1.0'' AND status IN (''waiting'',''running'',''cancelled'',''finished'') AND min_players = 2 AND max_players BETWEEN 2 AND 6 AND entry_minor > 0 AND entry_minor % 100 = 0 AND entry_minor::numeric * 6 <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 60 AND duration_seconds IS NOT NULL AND duration_seconds = 180 AND fee_version = ''bolas-adaptive-fee-v1'' AND rules_version = ''bolas-source-logical-drop-groups-finite-pressure-v1''';
    DECLARE settings text := 'game_key = ''que-bolas'' AND gate_id = 1 AND max_active_rooms BETWEEN 1 AND 100 AND min_players = 2 AND max_players BETWEEN 2 AND 6 AND entry_minor > 0 AND entry_minor % 100 = 0 AND entry_minor::numeric * 6 <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND duration_seconds = 180 AND fee_version = ''bolas-adaptive-fee-v1'' AND rules_version = ''bolas-source-logical-drop-groups-finite-pressure-v1''';
    BEGIN
      SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_check
        FROM pg_constraint WHERE conrelid = 'rooms'::regclass AND conname = 'room_quote_bounds';
      SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_settings
        FROM pg_constraint WHERE conrelid = 'game_room_settings'::regclass AND conname = 'game_room_settings_bounds';
      ALTER TABLE rooms DROP CONSTRAINT room_quote_bounds;
      EXECUTE 'ALTER TABLE rooms ADD CONSTRAINT room_quote_bounds CHECK ((' || previous_check || ') OR (' || offer || '))';
      ALTER TABLE game_room_settings DROP CONSTRAINT game_room_settings_bounds;
      EXECUTE 'ALTER TABLE game_room_settings ADD CONSTRAINT game_room_settings_bounds CHECK ((' || previous_settings || ') OR (' || settings || '))';
    END $$;
    """
  end

  def down, do: raise("Bolas saved contracts require a compatible forward reader")
end
