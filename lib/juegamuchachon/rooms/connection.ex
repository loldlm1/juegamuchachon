defmodule Juegamuchachon.Rooms.Connection do
  @moduledoc "A bounded server-owned socket lease tied to a current database session."
  use Ecto.Schema
  @primary_key {:id, :binary_id, autogenerate: true}
  schema "room_connections" do
    belongs_to :participation, Juegamuchachon.Rooms.Participation, type: :binary_id
    belongs_to :session_token, Juegamuchachon.Accounts.UserToken
    field :expires_at, :utc_datetime
    timestamps(type: :utc_datetime)
  end
end
