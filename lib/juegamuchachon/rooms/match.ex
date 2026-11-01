defmodule Juegamuchachon.Rooms.Match do
  @moduledoc "Durable finite Partida identity, frozen contract, and validated terminal outcome; no settlement."
  use Ecto.Schema
  @primary_key {:id, :binary_id, autogenerate: true}
  schema "matches" do
    belongs_to :room, Juegamuchachon.Rooms.Room, type: :binary_id
    field :status, :string, default: "running"
    field :started_at, :utc_datetime
    field :runtime_boot_id, Ecto.UUID
    field :runtime_instance_id, Ecto.UUID
    field :contract, :map
    field :outcome, :map
    field :outcome_saved_at, :utc_datetime
    timestamps(type: :utc_datetime)
  end
end
