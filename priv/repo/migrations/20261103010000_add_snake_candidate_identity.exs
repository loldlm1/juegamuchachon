defmodule Juegamuchachon.Repo.Migrations.AddSnakeCandidateIdentity do
  use Ecto.Migration

  def up do
    alter table(:rooms), do: add(:game_release, :string)
    drop constraint(:rooms, :room_quote_bounds)

    create constraint(:rooms, :room_quote_bounds,
             check:
               "status IN ('waiting','running','cancelled','finished') AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180 AND ((game_key = 'internal-integration' AND game_release IS NULL) OR (game_key = 'snake-primitive' AND game_release IS NOT NULL AND game_release = '0.1.0' AND max_players = 2 AND entry_minor = 10000 AND fee_basis_points = 1500 AND fee_version = 'snake-preview-fee-v1' AND rules_version = 'snake-preview-rules-v1'))"
           )
  end

  def down do
    # A deployed candidate offer is history, not disposable rollback data.
    drop constraint(:rooms, :room_quote_bounds)

    create constraint(:rooms, :room_quote_bounds,
             check:
               "game_key = 'internal-integration' AND status IN ('waiting','running','cancelled','finished') AND min_players = 2 AND max_players BETWEEN min_players AND 12 AND entry_minor > 0 AND entry_minor::numeric * max_players <= 9000000000000 AND fee_basis_points BETWEEN 0 AND 10000 AND start_after_seconds = 180"
           )

    alter table(:rooms), do: remove(:game_release)
  end
end
