defmodule Juegamuchachon.Practice do
  @moduledoc "Platform launch eligibility only. Practice simulation has no server runtime or financial result."
  alias Juegamuchachon.{
    Repo,
    Accounts.User,
    Accounts.Scope,
    Rooms.Settings,
    Rooms.GameSettings,
    Games.InternalFixture
  }

  def available?(%Scope{user: %{id: id}}) do
    InternalFixture.enabled?() and match?(%User{}, Repo.get(User, id)) and mode_enabled?()
  end

  def available?(_), do: false

  def available?(%Scope{user: %{id: id}}, "snake-primitive") do
    match?(%User{}, Repo.get(User, id)) and
      Juegamuchachon.Catalog.available?(Juegamuchachon.Catalog.snake_preview(), :practice)
  end

  def available?(%Scope{user: %{id: id}}, "rebulu") do
    match?(%User{}, Repo.get(User, id)) and
      Juegamuchachon.Catalog.available?(Juegamuchachon.Catalog.rebulu(), :practice)
  end

  def available?(%Scope{user: %{id: id}}, "que-bolas") do
    match?(%User{}, Repo.get(User, id)) and
      Juegamuchachon.Catalog.available?(Juegamuchachon.Catalog.que_bolas(), :practice)
  end

  def available?(_, _), do: false

  # The current selected-game settings/profile are shared with future room offers.
  # Reading them does not create an offer, reservation or server simulation.
  def snake_profile do
    settings = GameSettings.get("snake-primitive")

    with {:ok, quote} <-
           Juegamuchachon.Games.SnakeDisplayProfile.quote(
             Map.take(settings, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
           ),
         do: Juegamuchachon.Games.SnakeDisplayProfile.freeze(quote)
  end

  defp mode_enabled? do
    gate = Repo.get(Settings, 1) || %Settings{}
    gate.practice_enabled and GameSettings.get("internal-integration", gate).practice_enabled
  end
end
