defmodule Juegamuchachon.Games.Contracts do
  @moduledoc "Fixed game/profile selection for saved rules and authoritative outcomes."
  alias Juegamuchachon.Games.Integration

  def freeze(room) do
    with {:ok, profile} <- Integration.profile(room), do: profile.freeze(room)
  end

  # Supported readers do not depend on current settings or execution switches.
  def valid?(contract, room) do
    with {:ok, profile} <- Integration.profile(room),
         true <- profile.valid?(contract, room) do
      true
    else
      _ -> false
    end
  end

  def validate_outcome(outcome, contract, roster) do
    with {:ok, profile} <- Integration.contract_profile(contract),
         true <- profile.valid_contract?(contract) do
      profile.validate_outcome(outcome, contract, roster)
    else
      _ -> {:error, :invalid_outcome}
    end
  end

  def distribution(contract, outcome, participants, pool, fee, entry) do
    with {:ok, profile} <- Integration.contract_profile(contract),
         true <- profile.valid_contract?(contract) do
      {:ok, profile.distribution(contract, outcome, participants, pool, fee, entry)}
    else
      _ -> {:error, :unsupported_contract}
    end
  end

  def receipt_version(contract) do
    {:ok, profile} = Integration.contract_profile(contract)
    profile.receipt_version(contract)
  end
end
