defmodule Juegamuchachon.Accounts do
  @moduledoc """
  The Accounts context.
  """

  import Ecto.Query, warn: false
  alias Juegamuchachon.Repo

  alias Juegamuchachon.Accounts.{User, UserToken, UserNotifier}

  ## Database getters

  @doc """
  Gets a user by email.

  ## Examples

      iex> get_user_by_email("foo@example.com")
      %User{}

      iex> get_user_by_email("unknown@example.com")
      nil

  """
  def get_user_by_email(email) when is_binary(email) do
    Repo.get_by(User, email: email)
  end

  @doc """
  Gets a user by email and password.

  ## Examples

      iex> get_user_by_email_and_password("foo@example.com", "correct_password")
      %User{}

      iex> get_user_by_email_and_password("foo@example.com", "invalid_password")
      nil

  """
  def get_user_by_email_and_password(email, password)
      when is_binary(email) and is_binary(password) do
    user = Repo.get_by(User, email: email)
    if User.valid_password?(user, password), do: user
  end

  @doc "Find an account by its normalized email or public username. Does not grant authority."
  def get_user_by_identifier(identifier)
      when is_binary(identifier) and byte_size(identifier) <= 160 do
    normalized = identifier |> String.trim() |> String.downcase()
    Repo.one(from u in User, where: u.email == ^normalized or u.username == ^normalized)
  end

  def get_user_by_identifier(_), do: nil

  @doc """
  Gets a single user.

  Raises `Ecto.NoResultsError` if the User does not exist.

  ## Examples

      iex> get_user!(123)
      %User{}

      iex> get_user!(456)
      ** (Ecto.NoResultsError)

  """
  def get_user!(id), do: Repo.get!(User, id)

  ## User registration

  @doc """
  Registers a user.

  ## Examples

      iex> register_user(%{field: value})
      {:ok, %User{}}

      iex> register_user(%{field: bad_value})
      {:error, %Ecto.Changeset{}}

  """
  def register_user(attrs) do
    %User{}
    |> User.registration_changeset(attrs)
    |> Repo.insert()
  end

  @doc "Choose a fixed public name for the account owning a still-valid normal session."
  def choose_username(token, attrs)
      when is_binary(token) and byte_size(token) == 32 and is_map(attrs) do
    Repo.transact(fn ->
      with %UserToken{user_id: id} <- Repo.get_by(UserToken, token: token, context: "session"),
           %User{} = user <- Repo.one(from u in User, where: u.id == ^id, lock: "FOR UPDATE"),
           %UserToken{} <-
             Repo.one(
               from t in UserToken,
                 where: t.token == ^token and t.context == "session",
                 lock: "FOR UPDATE"
             ),
           {_, _} <- get_user_by_session_token(token) do
        user |> User.username_changeset(attrs) |> Repo.update()
      else
        _ -> {:error, :reauthenticate}
      end
    end)
  end

  def choose_username(_, _), do: {:error, :reauthenticate}

  @doc "Save the first terms acceptance under the current fresh normal session and account lock."
  def complete_onboarding(token, attrs)
      when is_binary(token) and byte_size(token) == 32 and is_map(attrs) do
    Repo.transact(fn ->
      with %UserToken{user_id: id} <- Repo.get_by(UserToken, token: token, context: "session"),
           %User{} = user <- Repo.one(from u in User, where: u.id == ^id, lock: "FOR UPDATE"),
           %UserToken{} = row <-
             Repo.one(
               from t in UserToken,
                 where: t.token == ^token and t.context == "session",
                 lock: "FOR UPDATE"
             ),
           {_, _} <- get_user_by_session_token(token),
           true <- fresh_normal_auth?(row.authenticated_at) do
        if User.declarations_complete?(user),
          do: {:ok, user},
          else: user |> User.declarations_changeset(attrs) |> Repo.update()
      else
        _ -> {:error, :reauthenticate}
      end
    end)
  end

  def complete_onboarding(_, _), do: {:error, :reauthenticate}

  defp fresh_normal_auth?(%DateTime{} = at) do
    now = Juegamuchachon.Clock.utc_now()
    DateTime.compare(at, now) != :gt and DateTime.after?(at, DateTime.add(now, -1200, :second))
  end

  defp fresh_normal_auth?(_), do: false

  ## Settings

  @doc """
  Checks whether the user is in sudo mode.

  The user is in sudo mode when the last authentication was done no further
  than 20 minutes ago. The limit can be given as second argument in minutes.
  """
  def sudo_mode?(user, minutes \\ -20)

  def sudo_mode?(%User{authenticated_at: ts}, minutes) when is_struct(ts, DateTime) do
    DateTime.after?(ts, Juegamuchachon.Clock.utc_now() |> DateTime.add(minutes, :minute))
  end

  def sudo_mode?(_user, _minutes), do: false

  @doc """
  Returns an `%Ecto.Changeset{}` for changing the user email.

  See `Juegamuchachon.Accounts.User.email_changeset/3` for a list of supported options.

  ## Examples

      iex> change_user_email(user)
      %Ecto.Changeset{data: %User{}}

  """
  def change_user_email(user, attrs \\ %{}, opts \\ []) do
    User.email_changeset(user, attrs, opts)
  end

  @doc """
  Updates the user email using the given token.

  If the token matches, the user email is updated and the token is deleted.
  """
  def update_user_email(user, token) when is_binary(token) and byte_size(token) <= 512 do
    Repo.transact(fn ->
      current = Repo.one!(from u in User, where: u.id == ^user.id, lock: "FOR UPDATE")
      context = "change:#{current.email}"

      with true <- sudo_mode?(user) and user.email == current.email,
           {:ok, query} <- UserToken.verify_change_email_token_query(token, context),
           %UserToken{sent_to: email, delivery_source: source} <-
             Repo.one(from t in query, where: t.user_id == ^current.id, lock: "FOR UPDATE"),
           true <- Juegamuchachon.Accounts.EmailProof.valid_source?(source, email),
           changeset <- User.email_changeset(current, %{email: email}),
           changeset <- Ecto.Changeset.put_change(changeset, :email_verified_address, email),
           changeset <-
             Ecto.Changeset.put_change(
               changeset,
               :email_verified_at,
               Juegamuchachon.Clock.utc_now()
             ),
           changeset <- Ecto.Changeset.put_change(changeset, :email_verification_source, source),
           {:ok, updated} <- Repo.update(changeset) do
        # Invalidates all old-address verification, recovery, login and change credentials.
        Repo.delete_all(
          from t in UserToken, where: t.user_id == ^current.id and t.context != "session"
        )

        {:ok, updated}
      else
        _ -> {:error, :transaction_aborted}
      end
    end)
  end

  def update_user_email(_, _), do: {:error, :transaction_aborted}

  @doc """
  Returns an `%Ecto.Changeset{}` for changing the user password.

  See `Juegamuchachon.Accounts.User.password_changeset/3` for a list of supported options.

  ## Examples

      iex> change_user_password(user)
      %Ecto.Changeset{data: %User{}}

  """
  def change_user_password(user, attrs \\ %{}, opts \\ []) do
    User.password_changeset(user, attrs, opts)
  end

  @doc """
  Updates the user password.

  Returns a tuple with the updated user, as well as a list of expired tokens.

  ## Examples

      iex> update_user_password(user, %{password: ...})
      {:ok, {%User{}, [...]}}

      iex> update_user_password(user, %{password: "too short"})
      {:error, %Ecto.Changeset{}}

  """
  def update_user_password(user, attrs) do
    Repo.transact(fn ->
      current = Repo.one!(from u in User, where: u.id == ^user.id, lock: "FOR UPDATE")

      if current.hashed_password == user.hashed_password do
        current |> User.password_changeset(attrs) |> update_user_and_delete_all_tokens()
      else
        {:error, :reauthenticate}
      end
    end)
  end

  ## Session

  @doc """
  Generates a session token under the account lock.

  Returns nil when authentication used credentials replaced by a concurrent
  password change/reset; callers must require a fresh normal login.
  """
  def generate_user_session_token(user) do
    # Fence authentication that checked the old password before a concurrent
    # reset. All password writes and token issuance serialize on this account.
    case Repo.transact(fn ->
           current = Repo.one(from u in User, where: u.id == ^user.id, lock: "FOR UPDATE")

           if current && current.hashed_password == user.hashed_password do
             {token, row} =
               UserToken.build_session_token(%{current | authenticated_at: user.authenticated_at})

             Repo.insert!(row)
             {:ok, token}
           else
             {:error, :reauthenticate}
           end
         end) do
      {:ok, token} -> token
      {:error, _} -> nil
    end
  end

  @doc "Rotates an existing normal session once; only a still-valid MFA deadline can be carried."
  def renew_user_session_token(token) when is_binary(token) do
    Repo.transact(fn ->
      with %UserToken{user_id: id} <- Repo.get_by(UserToken, token: token, context: "session"),
           %User{} = user <- Repo.one(from u in User, where: u.id == ^id, lock: "FOR UPDATE"),
           %UserToken{} = previous <-
             Repo.one(
               from t in UserToken,
                 where: t.token == ^token and t.context == "session",
                 lock: "FOR UPDATE"
             ),
           {_user, _inserted_at} <- get_user_by_session_token(token) do
        # Match administrator authorization's user -> token -> credential order.
        Repo.one(
          from c in Juegamuchachon.Admin.Credential, where: c.user_id == ^id, lock: "FOR SHARE"
        )

        current_user = %{user | authenticated_at: previous.authenticated_at}
        {next_token, next_record} = UserToken.build_session_token(current_user)

        next_record =
          case Juegamuchachon.Admin.session_status(previous.id) do
            {:ok, _, :verified} ->
              %{
                next_record
                | mfa_verified_at: previous.mfa_verified_at,
                  mfa_version: previous.mfa_version
              }

            _ ->
              next_record
          end

        Repo.insert!(next_record)
        Repo.delete!(previous)
        {:ok, %{user: current_user, token: next_token, expired_tokens: [previous]}}
      else
        _ -> {:error, :unauthenticated}
      end
    end)
  end

  @doc """
  Gets the user with the given signed token.

  If the token is valid `{user, token_inserted_at}` is returned, otherwise `nil` is returned.
  """
  def get_user_by_session_token(token) do
    {:ok, query} = UserToken.verify_session_token_query(token)
    Repo.one(query)
  end

  @doc """
  Gets the user with the given magic link token.
  """
  def get_user_by_magic_link_token(token) do
    with {:ok, query} <- UserToken.verify_magic_link_token_query(token),
         {user, _token} <- Repo.one(query) do
      user
    else
      _ -> nil
    end
  end

  @doc """
  Logs the user in by magic link.

  There are three cases to consider:

  1. The user has already confirmed their email. They are logged in
     and the magic link is expired.

  2. The user has not confirmed their email and no password is set.
     In this case, the user gets confirmed, logged in, and all tokens -
     including session ones - are expired. In theory, no other tokens
     exist but we delete all of them for best security practices.

  3. The user has not confirmed their email but a password is set.
     This cannot happen in the default implementation but may be the
     source of security pitfalls. See the "Mixing magic link and password registration" section of
     `mix help phx.gen.auth`.
  """
  def login_user_by_magic_link(token), do: magic_link_login(token, :strict)

  @doc "Browser confirmation may confirm the configured password owner only in its own fresh login."
  def login_user_by_magic_link(token, normal_session), do: magic_link_login(token, normal_session)

  defp magic_link_login(token, normal_session) do
    with {:ok, query} <- UserToken.verify_magic_link_token_query(token),
         {%User{id: id}, _} <- Repo.one(query) do
      Repo.transact(fn ->
        # Lock the account before consuming its token, consistently with password
        # changes. Re-read after locking so concurrent deliveries cannot reuse it.
        Repo.one!(from user in User, where: user.id == ^id, lock: "FOR UPDATE")
        consume_magic_link(query, normal_session)
      end)
    else
      _ -> {:error, :not_found}
    end
  end

  defp consume_magic_link(query, normal_session) do
    case Repo.one(query) do
      # Prevent session fixation attacks by disallowing magic links for unconfirmed users with password
      {%User{confirmed_at: nil, hashed_password: hash} = user, _token} when not is_nil(hash) ->
        if normal_session == :strict do
          raise """
          magic link log in is not allowed for unconfirmed users with a password set!

          This cannot happen with the default implementation, which indicates that you
          might have adapted the code to a different use case. Please make sure to read the
          "Mixing magic link and password registration" section of `mix help phx.gen.auth`.
          """
        else
          confirm_password_owner(user, normal_session)
        end

      {%User{confirmed_at: nil} = user, _token} ->
        legacy_confirm_and_expire_access(user)

      {user, token} ->
        Repo.delete!(token)
        {:ok, {user, []}}

      nil ->
        {:error, :not_found}
    end
  end

  defp confirm_password_owner(user, normal_session)
       when is_binary(normal_session) and byte_size(normal_session) == 32 do
    with true <-
           user.role == :admin and
             user.email == Application.get_env(:juegamuchachon, :owner_email),
         %UserToken{user_id: id} = row <-
           Repo.one(
             from t in UserToken,
               where: t.token == ^normal_session and t.context == "session",
               lock: "FOR UPDATE"
           ),
         true <- id == user.id and fresh_normal_auth?(row.authenticated_at),
         {_, _} <- get_user_by_session_token(normal_session) do
      if User.declarations_complete?(user),
        do: legacy_confirm_and_expire_access(user),
        else: {:error, :onboarding_required}
    else
      _ -> {:error, :reauthenticate}
    end
  end

  defp confirm_password_owner(_user, _normal_session), do: {:error, :reauthenticate}

  defp legacy_confirm_and_expire_access(user) do
    with {:ok, updated} <- user |> User.confirm_changeset() |> Repo.update() do
      expired =
        Repo.all(
          from t in UserToken, where: t.user_id == ^user.id and t.context != "verify_email"
        )

      Repo.delete_all(from t in UserToken, where: t.id in ^Enum.map(expired, & &1.id))
      {:ok, {updated, expired}}
    end
  end

  @doc ~S"""
  Delivers the update email instructions to the given user.

  ## Examples

      iex> deliver_user_update_email_instructions(user, current_email, &url(~p"/users/settings/confirm-email/#{&1}"))
      {:ok, %{to: ..., body: ...}}

  """
  def deliver_user_update_email_instructions(%User{} = user, current_email, update_email_url_fun)
      when is_function(update_email_url_fun, 1) do
    {encoded_token, user_token} = UserToken.build_email_token(user, "change:#{current_email}")

    deliver_email_token(user_token, fn ->
      UserNotifier.deliver_update_email_instructions(user, update_email_url_fun.(encoded_token))
    end)
  end

  @doc "Temporary registration compatibility: two purpose-separated credentials in one deliberate message. Retired by the password signup cutover."
  def deliver_registration_instructions(%User{} = user, login_url, verification_url) do
    {access, access_row} = UserToken.build_email_token(user, "login")
    {proof, proof_row} = UserToken.build_email_token(user, "verify_email")

    deliver_email_tokens([access_row, proof_row], fn ->
      UserNotifier.deliver_registration_instructions(
        user,
        login_url.(access),
        verification_url.(proof)
      )
    end)
  end

  @doc "Issues a dedicated seven-day verification credential through the durable deliberate-mail budget."
  def deliver_verification_instructions(%User{} = user, url_fun, options \\ [])
      when is_function(url_fun, 1) do
    current = get_user!(user.id)

    if User.email_verified?(current) do
      {:error, :already_verified}
    else
      {encoded, token} = UserToken.build_email_token(current, "verify_email")

      deliver_email_token(token, fn ->
        UserNotifier.deliver_verification_instructions(current, url_fun.(encoded), options)
      end)
    end
  end

  @doc "Deliberate reset to previously verified address; never treats a claimed email as proof."
  def deliver_password_reset_instructions(%User{} = user, url_fun, options \\ [])
      when is_function(url_fun, 1) do
    current = get_user!(user.id)

    if User.email_verified?(current) do
      {encoded, token} = UserToken.build_email_token(current, "reset_password")

      deliver_email_token(token, fn ->
        UserNotifier.deliver_password_reset_instructions(current, url_fun.(encoded), options)
      end)
    else
      {:error, :unverified}
    end
  end

  @doc "Read-only reset lookup; address and current proof must still match."
  def get_user_by_password_reset_token(token) do
    with {:ok, query} <- UserToken.verify_password_reset_token_query(token),
         {user, credential} <- Repo.one(query),
         true <- User.email_verified?(user),
         true <-
           Juegamuchachon.Accounts.EmailProof.valid_source?(
             credential.delivery_source,
             user.email
           ),
         do: user,
         else: (_ -> nil)
  end

  @doc "Consumes a dedicated reset once, revoking sessions/email credentials without altering MFA or proof."
  def reset_user_password(token, attrs, signed_in_user_id \\ nil) do
    with %User{id: id} <- get_user_by_password_reset_token(token) do
      Repo.transact(fn ->
        Repo.one!(from u in User, where: u.id == ^id, lock: "FOR UPDATE")

        with %User{} = current <- get_user_by_password_reset_token(token),
             true <- is_nil(signed_in_user_id) or signed_in_user_id == current.id do
          current |> User.password_changeset(attrs) |> update_user_and_delete_all_tokens()
        else
          _ -> {:error, :invalid_token}
        end
      end)
    else
      _ -> {:error, :invalid_token}
    end
  end

  @doc "Read-only inspection. GET/prefetch must never consume proof."
  def get_user_by_verification_token(token) do
    with {:ok, query} <- UserToken.verify_email_token_query(token),
         {user, _} <- Repo.one(query),
         do: user,
         else: (_ -> nil)
  end

  @doc "Consumes address-bound proof without granting a login, resetting a password or altering MFA."
  def verify_user_email(token, normal_session \\ nil) do
    with {:ok, query} <- UserToken.verify_email_token_query(token),
         {%User{id: id}, _} <- Repo.one(query) do
      Repo.transact(fn ->
        Repo.one!(from u in User, where: u.id == ^id, lock: "FOR UPDATE")

        with {:ok, current_query} <- UserToken.verify_email_token_query(token),
             {user, credential} <- Repo.one(current_query),
             :ok <- if(User.email_verified?(user), do: {:error, :invalid_token}, else: :ok),
             true <-
               Juegamuchachon.Accounts.EmailProof.valid_source?(
                 credential.delivery_source,
                 user.email
               ),
             :ok <- verification_account_access(user, normal_session),
             {:ok, updated} <-
               user |> User.verify_email_changeset(credential.delivery_source) |> Repo.update() do
          Repo.delete_all(
            from t in UserToken, where: t.user_id == ^id and t.context == "verify_email"
          )

          {:ok, updated}
        else
          false -> {:error, :unproven_delivery}
          {:error, reason} -> {:error, reason}
          _ -> {:error, :invalid_token}
        end
      end)
    else
      _ -> {:error, :invalid_token}
    end
  end

  defp verification_account_access(%User{hashed_password: nil}, nil), do: :ok

  defp verification_account_access(user, session) when is_binary(session) do
    case get_user_by_session_token(session) do
      {%User{id: id, authenticated_at: at}, _} when id == user.id ->
        if is_nil(user.hashed_password) or fresh_normal_auth?(at),
          do: :ok,
          else: {:error, :reauthenticate}

      _ ->
        {:error, :reauthenticate}
    end
  end

  defp verification_account_access(_, _), do: {:error, :reauthenticate}

  @doc """
  Delivers the magic link login instructions to the given user.
  """
  def deliver_login_instructions(%User{} = user, magic_link_url_fun, options \\ [])
      when is_function(magic_link_url_fun, 1) do
    {encoded_token, user_token} = UserToken.build_email_token(user, "login")

    deliver_email_token(user_token, fn ->
      UserNotifier.deliver_login_instructions(user, magic_link_url_fun.(encoded_token), options)
    end)
  end

  defp deliver_email_token(user_token, deliver), do: deliver_email_tokens([user_token], deliver)

  defp deliver_email_tokens([first | _] = pending, deliver) do
    Juegamuchachon.Mail.AccountDelivery.deliver(first.sent_to, fn ->
      # A short account lock orders issuance against confirmation/email changes.
      # The durable budget has committed already; transport never holds this lock.
      inserted =
        Repo.transact(fn ->
          user = Repo.one!(from u in User, where: u.id == ^first.user_id, lock: "FOR UPDATE")
          verification? = Enum.any?(pending, &(&1.context == "verify_email"))

          recovery? = Enum.any?(pending, &(&1.context == "reset_password"))

          cond do
            verification? and (User.email_verified?(user) or user.email != first.sent_to) ->
              {:error, :already_verified}

            recovery? and (not User.email_verified?(user) or user.email != first.sent_to) ->
              {:error, :unverified}

            true ->
              Repo.delete_all(UserToken.expired_email_tokens_query())
              {:ok, Enum.map(pending, &Repo.insert!/1)}
          end
        end)

      with {:ok, tokens} <- inserted do
        case deliver.() do
          {:ok, _email} = result ->
            result

          {:error, _reason} = error ->
            ids = Enum.map(tokens, & &1.id)
            # Clean only this attempt, atomically; earlier usable proof survives.
            Repo.delete_all(from t in UserToken, where: t.id in ^ids)
            error
        end
      end
    end)
  end

  @doc """
  Deletes the signed token with the given context.
  """
  def delete_user_session_token(token) do
    Repo.delete_all(from(UserToken, where: [token: ^token, context: "session"]))
    :ok
  end

  ## Token helper

  defp update_user_and_delete_all_tokens(changeset) do
    Repo.transact(fn ->
      with {:ok, user} <- Repo.update(changeset) do
        tokens_to_expire = Repo.all_by(UserToken, user_id: user.id)

        Repo.delete_all(from(t in UserToken, where: t.id in ^Enum.map(tokens_to_expire, & &1.id)))

        {:ok, {user, tokens_to_expire}}
      end
    end)
  end
end
