defmodule Juegamuchachon.Repo.Migrations.AllowAdaptiveSnakeOffers do
  use Ecto.Migration

  def up do
    drop constraint(:rooms, :room_quote_bounds)

    create constraint(:rooms, :room_quote_bounds,
             check:
               "status IN ('waiting','running','cancelled','finished') AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180 AND ((game_key = 'internal-integration' AND game_release IS NULL) OR (game_key = 'snake-primitive' AND ((game_release = '0.1.0' AND max_players = 2 AND entry_minor = 10000 AND fee_basis_points = 1500 AND fee_version = 'snake-preview-fee-v1' AND rules_version = 'snake-preview-rules-v1') OR (game_release = '0.2.0' AND entry_minor % 100 = 0 AND fee_version = 'snake-adaptive-fee-v1' AND rules_version = 'snake-adaptive-boost-rules-v1'))))"
           )
  end

  def down do
    # Keep saved offers readable; a destructive schema downgrade is unsupported.
    raise "Adaptive snake offers require compatible readers; drain before a forward migration"
  end
end
