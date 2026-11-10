defmodule Juegamuchachon.Games.Integration do
  @moduledoc "Explicit supported game/profile decisions. No runtime registration or uploaded code."
  alias Juegamuchachon.Catalog.Game

  alias Juegamuchachon.Games.{
    Bolas,
    BolasProfile,
    FiniteFixture,
    FixtureProfile,
    InternalFixture,
    Rebulu,
    RebuluProfile,
    Snake,
    SnakeBoost,
    SnakePreview,
    SnakeProfile,
    SnakeAdaptiveProfile,
    SnakeConfiguredProfile,
    SnakeComebackProfile,
    SnakeContactProfile,
    SnakeSteeringProfile,
    SnakeImpulsoProfile,
    SnakeCoilingProfile,
    SnakeFeedbackProfile,
    SnakeCameraProfile,
    SnakeDisplayProfile
  }

  def enabled?,
    do:
      enabled?("internal-integration") or enabled?("snake-primitive") or enabled?("rebulu") or
        enabled?("que-bolas")

  def enabled?(%{game_key: key}), do: enabled?(key)
  def enabled?("internal-integration"), do: InternalFixture.enabled?()
  def enabled?("snake-primitive"), do: SnakePreview.enabled?()
  def enabled?("rebulu"), do: Rebulu.enabled?()
  def enabled?("que-bolas"), do: Bolas.enabled?()
  def enabled?(_), do: false

  def catalog_key(%Game{id: nil, slug: "ejemplo-staging"}), do: {:ok, "internal-integration"}
  def catalog_key(%Game{id: nil, slug: "serpientes-preview"}), do: {:ok, "snake-primitive"}
  def catalog_key(%Game{id: nil, slug: "rebulu"}), do: {:ok, "rebulu"}
  def catalog_key(%Game{id: nil, slug: "que-bolas"}), do: {:ok, "que-bolas"}
  def catalog_key(_), do: {:error, :unsupported_game}

  # Static readers remain available for supported saved contracts even when
  # execution is disabled. Callers separately enforce the game's environment.
  def profile(%{game_key: "internal-integration"}), do: {:ok, FixtureProfile}

  def profile(%{
        game_key: "que-bolas",
        game_release: "0.1.0",
        rules_version: "bolas-source-logical-drop-groups-finite-pressure-v1"
      }),
      do: {:ok, BolasProfile}

  def profile(%{
        game_key: "rebulu",
        game_release: "0.1.0",
        rules_version: "rebulu-source-batches-fifo-v1"
      }),
      do: {:ok, RebuluProfile}

  def profile(%{
        game_key: "snake-primitive",
        game_release: "0.5.2",
        rules_version: "snake-configured-feedback-rules-v1"
      }),
      do: {:ok, SnakeDisplayProfile}

  def profile(%{
        game_key: "snake-primitive",
        game_release: "0.5.1",
        rules_version: "snake-configured-feedback-rules-v1"
      }),
      do: {:ok, SnakeCameraProfile}

  def profile(%{
        game_key: "snake-primitive",
        rules_version: "snake-configured-feedback-rules-v1"
      }),
      do: {:ok, SnakeFeedbackProfile}

  def profile(%{game_key: "snake-primitive", rules_version: "snake-configured-coiling-rules-v1"}),
    do: {:ok, SnakeCoilingProfile}

  def profile(%{game_key: "snake-primitive", rules_version: "snake-configured-impulso-rules-v1"}),
    do: {:ok, SnakeImpulsoProfile}

  def profile(%{
        game_key: "snake-primitive",
        rules_version: "snake-configured-steering-rules-v1"
      }),
      do: {:ok, SnakeSteeringProfile}

  def profile(%{game_key: "snake-primitive", rules_version: "snake-contact-rules-v1"}),
    do: {:ok, SnakeContactProfile}

  def profile(%{game_key: "snake-primitive", rules_version: "snake-comeback-rules-v1"}),
    do: {:ok, SnakeComebackProfile}

  def profile(%{game_key: "snake-primitive", rules_version: rules})
      when rules in [
             "snake-configured-rules-v1",
             "snake-configured-comeback-rules-v1",
             "snake-configured-contact-rules-v1"
           ],
      do: {:ok, SnakeConfiguredProfile}

  def profile(%{game_key: "snake-primitive", rules_version: "snake-adaptive-boost-rules-v1"}),
    do: {:ok, SnakeAdaptiveProfile}

  def profile(%{game_key: "snake-primitive"}), do: {:ok, SnakeProfile}
  def profile(_), do: {:error, :unsupported_contract}

  def contract_profile(%{"adapter" => "finite-fixture-v1"}), do: {:ok, FixtureProfile}
  def contract_profile(%{"adapter" => "bolas-authoritative-v1"}), do: {:ok, BolasProfile}
  def contract_profile(%{"adapter" => "rebulu-authoritative-v1"}), do: {:ok, RebuluProfile}
  def contract_profile(%{"adapter" => "snake-preview-v1"}), do: {:ok, SnakeProfile}
  def contract_profile(%{"adapter" => "snake-adaptive-boost-v1"}), do: {:ok, SnakeAdaptiveProfile}

  def contract_profile(%{"adapter" => "snake-configured-feedback-v1", "game_release" => "0.5.2"}),
    do: {:ok, SnakeDisplayProfile}

  def contract_profile(%{"adapter" => "snake-configured-feedback-v1", "game_release" => "0.5.1"}),
    do: {:ok, SnakeCameraProfile}

  def contract_profile(%{"adapter" => "snake-configured-feedback-v1"}),
    do: {:ok, SnakeFeedbackProfile}

  def contract_profile(%{"adapter" => "snake-configured-coiling-v1"}),
    do: {:ok, SnakeCoilingProfile}

  def contract_profile(%{"adapter" => "snake-configured-impulso-v1"}),
    do: {:ok, SnakeImpulsoProfile}

  def contract_profile(%{"adapter" => "snake-configured-steering-v1"}),
    do: {:ok, SnakeSteeringProfile}

  def contract_profile(%{"adapter" => adapter})
      when adapter in [
             "snake-configured-v1",
             "snake-configured-comeback-v1",
             "snake-configured-contact-v1"
           ],
      do: {:ok, SnakeConfiguredProfile}

  def contract_profile(%{"adapter" => "snake-comeback-v1"}), do: {:ok, SnakeComebackProfile}
  def contract_profile(%{"adapter" => "snake-contact-v1"}), do: {:ok, SnakeContactProfile}
  def contract_profile(_), do: {:error, :unsupported_contract}

  def adapter(%{"adapter" => "bolas-authoritative-v1"} = contract) do
    if BolasProfile.valid_contract?(contract),
      do: {:ok, Bolas},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "rebulu-authoritative-v1"} = contract) do
    if RebuluProfile.valid_contract?(contract),
      do: {:ok, Rebulu},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "snake-preview-v1"} = contract) do
    if SnakeProfile.valid_contract?(contract),
      do: {:ok, Snake},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "snake-adaptive-boost-v1"} = contract) do
    if SnakeAdaptiveProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(
        %{"adapter" => "snake-configured-feedback-v1", "game_release" => "0.5.2"} = contract
      ) do
    if SnakeDisplayProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(
        %{"adapter" => "snake-configured-feedback-v1", "game_release" => "0.5.1"} = contract
      ) do
    if SnakeCameraProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "snake-configured-feedback-v1"} = contract) do
    if SnakeFeedbackProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "snake-configured-coiling-v1"} = contract) do
    if SnakeCoilingProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "snake-configured-impulso-v1"} = contract) do
    if SnakeImpulsoProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "snake-configured-steering-v1"} = contract) do
    if SnakeSteeringProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => adapter} = contract)
      when adapter in [
             "snake-configured-v1",
             "snake-configured-comeback-v1",
             "snake-configured-contact-v1"
           ] do
    if SnakeConfiguredProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "snake-comeback-v1"} = contract) do
    if SnakeComebackProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(%{"adapter" => "snake-contact-v1"} = contract) do
    if SnakeContactProfile.valid_contract?(contract),
      do: {:ok, SnakeBoost},
      else: {:error, :unsupported_contract}
  end

  def adapter(contract) do
    with {:ok, FixtureProfile} <- contract_profile(contract),
         true <- FixtureProfile.valid_contract?(contract) do
      {:ok, FiniteFixture}
    else
      _ -> {:error, :unsupported_contract}
    end
  end
end
