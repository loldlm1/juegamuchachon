defmodule JuegamuchachonWeb.AdminRecoveryTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Admin, Clock, Repo}
  alias Juegamuchachon.Accounts.UserToken
  alias Juegamuchachon.Admin.Credential

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
  end

  setup %{conn: conn} do
    now = DateTime.utc_now(:second)

    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> now end, [name: TestClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, TestClock)
    on_exit(fn -> Application.delete_env(:juegamuchachon, :clock) end)
    unique = System.unique_integer([:positive])
    {:ok, conn: %{conn | remote_ip: {198, 19, rem(div(unique, 250), 250), rem(unique, 250)}}}
  end

  test "a recovery code rotates the login and grants only restricted reenrollment", %{conn: conn} do
    {old_admin, user, _secret, codes} = enrolled_owner(conn)
    caller = log_in_user(conn, user)
    old_caller_token = get_session(caller, :user_token)
    old_admin_token = get_session(old_admin, :user_token)
    original = credential(user)
    response = recover(caller, hd(codes))

    assert redirected_to(response) == "/admin/mfa/enroll"
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    assert get_session(response, :user_token) != old_caller_token
    refute Accounts.get_user_by_session_token(old_caller_token)
    refute Accounts.get_user_by_session_token(old_admin_token)
    assert get(old_admin, "/admin") |> redirected_to() == "/users/log-in"
    assert get(caller, "/admin") |> redirected_to() == "/users/log-in"

    recovered = recycle(response)
    assert get(recovered, "/users/settings").status == 200
    assert get(recovered, "/admin") |> redirected_to() == "/admin/mfa/enroll"
    assert {:ok, _, :reenroll} = Admin.session_status(id(response))
    current = credential(user)
    assert Map.get(current, :recovery_required)
    assert is_nil(current.activated_at)
    assert current.version == original.version + 1
    assert length(current.recovery_code_hashes) == 7
    refute :crypto.hash(:sha256, hd(codes)) in current.recovery_code_hashes
    assert :crypto.hash(:sha256, Enum.at(codes, 1)) in current.recovery_code_hashes
    token = Repo.get!(UserToken, id(response))
    assert is_nil(token.mfa_verified_at)
    assert Map.get(token, :mfa_recovery_version) == current.version
    assert DateTime.diff(Map.get(token, :mfa_recovery_expires_at), Clock.utc_now()) == 300
  end

  test "invalid, malformed and used recovery material cannot change credentials or sessions", %{
    conn: conn
  } do
    {caller, user, _secret, codes} = enrolled_owner(conn)
    original = credential(user)

    for code <- ["INVALID", String.duplicate("A", 26), [hd(codes)], String.duplicate("A", 3_000)] do
      assert recover(caller, code) |> html_response(422) =~ ~r/inválid[oa]/
      assert credential(user).version == original.version
      assert length(credential(user).recovery_code_hashes) == 8
      assert Accounts.get_user_by_session_token(get_session(caller, :user_token))
    end

    for malformed <- [%{"recovery" => "invalid"}, %{"recovery" => [hd(codes)]}] do
      assert post(caller, "/admin/mfa/recovery", malformed).status == 422
      assert credential(user).version == original.version
    end

    response = recover(caller, hd(codes))
    assert redirected_to(response) == "/admin/mfa/enroll"
    reused = recover(recycle(response), hd(codes))
    assert html_response(reused, 422) =~ "inválido"
    assert credential(user).version == original.version + 1
    assert length(credential(user).recovery_code_hashes) == 7
  end

  test "expired restricted grants deny enrollment but unused old codes still permit retry", %{
    conn: conn
  } do
    {caller, user, _secret, codes} = enrolled_owner(conn)
    first = recover(caller, hd(codes))
    assert redirected_to(first) == "/admin/mfa/enroll"
    advance(299)
    pending_secret = prepare(recycle(first))
    advance(2)
    assert {:ok, _, :recover} = Admin.session_status(id(first))
    assert get(recycle(first), "/admin") |> redirected_to() == "/admin/mfa/recovery"
    assert get(recycle(first), "/admin/mfa/enroll") |> redirected_to() == "/admin/mfa/recovery"
    assert post(recycle(first), "/admin/mfa/start").status == 422

    assert post(recycle(first), "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(pending_secret)}}).status ==
             422

    assert recover(recycle(first), hd(codes)).status == 422
    retry = recover(recycle(first), Enum.at(codes, 1))
    assert redirected_to(retry) == "/admin/mfa/enroll"
    refute Accounts.get_user_by_session_token(get_session(first, :user_token))
    assert {:ok, _, :reenroll} = Admin.session_status(id(retry))
    assert length(credential(user).recovery_code_hashes) == 6
  end

  test "fresh email recovery cannot bypass active or recovery-required MFA", %{conn: conn} do
    {original, user, old_secret, codes} = enrolled_owner(conn)
    first_login = password_login(conn, user)
    assert get(recycle(first_login), "/admin") |> redirected_to() == "/admin/mfa/challenge"
    assert post(recycle(first_login), "/admin/mfa/start").status == 422
    grant = recover(recycle(first_login), hd(codes))
    assert redirected_to(grant) == "/admin/mfa/enroll"
    # A deliberate second message obeys the shared recipient cooldown.
    advance(60)
    second_login = password_login(conn, user)
    assert {:ok, _, :recover} = Admin.session_status(id(second_login))
    assert get(recycle(second_login), "/admin") |> redirected_to() == "/admin/mfa/recovery"

    assert get(recycle(second_login), "/admin/mfa/enroll") |> redirected_to() ==
             "/admin/mfa/recovery"

    assert post(recycle(second_login), "/admin/mfa/start").status == 422

    assert post(recycle(second_login), "/admin/mfa/challenge", %{
             "mfa" => %{"code" => totp(old_secret)}
           }).status == 422

    assert get(original, "/admin") |> redirected_to() == "/users/log-in"
  end

  test "new enrollment replaces old secrets and remaining codes before normal admin access resumes",
       %{conn: conn} do
    {old_session, user, old_secret, old_codes} = enrolled_owner(conn)
    grant = recover(log_in_user(conn, user), hd(old_codes))
    assert redirected_to(grant) == "/admin/mfa/enroll"
    current = recycle(grant)
    new_secret = prepare(current)
    activated = post(current, "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(new_secret)}})
    assert activated.status == 200
    body = html_response(activated, 200)
    new_codes = recovery_codes(body)
    assert length(new_codes) == 8
    assert get_resp_header(activated, "cache-control") == ["private, no-store"]
    refute Map.get(credential(user), :recovery_required)
    assert {:ok, _, :verified} = Admin.session_status(id(activated))
    assert get(recycle(activated), "/admin") |> html_response(200) =~ "Administración"
    token = Repo.get!(UserToken, id(activated))
    assert is_nil(Map.get(token, :mfa_recovery_expires_at))
    assert is_nil(Map.get(token, :mfa_recovery_version))

    assert credential(user).recovery_code_hashes ==
             Enum.map(new_codes, &:crypto.hash(:sha256, &1))

    refute :crypto.hash(:sha256, Enum.at(old_codes, 1)) in credential(user).recovery_code_hashes
    assert get(old_session, "/admin") |> redirected_to() == "/users/log-in"

    fresh_login = password_login(conn, user)
    assert get(recycle(fresh_login), "/admin") |> redirected_to() == "/admin/mfa/challenge"
    assert recover(recycle(fresh_login), Enum.at(old_codes, 1)).status == 422
    advance(30)

    assert post(recycle(fresh_login), "/admin/mfa/challenge", %{
             "mfa" => %{"code" => totp(old_secret)}
           }).status == 422

    assert post(recycle(fresh_login), "/admin/mfa/challenge", %{
             "mfa" => %{"code" => totp(new_secret)}
           })
           |> redirected_to() == "/admin"
  end

  test "anonymous, ordinary and expired logins cannot consume recovery codes", %{conn: conn} do
    assert get(conn, "/admin/mfa/recovery") |> redirected_to() == "/users/log-in"
    player = log_in_user(conn, user_fixture())
    assert get(player, "/admin/mfa/recovery").status == 403
    assert recover(player, String.duplicate("A", 26)).status == 403
    {owner, user, _secret, codes} = enrolled_owner(conn)
    advance(1_201)
    assert recover(owner, hd(codes)) |> redirected_to() == "/users/log-in"
    assert length(credential(user).recovery_code_hashes) == 8
  end

  test "recovery attempts share the bounded account budget without consuming codes", %{conn: conn} do
    {owner, user, _secret, _codes} = enrolled_owner(conn)
    for _ <- 1..8, do: assert(recover(owner, String.duplicate("A", 26)).status == 422)

    assert recover(owner, String.duplicate("A", 26)) |> html_response(429) =~
             "Demasiados intentos"

    assert length(credential(user).recovery_code_hashes) == 8
  end

  test "recovery rotates remembered login and keeps all MFA material out of cookies and debug logs",
       %{conn: conn} do
    import ExUnit.CaptureLog
    {_owner, user, secret, codes} = enrolled_owner(conn)

    remembered =
      post(conn, "/users/log-in", %{
        "user" => %{"identifier" => user.email, "password" => valid_user_password()}
      })

    caller = recycle(remembered)
    old_token = get_session(remembered, :user_token)
    cookie_name = "_juegamuchachon_web_user_remember_me"
    old_cookie = remembered.resp_cookies[cookie_name].value
    previous = Logger.level()
    Logger.configure(level: :debug)
    on_exit(fn -> Logger.configure(level: previous) end)

    log =
      capture_log(fn ->
        assert post(caller, "/admin/mfa/recovery", %{"recovery" => hd(codes)}).status == 422
        send(self(), {:recovered, recover(caller, hd(codes))})
      end)

    assert_receive {:recovered, response}
    assert redirected_to(response) == "/admin/mfa/enroll"
    assert get_session(response, :user_remember_me)
    rotated? = response.resp_cookies[cookie_name].value != old_cookie
    installed? = response.cookies[cookie_name] == get_session(response, :user_token)
    revoked? = is_nil(Accounts.get_user_by_session_token(old_token))
    assert rotated?
    assert installed?
    assert revoked?
    assert log =~ "POST /admin/mfa/recovery"
    sensitive = [Base.encode32(secret, padding: false), inspect(old_token) | codes]

    for material <- sensitive do
      leaked? =
        Enum.any?(
          [
            log,
            inspect(get_session(response)),
            inspect(response.resp_cookies),
            inspect(response.assigns.flash)
          ],
          &String.contains?(&1, material)
        )

      refute leaked?
    end

    hidden? =
      not String.contains?(
        inspect(Repo.get!(UserToken, id(response))),
        inspect(get_session(response, :user_token))
      )

    assert hidden?
  end

  defp enrolled_owner(conn) do
    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    conn = log_in_user(conn, user)
    secret = prepare(conn)
    response = post(conn, "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(secret)}})
    assert response.status == 200
    {response, user, secret, response |> html_response(200) |> recovery_codes()}
  end

  defp prepare(conn) do
    response = post(conn, "/admin/mfa/start")
    assert response.status == 200
    body = html_response(response, 200)
    [_, key] = Regex.run(~r/id="mfa-setup-key"[^>]*>([^<]+)</, body)
    Base.decode32!(String.trim(key), padding: false)
  end

  defp recovery_codes(body),
    do: Regex.scan(~r/<li>([A-Z2-7]{26})<\/li>/, body, capture: :all_but_first) |> List.flatten()

  defp password_login(conn, user) do
    post(conn, "/users/log-in", %{
      "user" => %{"identifier" => user.email, "password" => valid_user_password()}
    })
  end

  defp credential(user), do: Repo.get_by!(Credential, user_id: user.id)
  defp id(conn), do: Admin.session_id(get_session(conn, :user_token))
  defp totp(secret), do: NimbleTOTP.verification_code(secret, time: Clock.utc_now())
  defp advance(seconds), do: Agent.update(TestClock, &DateTime.add(&1, seconds, :second))

  defp recover(conn, code),
    do: post(conn, "/admin/mfa/recovery", %{"recovery" => %{"code" => code}})
end
