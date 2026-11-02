defmodule Juegamuchachon.Wallets.Wallet do
  use Ecto.Schema
  @primary_key false
  schema "wallets" do
    belongs_to :user, Juegamuchachon.Accounts.User, primary_key: true
    field :available_minor, :integer, default: 0
    field :reserved_minor, :integer, default: 0
    field :incoming_capacity_minor, :integer, default: 0
    timestamps(type: :utc_datetime)
  end
end
