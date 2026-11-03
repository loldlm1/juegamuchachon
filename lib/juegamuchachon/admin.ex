defmodule Juegamuchachon.Admin do
  @moduledoc "Owner provisioning and database-backed administrator second-factor sessions."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Clock, Repo}
  alias Juegamuchachon.Accounts.{User, UserToken}
  alias Juegamuchachon.Admin.{Credential, Secret}

  @enrollment_seconds 300
  @proof_seconds 14 * 86_400
  @recovery_seconds 300

  @doc "Explicit operator bootstrap. Reserve the sole owner without inventing onboarding facts."
  def bootstrap_owner(email, password) when is_binary(email) and is_binary(password) do
    configured = Application.get_env(:juegamuchachon, :owner_email)

    with true <- is_binary(configured) and email == configured,
         changeset <-
           User.email_changeset(%User{}, %{email: email}, validate_unique: false)
           |> User.password_changeset(%{password: password}, hash_password: false),
         true <- changeset.valid? do
      Repo.transact(fn ->
        # Setup is rare and the unique role index also arbitrates races with the
        # older explicit promotion API. Never select the first public registrant.
        Repo.query!("SELECT pg_advisory_xact_lock($1::bigint)", [26_001])
        owner = Repo.one(from u in User, where: u.role == :admin, lock: "FOR UPDATE")

        cond do
          owner && owner.email == email ->
            {:ok, :unchanged}

          owner ->
            {:error, :owner_already_assigned}

          Repo.exists?(from u in User, where: u.email == ^email) ->
            {:error, :account_conflict}

          true ->
            changeset =
              changeset
              |> User.password_changeset(%{password: password})
              |> Ecto.Changeset.put_change(:role, :admin)
              |> Ecto.Changeset.unique_constraint(:email)
              |> Ecto.Changeset.unique_constraint(:role, name: :users_single_admin)
              |> Ecto.Changeset.check_constraint(:terms_version,
                name: :users_declarations_or_pending_owner
              )

            case Repo.insert(changeset) do
              {:ok, _} -> {:ok, :created}
              {:error, _} -> {:error, :account_conflict}
            end
        end
      end)
    else
      false ->
        if(is_binary(configured) and email == configured,
          do: {:error, :invalid_credentials},
          else: {:error, :owner_not_configured}
        )
    end
  end

  def bootstrap_owner(_, _), do: {:error, :invalid_credentials}

  @doc "Operator-only setup operation. It is never routed through the web application."
  def promote_owner(email) when is_binary(email) and byte_size(email) in 1..160 do
    Repo.transact(fn ->
      case Repo.one(from u in User, where: u.email == ^email, lock: "FOR UPDATE") do
        nil ->
          {:error, :not_found}

        %User{role: :admin} = user ->
          if User.email_verified?(user), do: {:ok, user}, else: {:error, :unconfirmed}

        user ->
          changeset =
            user
            |> Ecto.Changeset.change(role: :admin)
            |> Ecto.Changeset.unique_constraint(:role, name: :users_single_admin)

          case if(User.email_verified?(user),
                 do: Repo.update(changeset),
                 else: {:error, :unconfirmed}
               ) do
            {:ok, owner} -> {:ok, owner}
            {:error, :unconfirmed} -> {:error, :unconfirmed}
            {:error, _} -> {:error, :owner_already_assigned}
          end
      end
    end)
  end

  def promote_owner(_email), do: {:error, :invalid_email}

  @doc "Resolves only an existing normal login token, never a client-selected account ID."
  def session_id(token) when is_binary(token) and byte_size(token) == 32 do
    Repo.one(
      from t in UserToken, where: t.token == ^token and t.context == "session", select: t.id
    )
  end

  def session_id(_token), do: nil

  @doc "Fresh role, normal-session and MFA checks for each protected boundary."
  def session_status(id) when is_integer(id) do
    now = Clock.utc_now()
    cutoff = DateTime.add(now, -@proof_seconds, :second)

    query =
      from t in UserToken,
        join: u in assoc(t, :user),
        left_join: c in Credential,
        on: c.user_id == u.id,
        where: t.id == ^id and t.context == "session",
        where: t.inserted_at > ^cutoff and t.inserted_at <= ^now,
        select: {u, t, c}

    case Repo.one(query) do
      nil ->
        {:error, :unauthenticated}

      {%User{role: role}, _token, _credential} when role != :admin ->
        {:error, :forbidden}

      {user, token, credential} ->
        user = %{user | authenticated_at: token.authenticated_at}
        session = %{id: token.id, user: user, credential: credential}

        cond do
          not User.email_verified?(user) ->
            {:error, :unconfirmed}

          not User.declarations_complete?(user) ->
            {:error, :onboarding_required}

          not normal_auth_not_future?(user) ->
            {:error, :reauthenticate}

          credential && credential.activated_at && not credential.recovery_required &&
              valid_proof?(token, credential) ->
            {:ok, session, :verified}

          fresh_auth?(user) ->
            state =
              cond do
                credential && credential.recovery_required ->
                  if valid_recovery_grant?(token, credential), do: :reenroll, else: :recover

                is_nil(credential) or is_nil(credential.activated_at) ->
                  :enroll

                true ->
                  :challenge
              end

            {:ok, session, state}

          true ->
            {:error, :reauthenticate}
        end
    end
  end

  def session_status(_id), do: {:error, :unauthenticated}

  @doc "Rechecks MFA while holding auth rows; callers acquire their domain gate first."
  def with_verified_session(id, fun) when is_integer(id) and is_function(fun, 1) do
    unless Repo.in_transaction?(), do: raise("Administrator authorization requires a transaction")

    with %UserToken{user_id: user_id} <- Repo.get(UserToken, id),
         %User{} <- Repo.one(from u in User, where: u.id == ^user_id, lock: "FOR SHARE"),
         %UserToken{} <- Repo.one(from t in UserToken, where: t.id == ^id, lock: "FOR SHARE") do
      Repo.one(from c in Credential, where: c.user_id == ^user_id, lock: "FOR SHARE")

      case session_status(id) do
        {:ok, session, :verified} -> fun.(session)
        {:ok, _, _} -> {:error, :mfa_required}
        error -> error
      end
    else
      _ -> {:error, :unauthenticated}
    end
  end

  def with_verified_session(_id, _fun), do: {:error, :unauthenticated}

  defp normal_auth_not_future?(%User{authenticated_at: %DateTime{} = time}),
    do: DateTime.compare(time, Clock.utc_now()) != :gt

  defp normal_auth_not_future?(_user), do: false

  defp fresh_auth?(user), do: normal_auth_not_future?(user) and Accounts.sudo_mode?(user)

  defp valid_recovery_grant?(token, credential) do
    token.mfa_recovery_version == credential.version and
      match?(%DateTime{}, token.mfa_recovery_expires_at) and
      DateTime.after?(token.mfa_recovery_expires_at, Clock.utc_now())
  end

  defp valid_proof?(token, credential) do
    now = Clock.utc_now()

    token.mfa_version == credential.version and not is_nil(token.mfa_verified_at) and
      DateTime.compare(token.mfa_verified_at, now) != :gt and
      DateTime.after?(token.mfa_verified_at, DateTime.add(now, -@proof_seconds, :second))
  end

  @doc "Reads an unexpired enrollment belonging to this login session only."
  def enrollment(session_id) do
    with {:ok, %{credential: credential} = session, state} <- session_status(session_id),
         true <- state in [:enroll, :reenroll],
         true <- pending_for?(credential, session_id),
         {:ok, secret} <- Secret.decrypt(session.user.id, credential.secret_ciphertext) do
      {:ok, secret}
    else
      {:error, reason} -> {:error, reason}
      _ -> {:error, :no_pending_enrollment}
    end
  end

  @doc "Starts one five-minute enrollment tied to the current fresh normal login."
  def begin_enrollment(session_id) do
    locked_session(session_id, fn session, state ->
      cond do
        state not in [:enroll, :reenroll] ->
          {:error, :already_enrolled}

        pending_for?(session.credential, session_id) ->
          Secret.decrypt(session.user.id, session.credential.secret_ciphertext)

        pending?(session.credential) ->
          {:error, :enrollment_in_progress}

        true ->
          secret = NimbleTOTP.secret()

          with {:ok, ciphertext} <- Secret.encrypt(session.user.id, secret),
               {:ok, _credential} <-
                 (session.credential || %Credential{user_id: session.user.id})
                 |> Ecto.Changeset.change(
                   secret_ciphertext: ciphertext,
                   enrollment_session_id: session_id,
                   enrollment_expires_at:
                     DateTime.add(Clock.utc_now(), @enrollment_seconds, :second)
                 )
                 |> Repo.insert_or_update() do
            {:ok, secret}
          end
      end
    end)
  end

  @doc "Activates the authenticator once and reveals newly generated recovery codes once."
  def confirm_enrollment(session_id, code), do: confirm_enrollment(session_id, code, false)

  @doc "Browser grant issuance: rotate the raw token and return its private installation data."
  def confirm_enrollment_session(session_id, code), do: confirm_enrollment(session_id, code, true)

  defp confirm_enrollment(session_id, code, rotate?) do
    locked_session(session_id, fn session, state ->
      credential = session.credential

      with true <- state in [:enroll, :reenroll] and pending_for?(credential, session_id),
           {:ok, secret} <- Secret.decrypt(session.user.id, credential.secret_ciphertext),
           {:ok, step} <- valid_step(secret, code, credential.last_totp_step) do
        codes =
          Enum.map(1..8, fn _ -> Base.encode32(:crypto.strong_rand_bytes(16), padding: false) end)

        hashes = Enum.map(codes, &:crypto.hash(:sha256, &1))
        now = Clock.utc_now()
        version = credential.version + 1

        with {:ok, _credential} <-
               credential
               |> Ecto.Changeset.change(
                 activated_at: now,
                 recovery_required: false,
                 last_totp_step: step,
                 version: version,
                 recovery_code_hashes: hashes,
                 enrollment_session_id: nil,
                 enrollment_expires_at: nil
               )
               |> Repo.update(),
             {:ok, grant} <- record_proof(session, version, now, rotate?) do
          if rotate?, do: {:ok, Map.put(grant, :codes, codes)}, else: {:ok, codes}
        end
      else
        {:error, reason} -> {:error, reason}
        _ -> {:error, :invalid_enrollment}
      end
    end)
  end

  @doc "Consumes one saved code and rotates all login sessions into a restricted five-minute grant."
  def recover_session(session_id, code) do
    locked_session(session_id, fn session, state ->
      credential = session.credential

      with true <- state in [:challenge, :verified, :recover, :reenroll],
           %Credential{} <- credential,
           {:ok, remaining} <- unused_recovery_code(credential, code),
           version = credential.version + 1,
           {:ok, _credential} <-
             credential
             |> Ecto.Changeset.change(
               version: version,
               recovery_required: true,
               activated_at: nil,
               last_totp_step: -1,
               enrollment_session_id: nil,
               enrollment_expires_at: nil,
               recovery_code_hashes: remaining
             )
             |> Repo.update() do
        tokens = Repo.all(from t in UserToken, where: t.user_id == ^session.user.id)
        Repo.delete_all(from t in UserToken, where: t.user_id == ^session.user.id)
        {token, token_record} = UserToken.build_session_token(session.user)

        {:ok, new_session} =
          token_record
          |> Ecto.Changeset.change(
            mfa_recovery_version: version,
            mfa_recovery_expires_at: DateTime.add(Clock.utc_now(), @recovery_seconds, :second)
          )
          |> Repo.insert()

        {:ok,
         %{user: session.user, token: token, session_id: new_session.id, expired_tokens: tokens}}
      else
        _ -> {:error, :invalid_recovery_code}
      end
    end)
  end

  defp unused_recovery_code(credential, code)
       when is_binary(code) and byte_size(code) in 1..64 do
    if String.valid?(code) do
      normalized = code |> String.trim() |> String.upcase()

      if normalized =~ ~r/\A[A-Z2-7]{26}\z/ do
        hash = :crypto.hash(:sha256, normalized)

        {used, remaining} =
          Enum.split_with(credential.recovery_code_hashes, fn stored ->
            byte_size(stored) == 32 and Plug.Crypto.secure_compare(stored, hash)
          end)

        if used == [], do: {:error, :invalid_recovery_code}, else: {:ok, remaining}
      else
        {:error, :invalid_recovery_code}
      end
    else
      {:error, :invalid_recovery_code}
    end
  end

  defp unused_recovery_code(_credential, _code), do: {:error, :invalid_recovery_code}

  @doc "Consumes an unused TOTP period and grants this existing login session MFA access."
  def verify_code(session_id, code), do: verify_code(session_id, code, false)

  @doc "Browser MFA challenge issuance with an atomically replaced raw login token."
  def verify_code_session(session_id, code), do: verify_code(session_id, code, true)

  defp verify_code(session_id, code, rotate?) do
    locked_session(session_id, fn session, state ->
      credential = session.credential

      with true <- state in [:challenge, :verified],
           {:ok, secret} <- Secret.decrypt(session.user.id, credential.secret_ciphertext),
           {:ok, step} <- valid_step(secret, code, credential.last_totp_step),
           {:ok, _credential} <-
             credential |> Ecto.Changeset.change(last_totp_step: step) |> Repo.update(),
           {:ok, grant} <- record_proof(session, credential.version, Clock.utc_now(), rotate?) do
        if rotate?, do: {:ok, grant}, else: {:ok, :verified}
      else
        {:error, reason} -> {:error, reason}
        _ -> {:error, :not_enrolled}
      end
    end)
  end

  # A successful fresh normal-auth + MFA step establishes the full fixed window.
  # The context API keeps its token usable; browser entry points additionally
  # replace the bearer token and install it in the response before redirecting.
  defp record_proof(session, version, now, rotate?) do
    previous = Repo.get!(UserToken, session.id)

    {token, target} =
      if rotate?,
        do: UserToken.build_session_token(session.user),
        else: {previous.token, previous}

    with {:ok, _} <-
           target
           |> Ecto.Changeset.change(
             token: token,
             inserted_at: now,
             mfa_verified_at: now,
             mfa_version: version,
             mfa_recovery_version: nil,
             mfa_recovery_expires_at: nil
           )
           |> Repo.insert_or_update() do
      if rotate?, do: Repo.delete!(previous)

      {:ok,
       %{user: session.user, token: token, expired_tokens: if(rotate?, do: [previous], else: [])}}
    end
  end

  defp pending_for?(%Credential{enrollment_session_id: id} = credential, id),
    do: pending?(credential)

  defp pending_for?(_credential, _session_id), do: false

  defp pending?(%Credential{activated_at: nil, enrollment_expires_at: %DateTime{} = expires}),
    do: DateTime.after?(expires, Clock.utc_now())

  defp pending?(_credential), do: false

  # Accept the current and immediately previous 30-second period. Track the
  # matched period, including enrollment, so grace cannot permit replay.
  defp valid_step(secret, code, last_step) when is_binary(code) and byte_size(code) == 6 do
    now = DateTime.to_unix(Clock.utc_now())
    since = if last_step < 0, do: nil, else: last_step * 30

    case Enum.find([now, now - 30], &NimbleTOTP.valid?(secret, code, time: &1, since: since)) do
      nil -> {:error, :invalid_code}
      matched_time -> {:ok, Integer.floor_div(matched_time, 30)}
    end
  end

  defp valid_step(_secret, _code, _last_step), do: {:error, :invalid_code}

  defp locked_session(id, fun) when is_integer(id) do
    Repo.transact(fn ->
      with %UserToken{user_id: user_id} <- Repo.get(UserToken, id),
           %User{} <- Repo.one(from u in User, where: u.id == ^user_id, lock: "FOR UPDATE"),
           %UserToken{} <- Repo.one(from t in UserToken, where: t.id == ^id, lock: "FOR UPDATE"),
           {:ok, session, state} <- session_status(id),
           true <- fresh_auth?(session.user) do
        fun.(session, state)
      else
        {:error, reason} -> {:error, reason}
        false -> {:error, :reauthenticate}
        _ -> {:error, :unauthenticated}
      end
    end)
  end

  defp locked_session(_id, _fun), do: {:error, :unauthenticated}
end
