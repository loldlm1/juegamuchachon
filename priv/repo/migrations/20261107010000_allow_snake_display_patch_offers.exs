defmodule Juegamuchachon.Repo.Migrations.AllowSnakeDisplayPatchOffers do
  use Ecto.Migration

  def up do
    execute """
    DO $$
    DECLARE previous_check text;
    DECLARE patch_offer text := 'status IN (''waiting'',''running'',''cancelled'',''finished'') AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180 AND game_key = ''snake-primitive'' AND game_release IS NOT NULL AND game_release = ''0.5.2'' AND entry_minor % 100 = 0 AND fee_version = ''snake-adaptive-fee-v1'' AND rules_version = ''snake-configured-feedback-rules-v1'' AND duration_seconds IS NOT NULL AND duration_seconds BETWEEN 30 AND 300';
    BEGIN
      SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_check
        FROM pg_constraint WHERE conrelid = 'rooms'::regclass AND conname = 'room_quote_bounds';
      IF position('snake-configured-feedback-rules-v1' IN previous_check) = 0 THEN
        RAISE EXCEPTION 'Apply saved feedback offer constraints before display patch offers';
      END IF;
      ALTER TABLE rooms DROP CONSTRAINT room_quote_bounds;
      EXECUTE 'ALTER TABLE rooms ADD CONSTRAINT room_quote_bounds CHECK ((' || previous_check || ') OR (' || patch_offer || '))';
      -- Rules/settings are unchanged; every existing offer and match keeps its saved release.
    END $$;
    """
  end

  def down do
    raise "Display patch offers preserve saved releases; drain and use a compatible forward reader"
  end
end
