defmodule Juegamuchachon.Catalog do
  @moduledoc "Catalog discovery; publishing requires a separately validated game integration."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Catalog.Game, Games.Integration, Rooms.Settings, GameRuntime}

  def list_public_games do
    games = Repo.all(from g in Game, where: g.public, order_by: g.id)
    if example = staging_example(), do: [example | games], else: games
  end

  # Virtual discovery only: no row, publication switch or executable game code.
  def staging_example do
    if Integration.enabled?("internal-integration") do
      %Game{slug: "ejemplo-staging", title: "Ejemplo de staging", category: "Prueba temporal"}
    end
  end

  def staging_example?(%Game{id: nil, slug: "ejemplo-staging"}), do: true
  def staging_example?(_), do: false

  def seed_defaults! do
    Repo.insert!(
      %Game{slug: "personalizado", title: "Juego personalizado", category: "Personalizados"},
      on_conflict: :nothing,
      conflict_target: :slug
    )
  end

  # Persisted catalog flags never publish the future custom game or enable this fixture.
  def available?(game, mode) when mode in [:competition, :practice] do
    with {:ok, key} <- Integration.catalog_key(game), true <- Integration.enabled?(key) do
      settings = Repo.get(Settings, 1) || %Settings{}

      case mode do
        :competition -> settings.competition_enabled and GameRuntime.enabled?()
        :practice -> settings.practice_enabled
      end
    else
      _ -> false
    end
  end
end
