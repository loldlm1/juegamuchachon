defmodule Juegamuchachon.Payments.MockTransfer do
  @moduledoc false
  use Ecto.Schema
  import Ecto.Changeset
  @primary_key {:id, :binary_id, autogenerate: false}
  schema "mock_transfer_receipts" do
    belongs_to :user, Juegamuchachon.Accounts.User
    field :kind, :string
    field :amount_minor, :integer
    field :currency, :string, default: "VES_TEST"
    field :outcome, :string
    timestamps(type: :utc_datetime)
  end

  def changeset(record, attrs) do
    record
    |> cast(attrs, [:user_id, :kind, :amount_minor, :outcome])
    |> validate_required([:user_id, :kind, :amount_minor, :outcome])
    |> validate_inclusion(:kind, ["recharge", "withdrawal"])
    |> validate_inclusion(:outcome, ["pending", "completed", "failed"])
    |> validate_number(:amount_minor,
      greater_than: 0,
      less_than_or_equal_to: Juegamuchachon.Money.max_minor()
    )
    |> foreign_key_constraint(:user_id)
    |> unique_constraint(:id, name: :mock_transfer_receipts_pkey)
  end
end
