defmodule Juegamuchachon.Rooms.Participation do
  use Ecto.Schema
  @primary_key {:id, :binary_id, autogenerate: true}
  schema "room_participations" do
    field :ready, :boolean, default: false
    field :connected_once, :boolean, default: false
    field :connect_by, :utc_datetime
    belongs_to :match, Juegamuchachon.Rooms.Match, type: :binary_id
    belongs_to :commit_operation, Juegamuchachon.Wallets.Operation, type: :binary_id
    belongs_to :settlement_operation, Juegamuchachon.Wallets.Operation, type: :binary_id
    field :prize_minor, :integer
    field :net_minor, :integer
    field :sequence, :integer, read_after_writes: true
    belongs_to :room, Juegamuchachon.Rooms.Room, type: :binary_id
    belongs_to :user, Juegamuchachon.Accounts.User
    field :status, :string, default: "waiting"
    belongs_to :join_operation, Juegamuchachon.Wallets.Operation, type: :binary_id
    belongs_to :leave_operation, Juegamuchachon.Wallets.Operation, type: :binary_id
    timestamps(type: :utc_datetime)
  end
end
