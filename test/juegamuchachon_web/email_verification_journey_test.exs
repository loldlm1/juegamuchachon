defmodule JuegamuchachonWeb.EmailVerificationJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  require Phoenix.ChannelTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Repo, Games, Mailer, Rooms, Wallets}
  alias Accounts.{User, UserToken, Scope}

  defmodule Clock do
    def utc_now, do: Application.fetch_env!(:juegamuchachon, :verification_test_now)
  end

  defmodule FailingAdapter do
    use Swoosh.Adapter
    def deliver(_, _), do: {:error, :delivery_failed}
  end

  setup do
    keys = [:clock, :verification_test_now, :environment, :rooms_fixture_enabled, Mailer]
    previous = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :verification_test_now, DateTime.utc_now(:second))
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)

    on_exit(fn ->
      for {key, value} <- previous do
        case value do
          {:ok, val} -> Application.put_env(:juegamuchachon, key, val)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    :ok
  end

  test "GET is harmless; deliberate verification is single use and creates no login", %{
    conn: conn
  } do
    user = passwordless_user_fixture()
    authed = log_in_user(conn, user)
    assert get(authed, "/users/verification") |> html_response(200) =~ "Reenviar verificación"
    refute_received {:email, _}
    assert post(authed, "/users/verification", %{}) |> redirected_to() == "/users/verification"
    assert_receive {:email, mail}
    [_, token] = Regex.run(~r{/users/verify-email/([^\s]+)}, mail.text_body)
    assert mail.text_body =~ "7 días"

    assert get(build_conn(), "/users/verify-email/#{token}") |> html_response(200) =~
             "Confirmar correo"

    refute User.email_verified?(Accounts.get_user!(user.id))

    assert Repo.exists?(
             from t in UserToken, where: t.user_id == ^user.id and t.context == "verify_email"
           )

    refused_login = post(build_conn(), "/users/log-in", %{"user" => %{"token" => token}})
    refute get_session(refused_login, :user_token)
    confirmed = post(build_conn(), "/users/verify-email", %{"token" => token})
    assert redirected_to(confirmed) == "/users/verification"
    refute get_session(confirmed, :user_token)
    assert User.email_verified?(Accounts.get_user!(user.id))
    assert Accounts.get_user_by_session_token(get_session(authed, :user_token))

    assert get(build_conn(), "/users/verify-email/#{token}") |> html_response(200) =~
             "inválido, caducó o ya fue usado"

    assert post(build_conn(), "/users/verify-email", %{"token" => token}).status == 422
  end

  test "proof binds account and address and rejects login purpose", %{conn: conn} do
    user = passwordless_user_fixture()
    other = passwordless_user_fixture()
    token = verification(user)

    assert post(log_in_user(conn, other), "/users/verify-email", %{"token" => token}).status ==
             422

    refute User.email_verified?(Accounts.get_user!(other.id))
    {login, _} = generate_user_magic_link_token(user)
    assert post(build_conn(), "/users/verify-email", %{"token" => login}).status == 422
    assert post(build_conn(), "/users/log-in", %{"user" => %{"token" => login}}).status == 422
    refute User.email_verified?(Accounts.get_user!(user.id))
    Repo.update!(Ecto.Changeset.change(user, email: unique_user_email()))
    assert post(build_conn(), "/users/verify-email", %{"token" => token}).status == 422
  end

  test "seven-day boundary and future credentials are rejected; proof itself persists" do
    now = Clock.utc_now()
    user = passwordless_user_fixture()
    token = verification(user)
    advance(7 * 86_400 - 1)
    assert {:ok, verified} = Accounts.verify_user_email(token)
    advance(1_000_000)
    assert User.email_verified?(Accounts.get_user!(verified.id))

    Application.put_env(:juegamuchachon, :verification_test_now, now)
    expired = verification(passwordless_user_fixture())
    advance(7 * 86_400)
    assert {:error, :invalid_token} = Accounts.verify_user_email(expired)
    Application.put_env(:juegamuchachon, :verification_test_now, DateTime.add(now, -1, :second))
    assert {:error, :invalid_token} = Accounts.verify_user_email(expired)
  end

  test "failed resend preserves proof and successful confirmation consumes every outstanding proof" do
    user = passwordless_user_fixture()
    first = verification(user)
    advance(60)
    second = verification(user)
    advance(60)
    Application.put_env(:juegamuchachon, Mailer, adapter: FailingAdapter)
    assert {:error, :delivery_failed} = Accounts.deliver_verification_instructions(user, & &1)
    assert {:ok, _} = Accounts.verify_user_email(first)
    assert {:error, :invalid_token} = Accounts.verify_user_email(second)

    refute Repo.exists?(
             from t in UserToken, where: t.user_id == ^user.id and t.context == "verify_email"
           )
  end

  test "historical/manual confirmations and real-address fake mail never become mailbox proof", %{
    conn: conn
  } do
    user =
      passwordless_user_fixture(%{email: "pending-owner@real-mail.invalid-domain.org"})
      |> set_password()

    user = Repo.update!(Ecto.Changeset.change(user, confirmed_at: Clock.utc_now()))
    token = verification(user)
    assert {:error, :unproven_delivery} = Accounts.verify_user_email(token)
    refute User.email_verified?(Accounts.get_user!(user.id))
    authed = log_in_user(conn, user)
    assert get(authed, "/").status == 200
    assert get(authed, "/practica/integracion").status == 200
    assert get(authed, "/saldo").status == 403
    assert {:error, :ineligible} = Wallets.overview(Scope.for_user(user))
    assert Accounts.get_user!(user.id).hashed_password == user.hashed_password
    assert Accounts.get_user!(user.id).confirmed_at == user.confirmed_at
  end

  test "unverified practice has no wallet rewards, and HTTP, LiveView, socket and SQL admission fail",
       %{conn: conn} do
    user = passwordless_user_fixture() |> set_password()
    authed = log_in_user(conn, user)
    token = get_session(authed, :user_token)
    token_id = Repo.get_by!(UserToken, token: token).id
    assert get(authed, "/practica/integracion").status == 200
    assert get(authed, "/practica/integracion/worker.js").status == 200
    assert post(authed, "/practica/integracion/completar", %{prize: 999}).status == 404
    assert get(authed, "/saldo").status == 403

    assert post(authed, "/saldo/recargas", %{amount: "10", operation_id: Ecto.UUID.generate()}).status ==
             403

    assert :error =
             Phoenix.ChannelTest.connect(JuegamuchachonWeb.GameSocket, %{},
               connect_info: %{session: %{"user_token" => token}}
             )

    assert {:error, :unauthorized} = Games.authenticate(token)
    refute Games.valid_session?(user.id, token_id)
    assert {:error, _} = Rooms.join(Scope.for_user(user), Ecto.UUID.generate(), %{})
    refute Repo.get(Juegamuchachon.Wallets.Wallet, user.id)
  end

  test "verified password access and recharge survive a mail outage without new mail", %{
    conn: conn
  } do
    user = passwordless_user_fixture()
    assert {:ok, user} = Accounts.verify_user_email(verification(user))
    user = set_password(user)
    flush_mail()
    Application.put_env(:juegamuchachon, Mailer, adapter: FailingAdapter)

    logged =
      post(conn, "/users/log-in", %{
        "user" => %{"email" => user.email, "password" => valid_user_password()}
      })

    assert get_session(logged, :user_token)
    assert get(recycle(logged), "/saldo").status == 200

    assert {:ok, _} =
             Wallets.recharge(Scope.for_user(user), %{
               "amount" => "10,00",
               "operation_id" => Ecto.UUID.generate()
             })

    refute_received {:email, _}
  end

  test "email changes require fresh ownership, explicit confirmation and replace address-bound proof",
       %{conn: conn} do
    user = user_fixture() |> set_password()
    new_email = unique_user_email()
    {old_proof, row} = UserToken.build_email_token(user, "verify_email")
    Repo.insert!(row)
    {old_login, _} = generate_user_magic_link_token(user)
    authed = log_in_user(conn, user)

    token =
      extract_user_token(
        &Accounts.deliver_user_update_email_instructions(
          %{user | email: new_email},
          user.email,
          &1
        )
      )

    {:ok, view, _} = live(authed, "/users/settings/confirm-email/#{token}")
    assert Accounts.get_user!(user.id).email == user.email
    assert User.email_verified?(Accounts.get_user!(user.id))

    assert {:error, {:live_redirect, %{to: "/users/settings"}}} =
             view
             |> form("#email_change_confirmation", %{"user" => %{"token" => token}})
             |> render_submit()

    changed = Accounts.get_user!(user.id)
    assert changed.email == new_email
    assert changed.email_verified_address == new_email
    assert User.email_verified?(changed)
    refute User.mailbox_verified?(changed)
    assert changed.hashed_password == user.hashed_password
    assert {:error, :invalid_token} = Accounts.verify_user_email(old_proof)
    assert post(build_conn(), "/users/log-in", %{"user" => %{"token" => old_login}}).status == 422

    assert {:error, _} =
             Accounts.update_user_email(%{changed | authenticated_at: Clock.utc_now()}, token)
  end

  test "password accounts require their own fresh session; revoked and stale sessions cannot prove ownership",
       %{conn: conn} do
    user = passwordless_user_fixture() |> set_password()
    token = verification(user)
    assert {:error, :reauthenticate} = Accounts.verify_user_email(token)
    session = log_in_user(conn, user) |> get_session(:user_token)
    advance(1_200)
    assert {:error, :reauthenticate} = Accounts.verify_user_email(token, session)
    fresh = Accounts.generate_user_session_token(user)
    assert {:ok, verified} = Accounts.verify_user_email(token, fresh)
    assert verified.hashed_password == user.hashed_password
    assert User.email_verified?(verified)
  end

  test "a connected wallet and existing game SQL identity lose admission when their proof is revoked",
       %{conn: conn} do
    user = user_fixture()
    authed = log_in_user(conn, user)
    token_id = Repo.get_by!(UserToken, token: get_session(authed, :user_token)).id
    {:ok, view, _} = live(authed, "/saldo")
    assert Games.valid_session?(user.id, token_id)

    Repo.query!(
      "UPDATE users SET email_verified_at = NULL, email_verified_address = NULL, email_verification_source = NULL WHERE id = $1",
      [user.id]
    )

    refute Games.valid_session?(user.id, token_id)
    Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "wallet:#{user.id}", :wallet_updated)
    assert_redirect(view, "/users/log-in")
    refute Repo.exists?(from o in Juegamuchachon.Wallets.Operation, where: o.user_id == ^user.id)
  end

  test "synthetic proof is rejected in production and arbitrary staging accounts" do
    user = passwordless_user_fixture()
    token = verification(user)
    Application.put_env(:juegamuchachon, :environment, :production)
    assert {:error, :unproven_delivery} = Accounts.verify_user_email(token)
    Application.put_env(:juegamuchachon, :environment, :staging)
    assert {:error, :unproven_delivery} = Accounts.verify_user_email(token)
    Application.put_env(:juegamuchachon, :environment, :test)
    assert {:ok, verified} = Accounts.verify_user_email(token)
    refute User.mailbox_verified?(verified)
    Application.put_env(:juegamuchachon, :environment, :production)
    refute User.email_verified?(verified)
    refute Repo.exists?(from u in User.verified_users_query(), where: u.id == ^user.id)
  end

  test "password registration sends a purpose-only credential consumed in its own login", %{
    conn: conn
  } do
    attrs = valid_user_attributes()
    {:ok, view, _} = live(conn, "/users/register")
    view |> form("#registration_form", user: attrs) |> render_submit()
    assert_receive {:email, mail}
    [_, proof] = Regex.run(~r{/users/verify-email/([^\s]+)}, mail.text_body)
    refute mail.text_body =~ "/users/log-in/"
    refute_received {:email, _}
    assert post(conn, "/users/log-in", %{"user" => %{"token" => proof}}).status == 422
    assert post(conn, "/users/verify-email", %{"token" => proof}).status == 422

    logged =
      post(conn, "/users/log-in", %{
        "user" => %{"identifier" => attrs.username, "password" => attrs.password}
      })

    session = get_session(logged, :user_token)
    verified = post(recycle(logged), "/users/verify-email", %{"token" => proof})
    assert get_session(verified, :user_token) == session
    assert User.email_verified?(Accounts.get_user_by_email(attrs.email))
    assert post(recycle(verified), "/users/verify-email", %{"token" => proof}).status == 422
  end

  test "historical owner keeps MFA and history while requiring dedicated proof", %{conn: conn} do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    before = Repo.get_by!(Juegamuchachon.Admin.Credential, user_id: owner.user.id)

    Repo.query!(
      "UPDATE users SET email_verified_at = NULL, email_verified_address = NULL, email_verification_source = NULL WHERE id = $1",
      [owner.user.id]
    )

    pending = Accounts.get_user!(owner.user.id)
    assert pending.confirmed_at == owner.user.confirmed_at
    assert get(owner.conn, "/admin").status in [302, 403]
    proof = verification(pending)
    assert post(owner.conn, "/users/verify-email", %{"token" => proof}).status == 302
    assert Repo.get_by!(Juegamuchachon.Admin.Credential, user_id: owner.user.id) == before
    assert {:ok, _, :verified} = Juegamuchachon.Admin.session_status(owner.session)
    assert Accounts.get_user!(owner.user.id).role == :admin
    assert Accounts.get_user!(owner.user.id).confirmed_at == owner.user.confirmed_at
  end

  test "verification POST retains the real CSRF guard and page privacy headers", %{conn: conn} do
    user = passwordless_user_fixture()
    token = verification(user)
    response = get(conn, "/users/verify-email/#{token}")
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    assert get_resp_header(response, "referrer-policy") == ["no-referrer"]

    assert_error_sent 403, fn ->
      build_conn()
      |> put_private(:plug_skip_csrf_protection, false)
      |> post("/users/verify-email", %{"token" => token})
    end

    refute User.email_verified?(Accounts.get_user!(user.id))
    assert {:ok, _} = Accounts.verify_user_email(token)
  end

  defp verification(user),
    do: extract_user_token(&Accounts.deliver_verification_instructions(user, &1))

  defp advance(seconds),
    do:
      Application.put_env(
        :juegamuchachon,
        :verification_test_now,
        DateTime.add(Clock.utc_now(), seconds, :second)
      )

  defp flush_mail do
    receive do
      {:email, _} -> flush_mail()
    after
      0 -> :ok
    end
  end
end
