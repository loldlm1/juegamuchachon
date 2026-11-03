defmodule JuegamuchachonWeb.AdminLifetimeTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Phoenix.LiveViewTest
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Admin, Clock, Repo}
  alias Juegamuchachon.Accounts.UserToken
  alias Juegamuchachon.Admin.Credential

  @days14 14 * 86_400
  @cookie "_juegamuchachon_web_user_remember_me"

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
  end

  setup do
    now = DateTime.utc_now(:second)

    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> now end, [name: TestClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, TestClock)
    on_exit(fn -> Application.delete_env(:juegamuchachon, :clock) end)
    :ok
  end

  test "routine admin HTTP and connected writes survive minute twenty but expire at fourteen days",
       %{conn: conn} do
    %{conn: owner, session: id} = enrolled(conn)
    {:ok, view, _} = live(owner, "/admin")
    advance(1_201)
    assert get(owner, "/admin").status == 200
    assert render_click(view, "refresh") =~ "Administración"
    assert {:ok, _, :verified} = Admin.session_status(id)
    advance(@days14 - 1_202)
    assert {:ok, _, :verified} = Admin.session_status(id)
    advance(1)
    assert {:error, :unauthenticated} = Admin.session_status(id)
    assert {:error, {:redirect, %{to: "/users/log-in"}}} = render_click(view, "refresh")
  end

  test "MFA HTTP issuance rotates the raw login token and keeps full lifetime from the grant", %{
    conn: conn
  } do
    user = owner()
    first = log_in_user(conn, user)
    old = get_session(first, :user_token)
    topic = "users_sessions:#{Base.url_encode64(old)}"
    JuegamuchachonWeb.Endpoint.subscribe(topic)
    advance(1_100)
    {_secret, response} = enroll(first)
    current = get_session(response, :user_token)
    assert current != old
    refute Accounts.get_user_by_session_token(old)
    assert_receive %Phoenix.Socket.Broadcast{event: "disconnect", topic: ^topic}
    advance(@days14 - 1)
    assert {:ok, _, :verified} = Admin.session_status(Admin.session_id(current))
    advance(1)
    assert {:error, :unauthenticated} = Admin.session_status(Admin.session_id(current))
  end

  test "day-seven renewal preserves the fixed MFA deadline and revokes predecessor sockets", %{
    conn: conn
  } do
    %{conn: original, session: old_id} = enrolled(conn, remember: true)
    old_token = get_session(original, :user_token)
    proof = Repo.get!(UserToken, old_id).mfa_verified_at
    {:ok, old_view, _} = live(original, "/admin")
    topic = "users_sessions:#{Base.url_encode64(old_token)}"
    JuegamuchachonWeb.Endpoint.subscribe(topic)
    advance(7 * 86_400)
    renewed = get(original, "/admin")
    assert renewed.status == 200
    new_token = get_session(renewed, :user_token)
    assert new_token != old_token
    refute Accounts.get_user_by_session_token(old_token)
    assert_receive %Phoenix.Socket.Broadcast{event: "disconnect", topic: ^topic}
    assert {:error, :unauthenticated} = Admin.session_status(old_id)
    new_id = Admin.session_id(new_token)
    assert Repo.get!(UserToken, new_id).mfa_verified_at == proof
    assert renewed.resp_cookies[@cookie].max_age == @days14
    assert get(recycle(renewed), "/admin").status == 200
    assert {:error, {:redirect, %{to: "/users/log-in"}}} = render_click(old_view, "refresh")
    advance(7 * 86_400)
    assert {:error, :reauthenticate} = Admin.session_status(new_id)
    assert get(recycle(renewed), "/admin") |> redirected_to() == "/users/log-in"
  end

  test "remembered browser restart retains MFA and logout after renewal revokes all predecessor access",
       %{conn: conn} do
    %{conn: original} = enrolled(conn, remember: true)
    old = get_session(original, :user_token)
    signed_cookie = original.resp_cookies[@cookie].value
    advance(7 * 86_400)
    resumed = conn |> put_req_cookie(@cookie, signed_cookie) |> get("/admin")
    assert resumed.status == 200
    current = get_session(resumed, :user_token)
    refute current == old
    logged_out = delete(recycle(resumed), "/users/log-out")
    assert redirected_to(logged_out) == "/"
    refute Accounts.get_user_by_session_token(old)
    refute Accounts.get_user_by_session_token(current)
  end

  test "an existing grant cannot be refreshed or used for recovery after normal-auth freshness expires",
       %{conn: conn} do
    %{conn: owner, secret: secret, session: id, codes: codes} = enrolled(conn)
    advance(1_201)
    assert {:ok, _, :verified} = Admin.session_status(id)
    assert {:error, :reauthenticate} = Admin.verify_code(id, totp(secret))
    assert {:error, :reauthenticate} = Admin.recover_session(id, hd(codes))

    assert post(owner, "/admin/mfa/recovery", %{"recovery" => %{"code" => hd(codes)}})
           |> redirected_to() == "/users/log-in"

    assert get(owner, "/users/settings") |> redirected_to() == "/users/log-in"
  end

  test "future normal authentication and future proof timestamps fail closed", %{conn: conn} do
    %{session: id, user: user} = enrolled(conn)
    token = Repo.get!(UserToken, id)
    future = DateTime.add(Clock.utc_now(), 1, :second)
    Repo.update_all(from(t in UserToken, where: t.id == ^id), set: [mfa_verified_at: future])
    assert {:ok, _, :challenge} = Admin.session_status(id)

    Repo.update_all(from(t in UserToken, where: t.id == ^id),
      set: [mfa_verified_at: token.mfa_verified_at, authenticated_at: future]
    )

    assert {:error, :reauthenticate} = Admin.session_status(id)
    assert {:error, :reauthenticate} = Admin.verify_code(id, "123456")
    assert Repo.get_by!(Credential, user_id: user.id).version == token.mfa_version
  end

  test "new explicit login, role and password revocation never inherit remembered MFA", %{
    conn: conn
  } do
    %{conn: current, user: user, session: id} = enrolled(conn)
    another = log_in_user(conn, user)
    assert get(another, "/admin") |> redirected_to() == "/admin/mfa/challenge"
    Repo.update_all(from(u in Accounts.User, where: u.id == ^user.id), set: [role: :player])
    assert Admin.session_status(id) == {:error, :forbidden}
    Repo.update_all(from(u in Accounts.User, where: u.id == ^user.id), set: [role: :admin])

    assert {:ok, {_user, _tokens}} =
             Accounts.update_user_password(user, %{password: valid_user_password()})

    assert get(current, "/admin") |> redirected_to() == "/users/log-in"
    assert Admin.session_status(id) == {:error, :unauthenticated}
  end

  test "fresh browser MFA refresh invalidates the previous admin socket authorization immediately",
       %{conn: conn} do
    %{conn: current, secret: secret, session: old_id} = enrolled(conn)
    {:ok, old_view, _} = live(current, "/admin")
    advance(30)
    next = post(recycle(current), "/admin/mfa/challenge", %{"mfa" => %{"code" => totp(secret)}})
    assert redirected_to(next) == "/admin"
    assert Admin.session_id(get_session(next, :user_token)) != old_id
    assert {:error, :unauthenticated} = Admin.session_status(old_id)
    assert {:error, {:redirect, %{to: "/users/log-in"}}} = render_click(old_view, "refresh")
    assert get(recycle(next), "/admin").status == 200
  end

  test "explicit same-browser login replaces its approved predecessor without carrying MFA", %{
    conn: conn
  } do
    %{conn: current, user: user} = enrolled(conn)
    old = get_session(current, :user_token)

    logged_in =
      post(recycle(current), "/users/log-in", %{
        "user" => %{"identifier" => user.email, "password" => valid_user_password()}
      })

    assert redirected_to(logged_in)
    refute Accounts.get_user_by_session_token(old)
    assert get(recycle(logged_in), "/admin") |> redirected_to() == "/admin/mfa/challenge"
  end

  defp owner do
    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    user
  end

  defp enrolled(conn, opts \\ []) do
    user = owner()

    current =
      if opts[:remember],
        do:
          post(conn, "/users/log-in", %{
            "user" => %{
              "identifier" => user.email,
              "password" => valid_user_password()
            }
          }),
        else: log_in_user(conn, user)

    {secret, response} = enroll(recycle_if_sent(current))
    assert response.status == 200
    body = html_response(response, 200)

    codes =
      Regex.scan(~r/<li>([A-Z2-7]{26})<\/li>/, body, capture: :all_but_first) |> List.flatten()

    %{
      conn: response,
      user: user,
      session: Admin.session_id(get_session(response, :user_token)),
      secret: secret,
      codes: codes
    }
  end

  defp enroll(conn) do
    response = post(conn, "/admin/mfa/start")
    assert response.status == 200
    body = html_response(response, 200)
    [_, key] = Regex.run(~r/id="mfa-setup-key"[^>]*>([^<]+)</, body)
    secret = Base.decode32!(String.trim(key), padding: false)
    {secret, post(conn, "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(secret)}})}
  end

  defp recycle_if_sent(%{state: :sent} = conn), do: recycle(conn)
  defp recycle_if_sent(conn), do: conn
  defp totp(secret), do: NimbleTOTP.verification_code(secret, time: Clock.utc_now())
  defp advance(seconds), do: Agent.update(TestClock, &DateTime.add(&1, seconds, :second))
end
