defmodule Juegamuchachon.Rooms.Match do
  @moduledoc "The durable finite Partida identity and frozen starting roster; no game execution or outcome."
  use Ecto.Schema
  @primary_key {:id, :binary_id, autogenerate: true}
  schema "matches" do
    belongs_to :room, Juegamuchachon.Rooms.Room, type: :binary_id
    field :status, :string, default: "running"
    field :started_at, :utc_datetime
    timestamps(type: :utc_datetime)
  end
end
