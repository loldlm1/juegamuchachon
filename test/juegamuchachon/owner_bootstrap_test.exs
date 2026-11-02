defmodule Juegamuchachon.OwnerBootstrapTest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Admin, Repo, Wallets}
  alias Juegamuchachon.Accounts.{Scope, User, UserToken}
  @email "configured-owner@example.test"
  @password "synthetic first owner password"

  setup do
    previous = Application.fetch_env(:juegamuchachon, :owner_email)
    Application.put_env(:juegamuchachon, :owner_email, @email)

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :owner_email, value)
        :error -> Application.delete_env(:juegamuchachon, :owner_email)
      end
    end)

    :ok
  end

  test "bootstrap reserves the sole configured owner without inventing consent or MFA" do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    user = Accounts.get_user_by_email(@email)
    assert user.role == :admin
    assert User.valid_password?(user, @password)
    refute user.confirmed_at
    refute user.terms_version
    refute user.terms_accepted_at
    refute user.adult_declared_at
    refute Repo.exists?(Admin.Credential)
    token = Accounts.generate_user_session_token(user)
    refute match?({:ok, _, :verified}, Admin.session_status(Admin.session_id(token)))
    assert {:error, :ineligible} = Wallets.overview(Scope.for_user(user))
    refute Repo.exists?(Wallets.Wallet)
  end

  test "invalid or unconfigured inputs cannot create users" do
    assert {:error, :invalid_credentials} = Admin.bootstrap_owner(@email, "short")

    assert {:error, :owner_not_configured} =
             Admin.bootstrap_owner("other@example.test", @password)

    Application.delete_env(:juegamuchachon, :owner_email)
    assert {:error, :owner_not_configured} = Admin.bootstrap_owner(@email, @password)
    refute Repo.exists?(User)
  end

  test "a matching public registration is never taken over" do
    user = unconfirmed_user_fixture(email: @email) |> set_password()
    before = Repo.get!(User, user.id)
    assert {:error, :account_conflict} = Admin.bootstrap_owner(@email, @password)
    assert Repo.get!(User, user.id) == before
  end

  test "a competing owner is preserved" do
    other = user_fixture()
    assert {:ok, _} = Admin.promote_owner(other.email)
    assert {:error, :owner_already_assigned} = Admin.bootstrap_owner(@email, @password)
    refute Accounts.get_user_by_email(@email)
  end

  test "repeated setup preserves changed password and sessions" do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    user = Accounts.get_user_by_email(@email)
    token = Accounts.generate_user_session_token(user)
    assert {:ok, user} = Accounts.complete_onboarding(token, declarations())

    {:ok, {user, _}} =
      Accounts.update_user_password(user, %{password: "synthetic changed owner password"})

    token = Accounts.generate_user_session_token(user)
    before = Repo.get!(User, user.id)
    assert {:ok, :unchanged} = Admin.bootstrap_owner(@email, @password)
    assert Repo.get!(User, user.id) == before
    assert User.valid_password?(before, "synthetic changed owner password")
    refute User.valid_password?(before, @password)
    assert Accounts.get_user_by_session_token(token)
  end

  test "unconfirmed password owner confirmation requires its fresh logged-in session and genuine declarations" do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    user = Accounts.get_user_by_email(@email)
    raw = Accounts.generate_user_session_token(user)
    link = extract_user_token(&Accounts.deliver_login_instructions(user, &1))
    assert {:error, :onboarding_required} = Accounts.login_user_by_magic_link(link, raw)
    assert {:error, _} = Accounts.complete_onboarding(raw, %{"accept_terms" => "true"})
    assert {:ok, declared} = Accounts.complete_onboarding(raw, declarations())
    assert declared.terms_accepted_at && declared.adult_declared_at
    assert {:error, :reauthenticate} = Accounts.login_user_by_magic_link(link, nil)

    assert {:error, :reauthenticate} =
             Accounts.login_user_by_magic_link(link, :crypto.strong_rand_bytes(32))

    assert_raise RuntimeError, fn -> Accounts.login_user_by_magic_link(link) end
    assert {:ok, {confirmed, expired}} = Accounts.login_user_by_magic_link(link, raw)
    assert confirmed.confirmed_at
    assert confirmed.hashed_password == user.hashed_password
    assert Enum.any?(expired, &(&1.token == raw))
    assert {:error, :not_found} = Accounts.login_user_by_magic_link(link, raw)
  end

  test "pending owner DB state cannot be confirmed before declarations or used financially" do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    user = Accounts.get_user_by_email(@email)

    invalid =
      user
      |> Ecto.Changeset.change(confirmed_at: DateTime.utc_now(:second))
      |> Ecto.Changeset.check_constraint(:terms_version,
        name: :users_declarations_or_pending_owner
      )

    assert {:error, _} = Repo.update(invalid)

    assert {:error, :ineligible} =
             Wallets.recharge(Scope.for_user(user), %{
               "amount" => "100,00",
               "operation_id" => Ecto.UUID.generate()
             })

    refute Repo.exists?(Wallets.Operation)
  end

  test "stale, future and revoked normal sessions cannot consent or confirm the owner" do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    user = Accounts.get_user_by_email(@email)
    fresh = Accounts.generate_user_session_token(user)
    now = Juegamuchachon.Clock.utc_now()

    for at <- [DateTime.add(now, -1201), DateTime.add(now, 30)] do
      token = Accounts.generate_user_session_token(%{user | authenticated_at: at})
      assert {:error, :reauthenticate} = Accounts.complete_onboarding(token, declarations())
    end

    revoked = Accounts.generate_user_session_token(user)
    Accounts.delete_user_session_token(revoked)
    assert {:error, :reauthenticate} = Accounts.complete_onboarding(revoked, declarations())
    assert {:ok, declared} = Accounts.complete_onboarding(fresh, declarations())
    link = extract_user_token(&Accounts.deliver_login_instructions(declared, &1))

    for at <- [DateTime.add(now, -1201), DateTime.add(now, 30)] do
      token = Accounts.generate_user_session_token(%{declared | authenticated_at: at})
      assert {:error, :reauthenticate} = Accounts.login_user_by_magic_link(link, token)
    end

    other = user_fixture()
    other_token = Accounts.generate_user_session_token(other)
    assert {:error, :reauthenticate} = Accounts.login_user_by_magic_link(link, other_token)
    assert {:error, :reauthenticate} = Accounts.login_user_by_magic_link(link, revoked)
    refute Repo.get!(User, user.id).confirmed_at
    assert {:ok, {_confirmed, _}} = Accounts.login_user_by_magic_link(link, fresh)
  end

  test "database rejects nullable player and partially accepted declaration states" do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    user = Accounts.get_user_by_email(@email)

    for attrs <- [
          [role: :player],
          [terms_version: User.terms_version()],
          [terms_accepted_at: DateTime.utc_now(:second)],
          [adult_declared_at: DateTime.utc_now(:second)]
        ] do
      invalid =
        user
        |> Ecto.Changeset.change(attrs)
        |> Ecto.Changeset.check_constraint(:terms_version,
          name: :users_declarations_or_pending_owner
        )

      assert {:error, _} = Repo.update(invalid)
    end

    assert {:ok, :unchanged} = Admin.bootstrap_owner(@email, @password)
    assert Repo.get!(User, user.id) == user
  end

  test "repeated bootstrap preserves enrolled MFA, recovery hashes and verified sessions" do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    user = Accounts.get_user_by_email(@email)
    token = Accounts.generate_user_session_token(user)
    assert {:ok, declared} = Accounts.complete_onboarding(token, declarations())
    link = extract_user_token(&Accounts.deliver_login_instructions(declared, &1))
    assert {:ok, {confirmed, _}} = Accounts.login_user_by_magic_link(link, token)
    token = Accounts.generate_user_session_token(confirmed)
    session = Admin.session_id(token)
    assert {:ok, secret} = Admin.begin_enrollment(session)
    code = NimbleTOTP.verification_code(secret, time: Juegamuchachon.Clock.utc_now())
    assert {:ok, codes} = Admin.confirm_enrollment(session, code)
    assert length(codes) == 8
    credential = Repo.get_by!(Admin.Credential, user_id: user.id)
    session_row = Repo.get!(UserToken, session)
    assert {:ok, :unchanged} = Admin.bootstrap_owner(@email, @password)
    assert Repo.get_by!(Admin.Credential, user_id: user.id) == credential
    assert Repo.get!(UserToken, session) == session_row
    assert {:ok, _, :verified} = Admin.session_status(session)
  end

  defp declarations,
    do: %{
      "accept_terms" => "true",
      "adult_declaration" => "true",
      "terms_version" => User.terms_version()
    }
end
