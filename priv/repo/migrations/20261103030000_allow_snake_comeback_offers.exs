defmodule Juegamuchachon.Repo.Migrations.AllowSnakeComebackOffers do
  use Ecto.Migration

  def up do
    # Append the exact new variant. Preserve any independently introduced
    # configured-offer branch when development worktrees apply in either order.
    execute """
    DO $$
    DECLARE previous_check text;
    DECLARE duration_guard text := '';
    BEGIN
      SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_check
        FROM pg_constraint WHERE conrelid = 'rooms'::regclass AND conname = 'room_quote_bounds';
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rooms' AND column_name = 'duration_seconds' AND table_schema = current_schema()) THEN
        duration_guard := ' AND duration_seconds IS NULL';
      END IF;
      ALTER TABLE rooms DROP CONSTRAINT room_quote_bounds;
      EXECUTE 'ALTER TABLE rooms ADD CONSTRAINT room_quote_bounds CHECK ((game_key <> ''snake-primitive'' OR game_release IS NOT NULL) AND ((' || previous_check || ') OR (' ||
        'status IN (''waiting'',''running'',''cancelled'',''finished'') AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180 AND game_key = ''snake-primitive'' AND game_release IS NOT NULL AND game_release = ''0.1.0'' AND entry_minor % 100 = 0 AND fee_version = ''snake-adaptive-fee-v1'' AND rules_version = ''snake-comeback-rules-v1''' || duration_guard || ')))';
    END $$;
    """
  end

  def down do
    raise "Comeback offers preserve saved rules; drain and use a compatible reader before rollback"
  end
end
