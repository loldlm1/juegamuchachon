defmodule Juegamuchachon.Wallets.Operation do
  use Ecto.Schema
  @primary_key {:id, :binary_id, autogenerate: false}
  schema "wallet_operations" do
    belongs_to :user, Juegamuchachon.Accounts.User
    field :kind, :string
    field :status, :string
    field :amount_minor, :integer
    field :currency, :string, default: "VES_TEST"
    belongs_to :parent, __MODULE__, type: :binary_id
    field :last_attempt_at, :utc_datetime_usec
    field :history_sequence, :integer, read_after_writes: true
    timestamps(type: :utc_datetime)
  end
end
