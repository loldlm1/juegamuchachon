defmodule JuegamuchachonWeb.PasswordResetJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Repo, Mailer, Wallets}
  alias Accounts.{User, UserToken, Scope}

  defmodule Clock do
    def utc_now, do: Application.fetch_env!(:juegamuchachon, :reset_test_now)
  end

  defmodule ControlledSMTP do
    def deliver(email, config) do
      send(config[:test_pid], {:email, email})

      case config[:test_result] do
        :timeout -> Process.sleep(:infinity)
        nil -> {:ok, "isolated-accepted"}
        result -> result
      end
    end
  end

  defmodule FailingAdapter do
    use Swoosh.Adapter
    def deliver(_, _), do: {:error, :delivery_failed}
  end

  setup do
    keys = [:clock, :reset_test_now, :environment, Mailer]
    previous = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :reset_test_now, DateTime.utc_now(:second))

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

  test "username and email request the same dedicated credential; GET is harmless", %{conn: conn} do
    user = user_fixture() |> set_password()
    assert get(conn, "/users/forgot-password") |> html_response(200) =~ "Usuario o correo"
    refute_received {:email, _}
    token = request_reset(String.upcase(user.username))
    assert_receive {:email, mail}
    assert mail.to == [{"", user.email}]
    assert mail.text_body =~ "15 minutos"
    refute mail.text_body =~ "/users/log-in/"
    raw = Base.url_decode64!(token, padding: false)

    assert Repo.get_by!(UserToken, context: "reset_password", user_id: user.id).token ==
             :crypto.hash(:sha256, raw)

    for _ <- 1..2 do
      response = get(build_conn(), "/users/reset-password/#{token}")
      assert html_response(response, 200) =~ "Nueva contraseña"
      assert get_resp_header(response, "cache-control") == ["private, no-store"]
      assert get_resp_header(response, "referrer-policy") == ["no-referrer"]
      refute get_session(response, :user_token)
    end

    assert Accounts.get_user!(user.id).hashed_password == user.hashed_password
    advance(60)
    second = request_reset("  #{String.upcase(user.email)}  ")
    refute second == token
  end

  test "unknown, unverified, historic fake proof and verified accounts receive the same response" do
    verified = user_fixture()
    pending = legacy_user_fixture()
    fake = legacy_user_fixture(%{email: "legacy@actual-mail.invalid-domain.org"})

    responses =
      for identifier <- [verified.email, pending.email, fake.email, "missing@example.test"] do
        post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => identifier}})
      end

    assert length(Enum.uniq(Enum.map(responses, &{&1.status, &1.resp_body, &1.assigns.flash}))) ==
             1

    assert_receive {:email, _}
    refute_received {:email, _}

    refute Repo.exists?(
             from t in UserToken,
               where: t.user_id in ^[pending.id, fake.id] and t.context == "reset_password"
           )
  end

  test "reset preserves account balance/history, revokes every prior credential and requires ordinary login" do
    user = user_fixture() |> set_password()
    authed = log_in_user(build_conn(), user)
    session = get_session(authed, :user_token)

    {:ok, _} =
      Wallets.recharge(Scope.for_user(user), %{
        "amount" => "10",
        "operation_id" => Ecto.UUID.generate()
      })

    before = Repo.get!(Juegamuchachon.Wallets.Wallet, user.id)
    token = request_reset(user.email)
    advance(60)
    other = request_reset(user.username)
    {login, _} = generate_user_magic_link_token(user)
    response = reset(token)
    assert redirected_to(response) == "/users/log-in"
    refute get_session(response, :user_token)
    updated = Accounts.get_user!(user.id)
    assert User.valid_password?(updated, "my replacement password")
    refute User.valid_password?(updated, valid_user_password())
    assert updated.username == user.username
    assert updated.terms_accepted_at == user.terms_accepted_at
    assert updated.email_verification_source == user.email_verification_source
    assert Repo.get!(Juegamuchachon.Wallets.Wallet, user.id) == before
    refute Accounts.get_user_by_session_token(session)
    assert get(recycle(authed), "/saldo").status == 302
    assert reset(token).status == 422
    assert reset(other).status == 422
    assert post(build_conn(), "/users/log-in", %{"user" => %{"token" => login}}).status == 422
    refute Repo.exists?(from t in UserToken, where: t.user_id == ^user.id)

    logged =
      post(build_conn(), "/users/log-in", %{
        "user" => %{"email" => user.email, "password" => "my replacement password"}
      })

    assert get_session(logged, :user_token)
  end

  test "logged-out passwordless legacy account verifies first then requests separate password authority" do
    user = legacy_user_fixture()
    assert is_nil(user.hashed_password)
    assert get(build_conn(), "/users/verification") |> html_response(200) =~ "Usuario o correo"
    post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => user.email}})
    refute_received {:email, _}

    response =
      post(build_conn(), "/users/verification", %{"user" => %{"identifier" => user.email}})

    assert response.status == 302
    assert_receive {:email, mail}
    [_, proof] = Regex.run(~r{/users/verify-email/([^\s]+)}, mail.text_body)
    assert reset(proof).status == 422
    verified = post(build_conn(), "/users/verify-email", %{"token" => proof})
    refute get_session(verified, :user_token)
    assert User.email_verified?(Accounts.get_user!(user.id))
    refute Accounts.get_user!(user.id).hashed_password
    advance(60)
    token = request_reset(user.email)
    assert reset(token).status == 302
    assert User.valid_password?(Accounts.get_user!(user.id), "my replacement password")
    assert Accounts.get_user!(user.id).id == user.id
  end

  test "reset and verification cannot substitute, and stale address or wrong signed-in account is refused" do
    user = user_fixture()
    token = request_reset(user.email)
    assert post(build_conn(), "/users/verify-email", %{"token" => token}).status == 422
    other_conn = log_in_user(build_conn(), user_fixture())
    assert reset(token, other_conn).status == 422
    assert Accounts.get_user!(user.id).hashed_password == user.hashed_password
    Repo.update!(Ecto.Changeset.change(user, email: unique_user_email()))
    assert reset(token).status == 422
  end

  test "fifteen-minute expiry is strict, future credentials fail, and expired reset rows are pruned" do
    user = user_fixture()
    token = request_reset(user.email)
    advance(899)

    assert get(build_conn(), "/users/reset-password/#{token}") |> html_response(200) =~
             "Nueva contraseña"

    advance(1)
    assert reset(token).status == 422
    assert get(build_conn(), "/users/reset-password/#{token}") |> html_response(200) =~ "caducó"
    fresh = request_reset(user.email)

    assert Repo.aggregate(
             from(t in UserToken, where: t.context == "reset_password" and t.user_id == ^user.id),
             :count
           ) == 1

    advance(-1)
    assert reset(fresh).status == 422
    advance(1)
    assert reset(fresh).status == 302
  end

  test "invalid password does not consume authority and validation never sends mail" do
    user = user_fixture()
    token = request_reset(user.email)
    flush_mail()

    invalid =
      post(build_conn(), "/users/reset-password", %{
        "token" => token,
        "user" => %{"password" => "short", "password_confirmation" => "different"}
      })

    assert html_response(invalid, 422) =~ "Nueva contraseña"
    refute_received {:email, _}
    assert reset(token).status == 302
  end

  test "duplicate deliberate requests are bounded and transport failure preserves earlier reset and password" do
    user = user_fixture() |> set_password()
    token = request_reset(user.email)
    flush_mail()
    post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => user.username}})
    refute_received {:email, _}
    advance(60)
    Application.put_env(:juegamuchachon, Mailer, adapter: FailingAdapter)

    response =
      post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => user.email}})

    assert response.status == 302
    assert Accounts.get_user!(user.id).hashed_password == user.hashed_password

    assert Repo.aggregate(
             from(t in UserToken, where: t.user_id == ^user.id and t.context == "reset_password"),
             :count
           ) == 1

    assert reset(token).status == 302
  end

  test "administrator reset retains MFA enrollment and recovery codes, but every old session loses authority" do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(build_conn(), password: true)
    before = Repo.get_by!(Juegamuchachon.Admin.Credential, user_id: owner.user.id)
    token = request_reset(owner.user.email)
    assert reset(token).status == 302
    assert Repo.get_by!(Juegamuchachon.Admin.Credential, user_id: owner.user.id) == before
    assert Accounts.get_user!(owner.user.id).role == :admin
    assert {:error, _} = Juegamuchachon.Admin.session_status(owner.session)

    logged =
      post(build_conn(), "/users/log-in", %{
        "user" => %{"email" => owner.user.email, "password" => "my replacement password"}
      })

    assert redirected_to(get(recycle(logged), "/admin")) == "/admin/mfa/challenge"
  end

  test "password reset cannot restore a used MFA recovery code or extend its restricted grant" do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(build_conn(), password: true)

    recovered =
      post(owner.conn, "/admin/mfa/recovery", %{"recovery" => %{"code" => hd(owner.codes)}})

    assert redirected_to(recovered) == "/admin/mfa/enroll"
    grant = get_session(recovered, :user_token)
    before = Repo.get_by!(Juegamuchachon.Admin.Credential, user_id: owner.user.id)
    assert before.recovery_required
    assert length(before.recovery_code_hashes) == 7
    assert reset(request_reset(owner.user.email)).status == 302
    refute Accounts.get_user_by_session_token(grant)
    assert Repo.get_by!(Juegamuchachon.Admin.Credential, user_id: owner.user.id) == before

    logged =
      post(build_conn(), "/users/log-in", %{
        "user" => %{"email" => owner.user.email, "password" => "my replacement password"}
      })

    assert redirected_to(get(recycle(logged), "/admin")) == "/admin/mfa/recovery"

    assert post(recycle(logged), "/admin/mfa/recovery", %{
             "recovery" => %{"code" => hd(owner.codes)}
           }).status == 422
  end

  test "production rejects synthetic proof" do
    synthetic = user_fixture()
    token = request_reset(synthetic.email)
    flush_mail()
    Application.put_env(:juegamuchachon, :environment, :production)
    assert reset(token).status == 422
    post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => synthetic.email}})
    refute_received {:email, _}
    refute User.mailbox_verified?(Accounts.get_user!(synthetic.id))
  end

  test "SMTP-origin mailbox proof authorizes reset, while an outage preserves password and earlier credential" do
    user = legacy_user_fixture(%{email: "owned-reset@real-mail.invalid-domain.org"})

    Application.put_env(:juegamuchachon, Mailer,
      adapter: Juegamuchachon.Mail.SMTP,
      environment: :staging,
      recipient_allowlist: [user.email],
      smtp_adapter: ControlledSMTP,
      delivery_timeout: 500,
      test_pid: self()
    )

    proof = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
    assert post(build_conn(), "/users/verify-email", %{"token" => proof}).status == 302
    user = Accounts.get_user!(user.id) |> set_password()
    assert User.mailbox_verified?(user)
    advance(60)
    token = request_reset(user.email)
    advance(60)
    Application.put_env(:juegamuchachon, Mailer, adapter: FailingAdapter)
    post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => user.email}})
    assert Accounts.get_user!(user.id).hashed_password == user.hashed_password
    assert reset(token).status == 302
    assert User.mailbox_verified?(Accounts.get_user!(user.id))
    assert Accounts.get_user!(user.id).email_verification_source == "smtp"
  end

  test "prior genuine proof never upgrades a newly fake real-address reset credential" do
    user = legacy_user_fixture(%{email: "fake-reset@real-mail.invalid-domain.org"})

    Application.put_env(:juegamuchachon, Mailer,
      adapter: Juegamuchachon.Mail.SMTP,
      environment: :staging,
      recipient_allowlist: [user.email],
      smtp_adapter: ControlledSMTP,
      delivery_timeout: 120,
      test_pid: self()
    )

    proof = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
    assert post(build_conn(), "/users/verify-email", %{"token" => proof}).status == 302
    user = Accounts.get_user!(user.id) |> set_password()
    advance(60)
    Application.put_env(:juegamuchachon, Mailer, adapter: Swoosh.Adapters.Test)
    token = request_reset(user.email)
    assert reset(token).status == 422
    assert Accounts.get_user!(user.id).hashed_password == user.hashed_password
    assert User.mailbox_verified?(Accounts.get_user!(user.id))

    assert Repo.get_by!(UserToken, user_id: user.id, context: "reset_password").delivery_source ==
             "local_unproven"
  end

  test "public reset and verification hide delivery eligibility within one bounded SMTP response window" do
    verified = legacy_user_fixture(%{email: "verified-timing@real-mail.invalid-domain.org"})
    pending = legacy_user_fixture(%{email: "pending-timing@real-mail.invalid-domain.org"})

    config = [
      adapter: Juegamuchachon.Mail.SMTP,
      environment: :staging,
      recipient_allowlist: [verified.email, pending.email],
      smtp_adapter: ControlledSMTP,
      delivery_timeout: 120,
      test_pid: self()
    ]

    Application.put_env(:juegamuchachon, Mailer, config)
    proof = extract_user_token(&Accounts.deliver_verification_instructions(verified, &1))
    assert post(build_conn(), "/users/verify-email", %{"token" => proof}).status == 302
    advance(60)

    for {path, eligible, ineligible} <- [
          {"/users/forgot-password", verified, pending},
          {"/users/verification", pending, verified}
        ] do
      results =
        for identifier <- [
              eligible.email,
              "unknown@example.test",
              ineligible.email,
              eligible.username
            ] do
          started = System.monotonic_time(:millisecond)
          response = post(build_conn(), path, %{"user" => %{"identifier" => identifier}})
          {response, System.monotonic_time(:millisecond) - started}
        end

      assert length(
               Enum.uniq(Enum.map(results, fn {conn, _} -> {conn.status, conn.assigns.flash} end))
             ) == 1

      for {response, elapsed} <- results do
        assert elapsed >= 100
        assert elapsed < 1_000
        assert response.status == 302
        refute response.assigns.flash["info"] =~ "recibirá"
      end

      before_count =
        Repo.aggregate(from(t in UserToken, where: t.user_id == ^eligible.id), :count)

      advance(60)
      Application.put_env(:juegamuchachon, Mailer, Keyword.put(config, :test_result, :timeout))
      started = System.monotonic_time(:millisecond)
      failed = post(build_conn(), path, %{"user" => %{"identifier" => eligible.email}})
      elapsed = System.monotonic_time(:millisecond) - started
      assert elapsed >= 100 and elapsed < 1_000
      assert failed.assigns.flash == elem(hd(results), 0).assigns.flash

      assert Repo.aggregate(from(t in UserToken, where: t.user_id == ^eligible.id), :count) ==
               before_count

      Application.put_env(:juegamuchachon, Mailer, config)
      advance(60)
    end
  end

  test "password-shaped requests cannot enter unrelated public mail actions" do
    for path <- ["/users/forgot-password", "/users/verification"] do
      assert post(build_conn(), path, %{
               "user" => %{"email" => "missing@example.test", "password" => "some long password"}
             }).status == 422
    end

    refute_received {:email, _}
  end

  test "reset POST has CSRF protection and bounded inputs" do
    token = request_reset(user_fixture().email)

    assert_error_sent 403, fn ->
      build_conn()
      |> put_private(:plug_skip_csrf_protection, false)
      |> post("/users/reset-password", %{
        "token" => token,
        "user" => %{"password" => "my replacement password"}
      })
    end

    assert post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => %{}}}).status ==
             422

    assert post(build_conn(), "/users/reset-password", %{
             "token" => String.duplicate("x", 513),
             "user" => %{}
           }).status == 422

    assert reset(token).status == 302
  end

  defp request_reset(identifier) do
    flush_mail()

    conn =
      post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => identifier}})

    assert redirected_to(conn) == "/users/forgot-password"
    assert_receive {:email, mail}
    send(self(), {:email, mail})
    [_, token] = Regex.run(~r{/users/reset-password/([^\s]+)}, mail.text_body)
    token
  end

  defp reset(token, conn \\ build_conn()),
    do:
      post(conn, "/users/reset-password", %{
        "token" => token,
        "user" => %{
          "password" => "my replacement password",
          "password_confirmation" => "my replacement password"
        }
      })

  defp advance(seconds),
    do:
      Application.put_env(
        :juegamuchachon,
        :reset_test_now,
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
