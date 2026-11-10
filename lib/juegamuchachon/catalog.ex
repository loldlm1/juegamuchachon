defmodule Juegamuchachon.Catalog do
  @moduledoc "Catalog discovery; publishing requires a separately validated game integration."
  import Ecto.Query

  alias Juegamuchachon.{
    Repo,
    Catalog.Game,
    Games.Integration,
    Rooms.Settings,
    Rooms.GameSettings,
    GameRuntime
  }

  def list_public_games do
    games = Repo.all(from g in Game, where: g.public, order_by: g.id)
    Enum.reject([rebulu(), que_bolas(), snake_preview(), staging_example() | games], &is_nil/1)
  end

  # Virtual discovery only: no row, publication switch or executable game code.
  def staging_example do
    if Integration.enabled?("internal-integration") do
      %Game{slug: "ejemplo-staging", title: "Ejemplo de staging", category: "Prueba temporal"}
    end
  end

  # Independent release; executable competition is separately capability/mode gated.
  def rebulu,
    do: %Game{
      slug: "rebulu",
      title: "Rebulú",
      category: "Piezas y cascadas · 0.1.0",
      game_release: "0.1.0"
    }

  # Browser-local identity only; paid registration belongs to the later adapter.
  def que_bolas,
    do: %Game{
      slug: "que-bolas",
      title: "¡Qué Bolas!",
      category: "Puntería y grupos · 0.1.0",
      game_release: "0.1.0"
    }

  def que_bolas?(%Game{id: nil, slug: "que-bolas"}), do: true
  def que_bolas?(_), do: false

  def rebulu?(%Game{id: nil, slug: "rebulu"}), do: true
  def rebulu?(_), do: false

  # Discovery remains visible even when the retained backend capability is disabled.
  # A future renderer requires its own approved integration; saved contracts do not.
  def snake_preview do
    %Game{
      slug: "serpientes-preview",
      title: "Culebreo",
      category: "En proyecto",
      game_release: "0.5.2"
    }
  end

  def snake_preview?(%Game{id: nil, slug: "serpientes-preview"}), do: true
  def snake_preview?(_), do: false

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

  def available?(%Game{slug: "serpientes-preview"}, mode) when mode in [:competition, :practice],
    do: false

  def available?(%Game{id: nil, slug: "que-bolas"}, :competition), do: false

  def available?(%Game{id: nil, slug: "que-bolas"}, :practice),
    do: (Repo.get(Settings, 1) || %Settings{}).practice_enabled

  def available?(%Game{id: nil, slug: "rebulu"}, :practice),
    do: (Repo.get(Settings, 1) || %Settings{}).practice_enabled

  def available?(game, mode) when mode in [:competition, :practice] do
    with {:ok, key} <- Integration.catalog_key(game), true <- Integration.enabled?(key) do
      gate = Repo.get(Settings, 1) || %Settings{}
      settings = GameSettings.get(key, gate)

      case mode do
        :competition ->
          gate.competition_enabled and settings.competition_enabled and GameRuntime.enabled?()

        :practice ->
          gate.practice_enabled and settings.practice_enabled
      end
    else
      _ -> false
    end
  end
end
