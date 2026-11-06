defmodule Juegamuchachon.Repo.Migrations.AllowSnakeFeedbackOffers do
  use Ecto.Migration

  def up do
    execute """
    DO $$
    DECLARE previous_check text;
    DECLARE previous_child_check text;
    DECLARE feedback_offer text := 'status IN (''waiting'',''running'',''cancelled'',''finished'') AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180 AND game_key = ''snake-primitive'' AND game_release IS NOT NULL AND game_release = ''0.5.0'' AND entry_minor % 100 = 0 AND fee_version = ''snake-adaptive-fee-v1'' AND rules_version = ''snake-configured-feedback-rules-v1'' AND duration_seconds IS NOT NULL AND duration_seconds BETWEEN 30 AND 300';
    BEGIN
      SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_check
        FROM pg_constraint WHERE conrelid = 'rooms'::regclass AND conname = 'room_quote_bounds';
      SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_child_check
        FROM pg_constraint WHERE conrelid = 'game_room_settings'::regclass AND conname = 'game_room_settings_bounds';
      IF position('snake-configured-coiling-rules-v1' IN previous_check) = 0 OR
         position('snake-configured-coiling-rules-v1' IN previous_child_check) = 0 THEN
        RAISE EXCEPTION 'Apply saved coiling offer constraints before feedback offers';
      END IF;
      ALTER TABLE rooms DROP CONSTRAINT room_quote_bounds;
      EXECUTE 'ALTER TABLE rooms ADD CONSTRAINT room_quote_bounds CHECK ((' || previous_check || ') OR (' || feedback_offer || '))';
      ALTER TABLE game_room_settings DROP CONSTRAINT game_room_settings_bounds;
      EXECUTE 'ALTER TABLE game_room_settings ADD CONSTRAINT game_room_settings_bounds CHECK ((' || previous_child_check || ') OR (' || replace(previous_child_check, quote_literal('snake-configured-coiling-rules-v1'), quote_literal('snake-configured-feedback-rules-v1')) || '))';
      -- Only future offered conditions advance. Existing rooms/matches keep their release/rules.
      UPDATE game_room_settings
        SET rules_version = 'snake-configured-feedback-rules-v1', updated_at = timezone('UTC', now())
        WHERE game_key = 'snake-primitive' AND rules_version IN
          ('snake-configured-rules-v1', 'snake-configured-comeback-rules-v1', 'snake-configured-contact-rules-v1', 'snake-configured-steering-rules-v1', 'snake-configured-impulso-rules-v1', 'snake-configured-coiling-rules-v1');
    END $$;
    """
  end

  def down do
    raise "Feedback offers preserve saved releases; drain and use a compatible forward reader"
  end
end
