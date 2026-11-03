defmodule Juegamuchachon.Games.Integration do
  @moduledoc "Explicit supported game/profile decisions. No runtime registration or uploaded code."
  alias Juegamuchachon.Catalog.Game
  alias Juegamuchachon.Games.{FiniteFixture, FixtureProfile, InternalFixture}

  def enabled?, do: enabled?("internal-integration")
  def enabled?(%{game_key: key}), do: enabled?(key)
  def enabled?("internal-integration"), do: InternalFixture.enabled?()
  def enabled?(_), do: false

  def catalog_key(%Game{id: nil, slug: "ejemplo-staging"}), do: {:ok, "internal-integration"}
  def catalog_key(_), do: {:error, :unsupported_game}

  # Static readers remain available for supported saved contracts even when
  # execution is disabled. Callers separately enforce the game's environment.
  def profile(%{game_key: "internal-integration"}), do: {:ok, FixtureProfile}
  def profile(_), do: {:error, :unsupported_contract}

  def contract_profile(%{"adapter" => "finite-fixture-v1"}), do: {:ok, FixtureProfile}
  def contract_profile(_), do: {:error, :unsupported_contract}

  def adapter(contract) do
    with {:ok, FixtureProfile} <- contract_profile(contract),
         true <- FixtureProfile.valid_contract?(contract) do
      {:ok, FiniteFixture}
    else
      _ -> {:error, :unsupported_contract}
    end
  end
end
