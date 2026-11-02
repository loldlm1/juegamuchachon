defmodule Juegamuchachon.Catalog do
  @moduledoc "Catalog discovery; publishing requires a separately validated game integration."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Catalog.Game}

  def list_public_games, do: Repo.all(from g in Game, where: g.public, order_by: g.id)

  def seed_defaults! do
    Repo.insert!(
      %Game{slug: "personalizado", title: "Juego personalizado", category: "Personalizados"},
      on_conflict: :nothing,
      conflict_target: :slug
    )
  end

  # No actual game contract has been supplied or approved for publication yet.
  def available?(_game, mode) when mode in [:competition, :practice], do: false
end
