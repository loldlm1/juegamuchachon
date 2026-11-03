defmodule Juegamuchachon.Rooms.Room do
  use Ecto.Schema
  @primary_key {:id, :binary_id, autogenerate: true}
  schema "rooms" do
    field :game_key, :string
    field :game_release, :string
    field :duration_seconds, :integer
    field :status, :string, default: "waiting"
    field :countdown_deadline, :utc_datetime
    field :started_at, :utc_datetime
    field :min_players, :integer
    field :max_players, :integer
    field :entry_minor, :integer
    field :fee_basis_points, :integer
    field :fee_version, :string
    field :rules_version, :string
    field :start_after_seconds, :integer, default: 180
    timestamps(type: :utc_datetime)
  end
end
