defmodule Juegamuchachon.Admin.Credential do
  @moduledoc false
  use Ecto.Schema

  schema "admin_credentials" do
    belongs_to :user, Juegamuchachon.Accounts.User
    field :secret_ciphertext, :binary, redact: true
    field :enrollment_session_id, :id
    field :enrollment_expires_at, :utc_datetime
    field :activated_at, :utc_datetime
    field :recovery_required, :boolean, default: false
    field :last_totp_step, :integer, default: -1
    field :version, :integer, default: 0
    field :recovery_code_hashes, {:array, :binary}, default: [], redact: true
    timestamps(type: :utc_datetime)
  end
end
