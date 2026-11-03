defmodule Juegamuchachon.Games.SnakePreview do
  @moduledoc "Fixed snake execution capability: isolated development preview or explicit staging opt-in."

  def enabled? do
    case Application.get_env(:juegamuchachon, :environment) do
      environment when environment in [:dev, :test] ->
        Application.get_env(:juegamuchachon, :snake_preview_enabled, false)

      :staging ->
        Application.get_env(:juegamuchachon, :snake_staging_enabled, false)

      _ ->
        false
    end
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
