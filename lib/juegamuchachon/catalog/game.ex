defmodule Juegamuchachon.Catalog.Game do
  use Ecto.Schema

  schema "games" do
    field :slug, :string
    field :title, :string
    field :category, :string
    field :public, :boolean, default: true
    field :competition_enabled, :boolean, default: false
    field :practice_enabled, :boolean, default: false
    field :integration, :string
    field :game_release, :string, virtual: true
    timestamps(type: :utc_datetime)
  end
end
