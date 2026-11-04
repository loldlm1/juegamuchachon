defmodule Juegamuchachon.Admin.StagingAgent do
  @moduledoc "Private staging-only technical identity; never evidence of SMTP mailbox delivery."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Repo}
  alias Accounts.User

  @email "staging-agent@juegamuchachon.invalid"
  @username "staging_agent"

  @doc "The one configured technical identity, or nil when any staging guard is absent."
  def configured_email do
    if Application.get_env(:juegamuchachon, :environment) == :staging and
         Application.get_env(:juegamuchachon, :staging_agent_enabled) == true and
         Application.get_env(:juegamuchachon, :staging_agent_email) == @email,
       do: @email
  end

  @doc false
  def verified?(%User{
        email: @email,
        email_verified_address: @email,
        username: @username,
        role: :admin,
        email_verification_source: "staging_agent"
      }),
      do: configured_email() == @email

  def verified?(_), do: false

  @doc "Explicit private operator provisioning. Repetition never resets a password, MFA or sessions."
  def provision(email, password) when is_binary(email) and is_binary(password) do
    cond do
      is_nil(configured_email()) ->
        {:error, :staging_agent_disabled}

      email != @email ->
        {:error, :identity_mismatch}

      owner_identity?(email) ->
        {:error, :owner_identity}

      true ->
        changeset =
          User.email_changeset(%User{}, %{email: email}, validate_unique: false)
          |> User.username_changeset(%{username: @username})
          |> User.password_changeset(%{password: password}, hash_password: false)

        if changeset.valid? do
          provision_validated(changeset, password)
        else
          {:error, :invalid_credentials}
        end
    end
  end

  def provision(_, _), do: {:error, :invalid_credentials}

  defp owner_identity?(email) do
    case Application.get_env(:juegamuchachon, :owner_email) do
      owner when is_binary(owner) -> String.downcase(owner) == String.downcase(email)
      _ -> false
    end
  end

  defp provision_validated(changeset, password) do
    Repo.transact(fn ->
      Repo.query!("SELECT pg_advisory_xact_lock($1::bigint)", [26_001])

      case Repo.one(from u in User, where: u.email == @email, lock: "FOR UPDATE") do
        nil ->
          changeset =
            changeset
            |> User.password_changeset(%{password: password})
            |> Ecto.Changeset.put_change(:role, :admin)
            |> Ecto.Changeset.put_change(:email_verified_at, Juegamuchachon.Clock.utc_now())
            |> Ecto.Changeset.put_change(:email_verified_address, @email)
            |> Ecto.Changeset.put_change(:email_verification_source, "staging_agent")
            |> Ecto.Changeset.unique_constraint(:email)
            |> Ecto.Changeset.check_constraint(:terms_version,
              name: :users_declarations_or_pending_owner
            )

          case Repo.insert(changeset) do
            {:ok, _} -> {:ok, :created}
            {:error, _} -> {:error, :account_conflict}
          end

        user ->
          if verified?(user) and User.email_verified?(user) and
               User.valid_password?(user, password),
             do: {:ok, :unchanged},
             else: {:error, :account_conflict}
      end
    end)
  end
end
