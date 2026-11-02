defmodule Juegamuchachon.Wallets.Entry do
  use Ecto.Schema

  schema "ledger_entries" do
    belongs_to :operation, Juegamuchachon.Wallets.Operation, type: :binary_id
    field :account, :string
    field :delta_minor, :integer
    timestamps(type: :utc_datetime, updated_at: false)
  end
end
