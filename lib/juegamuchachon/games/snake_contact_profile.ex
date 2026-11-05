defmodule Juegamuchachon.Games.SnakeContactProfile do
  @moduledoc "Immutable swept contact variant; saved boundary, boost and duel rules retain their meaning."
  alias Juegamuchachon.Games.SnakeComebackProfile
  @rules "snake-contact-rules-v1"

  def quote(attrs \\ %{}) do
    with {:ok, quote} <- SnakeComebackProfile.quote(attrs),
         do: {:ok, %{quote | rules_version: @rules}}
  end

  def freeze(room) do
    with {:ok, c} <-
           SnakeComebackProfile.freeze(Map.put(room, :rules_version, "snake-comeback-rules-v1")),
         true <- room.rules_version == @rules do
      {:ok,
       Map.merge(c, %{
         "adapter" => "snake-contact-v1",
         "rules_version" => @rules,
         "contact_version" => "swept-head-body-v1",
         "contact_radius" => 14,
         "head_contact_radius" => 16
       })}
    else
      _ -> {:error, :unsupported_contract}
    end
  end

  def valid?(contract, room), do: freeze(room) == {:ok, contract}

  def valid_contract?(c) when is_map(c) and not is_struct(c) do
    room = %{
      game_key: c["game_key"],
      game_release: c["game_release"],
      min_players: c["min_players"],
      max_players: c["max_players"],
      entry_minor: c["entry_minor"],
      fee_basis_points: c["fee_basis_points"],
      fee_version: c["fee_version"],
      rules_version: c["rules_version"],
      start_after_seconds: 180
    }

    valid?(c, room)
  end

  def valid_contract?(_), do: false
  defdelegate receipt_version(c), to: SnakeComebackProfile
  defdelegate schedule(c, n), to: SnakeComebackProfile
  defdelegate distribution(c, outcome, ps, pool, fee, entry), to: SnakeComebackProfile

  def validate_outcome(outcome, c, roster) when is_map(outcome) and not is_struct(outcome) do
    if outcome["rules_version"] == @rules do
      SnakeComebackProfile.validate_outcome(
        Map.put(outcome, "rules_version", "snake-comeback-rules-v1"),
        c,
        roster
      )
    else
      {:error, :invalid_outcome}
    end
  end

  def validate_outcome(_, _, _), do: {:error, :invalid_outcome}
end
