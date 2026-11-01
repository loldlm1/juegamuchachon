defmodule Juegamuchachon.Wallets.Operation do
  use Ecto.Schema
  @primary_key {:id, :binary_id, autogenerate: false}
  schema "wallet_operations" do
    belongs_to :user, Juegamuchachon.Accounts.User
    field :kind, :string
    field :status, :string
    field :amount_minor, :integer
    field :currency, :string, default: "VES_TEST"
    timestamps(type: :utc_datetime)
  end
end
