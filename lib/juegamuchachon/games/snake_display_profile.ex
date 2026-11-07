defmodule Juegamuchachon.Games.SnakeDisplayProfile do
  @moduledoc "Immutable 0.5.2 idempotent display patch; saved 0.5.0 mechanics and conditions remain unchanged."
  alias Juegamuchachon.Games.SnakeFeedbackProfile, as: Feedback
  @rules "snake-configured-feedback-rules-v1"

  def quote(attrs \\ %{}) do
    with {:ok, quote} <- Feedback.quote(attrs), do: {:ok, %{quote | game_release: "0.5.2"}}
  end

  def freeze(%{game_release: "0.5.2", rules_version: @rules} = room) do
    with {:ok, contract} <- Feedback.freeze(%{room | game_release: "0.5.0"}),
         do: {:ok, Map.put(contract, "game_release", "0.5.2")}
  end

  def freeze(_), do: {:error, :unsupported_contract}
  def valid?(contract, room), do: freeze(room) == {:ok, contract}

  def valid_contract?(%{"game_release" => "0.5.2"} = contract) when not is_struct(contract),
    do: Feedback.valid_contract?(Map.put(contract, "game_release", "0.5.0"))

  def valid_contract?(_), do: false
  defdelegate receipt_version(contract), to: Feedback
  defdelegate distribution(contract, outcome, participants, pool, fee, entry), to: Feedback
  defdelegate schedule(contract, count), to: Feedback
  defdelegate validate_outcome(outcome, contract, roster), to: Feedback
end
