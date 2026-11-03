defmodule Juegamuchachon.Games.SnakePreview do
  @moduledoc "Immutable, explicitly incomplete two-player development candidate; never ordinary publication."

  def enabled? do
    Application.get_env(:juegamuchachon, :environment) in [:dev, :test] and
      Application.get_env(:juegamuchachon, :snake_preview_enabled, false)
  end

  def quote do
    %{
      game_key: "snake-primitive",
      game_release: "0.1.0",
      min_players: 2,
      max_players: 2,
      entry_minor: 10_000,
      fee_basis_points: 1500,
      fee_version: "snake-preview-fee-v1",
      rules_version: "snake-preview-rules-v1",
      start_after_seconds: 180
    }
  end
end
