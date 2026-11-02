defmodule Juegamuchachon.Accounts.User do
  use Ecto.Schema
  import Ecto.Changeset

  schema "users" do
    field :email, :string
    field :username, :string
    field :role, Ecto.Enum, values: [:player, :admin], default: :player
    field :password, :string, virtual: true, redact: true
    field :hashed_password, :string, redact: true
    field :confirmed_at, :utc_datetime
    field :email_verified_at, :utc_datetime
    field :email_verified_address, :string
    field :email_verification_source, :string
    field :authenticated_at, :utc_datetime, virtual: true
    field :terms_version, :string
    field :terms_accepted_at, :utc_datetime
    field :adult_declared_at, :utc_datetime
    field :accept_terms, :boolean, virtual: true, default: false
    field :adult_declaration, :boolean, virtual: true, default: false

    timestamps(type: :utc_datetime)
  end

  def terms_version, do: "2026-11-01"

  def declarations_complete?(%__MODULE__{} = user) do
    user.terms_version == terms_version() and not is_nil(user.terms_accepted_at) and
      not is_nil(user.adult_declared_at)
  end

  def declarations_complete?(_), do: false

  def eligible?(%__MODULE__{} = user),
    do: email_verified?(user) and declarations_complete?(user)

  def eligible?(_), do: false

  @doc "Genuine mailbox proof only; synthetic protocol evidence must never be described as real delivery."
  def mailbox_verified?(%__MODULE__{email_verification_source: "smtp"} = user),
    do: email_verified?(user)

  def mailbox_verified?(_), do: false

  def email_verified?(%__MODULE__{} = user) do
    not is_nil(user.email_verified_at) and is_binary(user.email_verified_address) and
      String.downcase(user.email_verified_address) == String.downcase(user.email) and
      Juegamuchachon.Accounts.EmailProof.valid_source?(user.email_verification_source, user.email)
  end

  def email_verified?(_), do: false

  @doc "The same proof predicate for database admission and existing connection revocation."
  def verified_users_query do
    import Ecto.Query
    pattern = Juegamuchachon.Accounts.EmailProof.isolated_recipient_pattern() || "a^"

    from u in __MODULE__,
      where: not is_nil(u.email_verified_at) and u.email_verified_address == u.email,
      where:
        u.email_verification_source == "smtp" or
          (u.email_verification_source == "test_protocol" and
             fragment("? ~* ?", u.email, ^pattern))
  end

  def verify_email_changeset(user, source) do
    now = Juegamuchachon.Clock.utc_now()

    change(user,
      email_verified_at: now,
      email_verified_address: user.email,
      email_verification_source: source
    )
  end

  def username_complete?(%__MODULE__{username: username}), do: is_binary(username)
  def username_complete?(_), do: false

  def public_name(%__MODULE__{username: username}) when is_binary(username), do: username
  def public_name(_), do: "Jugador"

  def username_changeset(user, attrs) do
    changeset =
      user
      |> cast(attrs, [:username])
      |> validate_required([:username], message: "Elige un nombre de usuario")
      |> validate_format(:username, ~r/\A[A-Za-z0-9_]{3,20}\z/,
        message:
          "El nombre de usuario debe tener entre 3 y 20 letras de la A a la Z, números o guiones bajos"
      )
      |> unique_constraint(:username, message: "Este nombre de usuario ya está en uso")
      |> check_constraint(:username,
        name: :users_username_format,
        message:
          "El nombre de usuario debe tener entre 3 y 20 letras de la A a la Z, números o guiones bajos"
      )

    if username_complete?(changeset.data) and get_change(changeset, :username) do
      add_error(changeset, :username, "El nombre de usuario no se puede cambiar")
    else
      changeset
    end
  end

  def declarations_changeset(user, attrs) do
    changeset =
      user
      |> cast(attrs, [:accept_terms, :adult_declaration, :terms_version])
      |> validate_acceptance(:accept_terms, message: "Debes aceptar los términos")
      |> validate_acceptance(:adult_declaration,
        message: "Debes declarar que tienes 18 años o más"
      )
      |> validate_inclusion(:terms_version, [terms_version()],
        message: "Acepta la versión actual de los términos"
      )
      |> validate_required([:terms_version])

    if changeset.valid? do
      now = Juegamuchachon.Clock.utc_now()
      changeset |> put_change(:terms_accepted_at, now) |> put_change(:adult_declared_at, now)
    else
      changeset
    end
  end

  def registration_changeset(user, attrs, opts \\ []) do
    changeset =
      user
      |> email_changeset(attrs, opts)
      |> username_changeset(attrs)
      |> cast(attrs, [:accept_terms, :adult_declaration, :terms_version])
      |> validate_acceptance(:accept_terms, message: "Debes aceptar los términos")
      |> validate_acceptance(:adult_declaration,
        message: "Debes declarar que tienes 18 años o más"
      )
      |> validate_inclusion(:terms_version, [terms_version()],
        message: "Acepta la versión actual de los términos"
      )
      |> validate_required([:terms_version])

    changeset =
      if Map.has_key?(attrs, "role") or Map.has_key?(attrs, :role),
        do: add_error(changeset, :base, "No puedes elegir un rol"),
        else: changeset

    if changeset.valid? do
      now = DateTime.utc_now(:second)
      changeset |> put_change(:terms_accepted_at, now) |> put_change(:adult_declared_at, now)
    else
      changeset
    end
  end

  @doc """
  A user changeset for registering or changing the email.

  It requires the email to change otherwise an error is added.

  ## Options

    * `:validate_unique` - Set to false if you don't want to validate the
      uniqueness of the email, useful when displaying live validations.
      Defaults to `true`.
  """
  def email_changeset(user, attrs, opts \\ []) do
    user
    |> cast(attrs, [:email])
    |> validate_email(opts)
  end

  defp validate_email(changeset, opts) do
    changeset =
      changeset
      |> validate_required([:email])
      |> validate_format(:email, ~r/^[^@,;\s]+@[^@,;\s]+$/,
        message: "must have the @ sign and no spaces"
      )
      |> validate_length(:email, max: 160)

    if Keyword.get(opts, :validate_unique, true) do
      changeset
      |> unsafe_validate_unique(:email, Juegamuchachon.Repo)
      |> unique_constraint(:email)
      |> validate_email_changed()
    else
      changeset
    end
  end

  defp validate_email_changed(changeset) do
    if get_field(changeset, :email) && get_change(changeset, :email) == nil do
      add_error(changeset, :email, "did not change")
    else
      changeset
    end
  end

  @doc """
  A user changeset for changing the password.

  It is important to validate the length of the password, as long passwords may
  be very expensive to hash for certain algorithms.

  ## Options

    * `:hash_password` - Hashes the password so it can be stored securely
      in the database and ensures the password field is cleared to prevent
      leaks in the logs. If password hashing is not needed and clearing the
      password field is not desired (like when using this changeset for
      validations on a LiveView form), this option can be set to `false`.
      Defaults to `true`.
  """
  def password_changeset(user, attrs, opts \\ []) do
    user
    |> cast(attrs, [:password])
    |> validate_confirmation(:password, message: "does not match password")
    |> validate_password(opts)
  end

  defp validate_password(changeset, opts) do
    changeset
    |> validate_required([:password])
    |> validate_length(:password, min: 12, max: 72)
    # Examples of additional password validation:
    # |> validate_format(:password, ~r/[a-z]/, message: "at least one lower case character")
    # |> validate_format(:password, ~r/[A-Z]/, message: "at least one upper case character")
    # |> validate_format(:password, ~r/[!?@#$%^&*_0-9]/, message: "at least one digit or punctuation character")
    |> maybe_hash_password(opts)
  end

  defp maybe_hash_password(changeset, opts) do
    hash_password? = Keyword.get(opts, :hash_password, true)
    password = get_change(changeset, :password)

    if hash_password? && password && changeset.valid? do
      changeset
      # If using Bcrypt, then further validate it is at most 72 bytes long
      |> validate_length(:password, max: 72, count: :bytes)
      # Hashing could be done with `Ecto.Changeset.prepare_changes/2`, but that
      # would keep the database transaction open longer and hurt performance.
      |> put_change(:hashed_password, Bcrypt.hash_pwd_salt(password))
      |> delete_change(:password)
    else
      changeset
    end
  end

  @doc """
  Confirms the account by setting `confirmed_at`.
  """
  def confirm_changeset(user) do
    now = DateTime.utc_now(:second)
    change(user, confirmed_at: now)
  end

  @doc """
  Verifies the password.

  If there is no user or the user doesn't have a password, we call
  `Bcrypt.no_user_verify/0` to avoid timing attacks.
  """
  def valid_password?(%Juegamuchachon.Accounts.User{hashed_password: hashed_password}, password)
      when is_binary(hashed_password) and byte_size(password) > 0 do
    Bcrypt.verify_pass(password, hashed_password)
  end

  def valid_password?(_, _) do
    Bcrypt.no_user_verify()
    false
  end
end
