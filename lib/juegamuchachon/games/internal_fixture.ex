defmodule Juegamuchachon.Games.InternalFixture do
  @moduledoc "Private deterministic admission contract; never a published Juego or outcome/award selector."
  def enabled? do
    Application.get_env(:juegamuchachon, :environment) in [:test, :staging] and
      (Application.get_env(:juegamuchachon, :rooms_fixture_enabled, false) or
         System.get_env("ROOMS_FIXTURE_ENABLED") == "true")
  end

  # Supported executable contracts; operator-only metadata snapshots may retain
  # other labels without making those labels executable or publicly available.
  def supported_rules, do: ["fixture-rules-v1", "fixture-rules-short-v1"]

  def quote(settings) do
    settings
    |> Map.from_struct()
    |> Map.take([
      :min_players,
      :max_players,
      :entry_minor,
      :fee_basis_points,
      :fee_version,
      :rules_version
    ])
    |> Map.merge(%{game_key: "internal-integration", start_after_seconds: 180})
  end
end
