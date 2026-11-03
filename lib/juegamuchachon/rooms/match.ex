defmodule Juegamuchachon.Rooms.Match do
  @moduledoc "Durable finite Partida identity, frozen contract, and validated terminal outcome; no settlement."
  use Ecto.Schema
  @primary_key {:id, :binary_id, autogenerate: true}
  schema "matches" do
    belongs_to :room, Juegamuchachon.Rooms.Room, type: :binary_id
    field :status, :string, default: "running"
    field :capacity_minor, :integer
    field :financial_receipt, :map
    field :settled_at, :utc_datetime
    field :refunded_at, :utc_datetime
    field :recovery_last_attempt_at, :utc_datetime_usec
    field :recovery_error, :string
    field :settlement_last_attempt_at, :utc_datetime_usec
    field :settlement_error, :string
    field :started_at, :utc_datetime
    field :runtime_started_at, :utc_datetime_usec
    field :finished_at, :utc_datetime_usec
    field :runtime_boot_id, Ecto.UUID
    field :runtime_instance_id, Ecto.UUID
    field :contract, :map
    field :outcome, :map
    field :outcome_saved_at, :utc_datetime
    timestamps(type: :utc_datetime)
  end
end
