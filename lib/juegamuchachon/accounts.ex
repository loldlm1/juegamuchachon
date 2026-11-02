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
  def update_user_email(user, token) do
    context = "change:#{user.email}"

    Repo.transact(fn ->
      with {:ok, query} <- UserToken.verify_change_email_token_query(token, context),
           %UserToken{sent_to: email} <- Repo.one(query),
           {:ok, user} <- Repo.update(User.email_changeset(user, %{email: email})),
           {_count, _result} <-
             Repo.delete_all(from(UserToken, where: [user_id: ^user.id, context: ^context])) do
        {:ok, user}
      else
        _ -> {:error, :transaction_aborted}
      end
    end)
  end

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
    user
    |> User.password_changeset(attrs)
    |> update_user_and_delete_all_tokens()
  end

  ## Session

  @doc """
  Generates a session token.
  """
  def generate_user_session_token(user) do
    {token, user_token} = UserToken.build_session_token(user)
    Repo.insert!(user_token)
    token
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
        user
        |> User.confirm_changeset()
        |> update_user_and_delete_all_tokens()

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
        do: user |> User.confirm_changeset() |> update_user_and_delete_all_tokens(),
        else: {:error, :onboarding_required}
    else
      _ -> {:error, :reauthenticate}
    end
  end

  defp confirm_password_owner(_user, _normal_session), do: {:error, :reauthenticate}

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

  defp deliver_email_token(user_token, deliver) do
    Juegamuchachon.Mail.AccountDelivery.deliver(user_token.sent_to, fn ->
      Repo.delete_all(UserToken.expired_email_tokens_query())
      token = Repo.insert!(user_token)

      case deliver.() do
        {:ok, _email} = result ->
          result

        {:error, _reason} = error ->
          # Confirmation/recovery can consume the token while SMTP is pending.
          Repo.delete_all(from(user_token in UserToken, where: user_token.id == ^token.id))
          error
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
