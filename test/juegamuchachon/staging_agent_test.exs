defmodule Juegamuchachon.StagingAgentTest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Admin, Repo, Wallets}
  alias Juegamuchachon.Accounts.{Scope, User, UserToken}
  alias Juegamuchachon.Admin.StagingAgent

  @email "staging-agent@juegamuchachon.invalid"
  @password "synthetic dedicated staging password"

  setup do
    keys = [:environment, :staging_agent_enabled, :staging_agent_email, :owner_email]
    before = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :environment, :staging)
    Application.put_env(:juegamuchachon, :staging_agent_enabled, true)
    Application.put_env(:juegamuchachon, :staging_agent_email, @email)
    Application.put_env(:juegamuchachon, :owner_email, "real-owner@example.test")

    on_exit(fn ->
      for {key, previous} <- before do
        case previous do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    :ok
  end

  test "private provisioner records technical provenance while leaving terms and MFA pending" do
    assert {:ok, :created} = StagingAgent.provision(@email, @password)
    user = Accounts.get_user_by_email(@email)
    assert user.role == :admin
    assert user.username == "staging_agent"
    assert User.valid_password?(user, @password)
    assert user.email_verification_source == "staging_agent"
    assert User.email_verified?(user)
    refute User.mailbox_verified?(user)

    assert JuegamuchachonWeb.AdminComponents.verification_label(user) ==
             "Acceso técnico de staging"

    refute User.declarations_complete?(user)
    refute user.confirmed_at
    refute user.adult_declared_at
    refute Repo.exists?(Admin.Credential)
    assert Repo.exists?(from u in User.verified_users_query(), where: u.id == ^user.id)
    token = Accounts.generate_user_session_token(user)
    assert {:error, :onboarding_required} = Admin.session_status(Admin.session_id(token))
    assert {:error, :ineligible} = Wallets.overview(Scope.for_user(user))
    assert {:ok, declared} = Accounts.complete_onboarding(token, declarations())
    assert {:ok, _, :enroll} = Admin.session_status(Admin.session_id(token))
    assert {:ok, _} = Wallets.overview(Scope.for_user(declared))
    refute Repo.exists?(Admin.Credential)
  end

  test "technical proof and SQL admission fail closed outside exact enabled staging identity" do
    assert {:ok, :created} = StagingAgent.provision(@email, @password)
    user = Accounts.get_user_by_email(@email)
    token = Accounts.generate_user_session_token(user)
    assert {:ok, user} = Accounts.complete_onboarding(token, declarations())

    for {key, value} <- [
          {:environment, :production},
          {:environment, :dev},
          {:environment, :test},
          {:staging_agent_enabled, false},
          {:staging_agent_email, nil},
          {:staging_agent_email, "foreign@example.test"}
        ] do
      previous = Application.fetch_env!(:juegamuchachon, key)
      Application.put_env(:juegamuchachon, key, value)
      assert {:error, :staging_agent_disabled} = StagingAgent.provision(@email, @password)
      refute User.email_verified?(user)
      refute Repo.exists?(from u in User.verified_users_query(), where: u.id == ^user.id)
      assert {:error, :unconfirmed} = Admin.session_status(Admin.session_id(token))
      assert {:error, :ineligible} = Wallets.overview(Scope.for_user(user))
      Application.put_env(:juegamuchachon, key, previous)
    end

    for forged <- [
          %{user | role: :player},
          %{user | email: "foreign@example.test", email_verified_address: "foreign@example.test"},
          %{user | username: "different_agent"},
          %{user | username: "STAGING_AGENT"},
          %{
            user
            | email: String.upcase(user.email),
              email_verified_address: String.upcase(user.email)
          },
          %{user | email_verified_address: String.upcase(user.email)},
          %{user | email_verified_address: "foreign@example.test"}
        ] do
      refute User.email_verified?(forged)
    end

    refute Accounts.EmailProof.valid_source?("staging_agent", @email)
  end

  test "PostgreSQL rejects technical proof with a foreign role or noncanonical identity" do
    assert {:ok, :created} = StagingAgent.provision(@email, @password)
    user = Accounts.get_user_by_email(@email)
    token = Accounts.generate_user_session_token(user)
    assert {:ok, user} = Accounts.complete_onboarding(token, declarations())

    for attrs <- [
          [role: :player],
          [email: String.upcase(@email)],
          [username: "STAGING_AGENT"],
          [username: nil],
          [email_verified_address: String.upcase(@email)],
          [email: "foreign@example.test", email_verified_address: "foreign@example.test"],
          [email_verified_at: nil]
        ] do
      changeset =
        user
        |> Ecto.Changeset.change(attrs)
        |> Ecto.Changeset.check_constraint(:email_verification_source,
          name: :users_email_proof_complete
        )

      assert {:error, _} = Repo.update(changeset)
    end

    assert Accounts.get_user_by_email(@email) == Repo.reload!(user)
  end

  test "ordinary public registration cannot claim a role or technical proof" do
    attrs = valid_user_attributes(%{role: :admin})
    assert {:error, _} = Accounts.register_user(attrs)
    strings = Map.new(attrs, fn {key, value} -> {Atom.to_string(key), value} end)
    assert {:error, _} = Accounts.register_user(strings)

    assert {:ok, ordinary} =
             Accounts.register_user(
               valid_user_attributes(%{
                 email_verification_source: "staging_agent",
                 email_verified_at: Juegamuchachon.Clock.utc_now(),
                 email_verified_address: @email
               })
             )

    assert ordinary.role == :player
    refute User.email_verified?(ordinary)
    refute ordinary.email_verification_source
    refute Repo.exists?(from u in User, where: u.role == :admin)
  end

  test "collisions, owner identity, wrong credentials and malformed input never reset accounts" do
    assert {:error, :identity_mismatch} = StagingAgent.provision("other@example.test", @password)
    assert {:error, :invalid_credentials} = StagingAgent.provision(@email, "short")
    assert {:error, :invalid_credentials} = StagingAgent.provision(nil, nil)
    Application.put_env(:juegamuchachon, :owner_email, String.upcase(@email))
    assert {:error, :owner_identity} = StagingAgent.provision(@email, @password)
    Application.put_env(:juegamuchachon, :owner_email, "real-owner@example.test")
    Application.put_env(:juegamuchachon, :environment, :test)
    collision = user_fixture(email: @email)
    before = Repo.get!(User, collision.id)
    Application.put_env(:juegamuchachon, :environment, :staging)
    assert {:error, :account_conflict} = StagingAgent.provision(@email, @password)
    assert Repo.get!(User, collision.id) == before
    Repo.delete!(collision)
    assert {:ok, :created} = StagingAgent.provision(@email, @password)
    before = Accounts.get_user_by_email(@email)

    assert {:error, :account_conflict} =
             StagingAgent.provision(@email, "synthetic wrong password")

    assert Accounts.get_user_by_email(@email) == before
    assert {:ok, :unchanged} = StagingAgent.provision(@email, @password)
  end

  test "username collision and foreign existing administrator are preserved" do
    Application.put_env(:juegamuchachon, :environment, :test)
    collision = user_fixture(username: "staging_agent")
    Application.put_env(:juegamuchachon, :environment, :staging)
    assert {:error, :account_conflict} = StagingAgent.provision(@email, @password)
    assert Repo.get!(User, collision.id) == collision
    Repo.delete!(collision)
    Application.put_env(:juegamuchachon, :environment, :test)
    foreign = user_fixture(email: @email)
    assert {:ok, foreign} = Admin.promote_owner(foreign.email)
    Application.put_env(:juegamuchachon, :environment, :staging)
    assert {:error, :account_conflict} = StagingAgent.provision(@email, @password)
    assert Repo.get!(User, foreign.id) == foreign
  end

  test "repeated provision preserves genuine MFA, recovery material and independently verified sessions" do
    # A separately verified genuine-mailbox owner has its own MFA authority.
    Application.put_env(:juegamuchachon, :environment, :test)
    owner = user_fixture()
    owner = Repo.update!(Ecto.Changeset.change(owner, email_verification_source: "smtp"))
    assert {:ok, owner} = Admin.promote_owner(owner.email)
    Application.put_env(:juegamuchachon, :environment, :staging)
    owner_token = Accounts.generate_user_session_token(owner)
    owner_session = Admin.session_id(owner_token)
    {:ok, owner_secret} = Admin.begin_enrollment(owner_session)
    {:ok, _} = Admin.confirm_enrollment(owner_session, code(owner_secret))
    owner_credential = Repo.get_by!(Admin.Credential, user_id: owner.id)
    owner_row = Repo.get!(UserToken, owner_session)
    assert {:ok, :created} = StagingAgent.provision(@email, @password)
    user = Accounts.get_user_by_email(@email)
    token = Accounts.generate_user_session_token(user)
    assert {:ok, _} = Accounts.complete_onboarding(token, declarations())
    session = Admin.session_id(token)
    assert {:ok, secret} = Admin.begin_enrollment(session)
    assert secret != owner_secret
    assert {:ok, codes} = Admin.confirm_enrollment(session, code(secret))
    assert length(codes) == 8
    credential = Repo.get_by!(Admin.Credential, user_id: user.id)
    row = Repo.get!(UserToken, session)
    assert {:ok, :unchanged} = StagingAgent.provision(@email, @password)
    assert Repo.get_by!(Admin.Credential, user_id: user.id) == credential
    assert Repo.get!(UserToken, session) == row
    assert Repo.get_by!(Admin.Credential, user_id: owner.id) == owner_credential
    assert Repo.get!(UserToken, owner_session) == owner_row
    assert {:ok, _, :verified} = Admin.session_status(session)
    assert {:ok, _, :verified} = Admin.session_status(owner_session)
    second_token = Accounts.generate_user_session_token(Accounts.get_user!(user.id))
    second_session = Admin.session_id(second_token)
    assert {:ok, _, :challenge} = Admin.session_status(second_session)
    assert {:error, _} = Admin.verify_code(second_session, code(owner_secret))
    Accounts.delete_user_session_token(token)
    assert {:error, :unauthenticated} = Admin.session_status(session)
    assert {:ok, _, :verified} = Admin.session_status(owner_session)
  end

  defp code(secret),
    do: NimbleTOTP.verification_code(secret, time: Juegamuchachon.Clock.utc_now())

  defp declarations, do: %{"accept_terms" => "true", "terms_version" => User.terms_version()}
end
