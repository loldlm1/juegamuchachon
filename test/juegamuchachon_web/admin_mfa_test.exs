defmodule JuegamuchachonWeb.AdminMFATest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Phoenix.LiveViewTest
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Admin, Clock, Repo}
  alias Juegamuchachon.Admin.Credential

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

  test "an ordinary confirmed player cannot enter the administration boundary", %{conn: conn} do
    response = conn |> log_in_user(user_fixture()) |> get("/admin")
    assert html_response(response, 403) =~ "administración"
  end

  test "promotion is explicit, requires confirmation and permits one owner only" do
    first = unconfirmed_user_fixture()
    assert first.role == :player
    assert Admin.promote_owner(first.email) == {:error, :unconfirmed}
    assert Admin.promote_owner("missing-owner@example.test") == {:error, :not_found}
    assert Admin.promote_owner(nil) == {:error, :invalid_email}
    owner = user_fixture()
    assert {:ok, %{role: :admin}} = Admin.promote_owner(owner.email)
    assert {:ok, %{role: :admin}} = Admin.promote_owner(owner.email)
    other = user_fixture()
    assert Admin.promote_owner(other.email) == {:error, :owner_already_assigned}
    assert Repo.get!(Accounts.User, other.id).role == :player
    refute Repo.exists?(Credential)
  end

  test "anonymous players and ordinary players cannot use any admin operation", %{conn: conn} do
    assert get(conn, "/admin") |> redirected_to() == "/users/log-in"
    player = log_in_user(conn, user_fixture())

    for path <- ["/admin", "/admin/mfa/enroll", "/admin/mfa/challenge"] do
      assert get(player, path) |> html_response(403) =~ "No tienes acceso"
    end

    for path <- ["/admin/mfa/start", "/admin/mfa/enroll", "/admin/mfa/challenge"] do
      assert post(player, path, %{"mfa" => %{"code" => "123456"}}) |> html_response(403) =~
               "No tienes acceso"
    end

    assert {:error, {:redirect, %{to: "/"}}} =
             live_isolated(player, JuegamuchachonWeb.AdminLive.Index)

    refute Repo.exists?(Credential)
  end

  test "owner enrolls and sees private one-time recovery material before the catalog landing", %{
    conn: conn
  } do
    {conn, user} = owner_session(conn)
    assert get(conn, "/admin") |> redirected_to() == "/admin/mfa/enroll"
    refute get(conn, "/admin/mfa/enroll") |> html_response(200) =~ "mfa-setup-key"
    {secret, response, codes} = enroll(conn)
    conn = response
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    assert length(codes) == 8
    assert length(Enum.uniq(codes)) == 8
    assert Enum.all?(codes, &(byte_size(Base.decode32!(&1, padding: false)) == 16))
    credential = Repo.get_by!(Credential, user_id: user.id)
    assert byte_size(credential.secret_ciphertext) == 49
    assert :binary.match(credential.secret_ciphertext, secret) == :nomatch
    assert credential.recovery_code_hashes == Enum.map(codes, &:crypto.hash(:sha256, &1))
    refute inspect(credential) =~ Base.encode32(secret, padding: false)
    assert {:ok, _, :verified} = Admin.session_status(session_id(conn))
    body = get(conn, "/admin") |> html_response(200)
    assert body =~ "Administración"
    assert body =~ "Juego personalizado"
    assert body =~ "Chapitas de prueba"
    refute body =~ "mfa-recovery-codes"
    assert {:ok, _view, _} = live(conn, "/admin")
    assert get(conn, "/admin/mfa/enroll") |> redirected_to() == "/admin/mfa/challenge"

    duplicate = post(conn, "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(secret)}})
    refute html_response(duplicate, 422) =~ "mfa-recovery-codes"

    assert Repo.get_by!(Credential, user_id: user.id).recovery_code_hashes ==
             credential.recovery_code_hashes
  end

  test "a new normal login requires a fresh unused authenticator period", %{conn: conn} do
    {first, user} = owner_session(conn)
    {secret, _, _} = enroll(first)
    second = log_in_user(conn, user)
    assert get(second, "/admin") |> redirected_to() == "/admin/mfa/challenge"

    assert post(second, "/admin/mfa/challenge", %{"mfa" => %{"code" => totp(secret)}})
           |> html_response(422) =~ "ya utilizado"

    advance(30)

    verified = post(second, "/admin/mfa/challenge", %{"mfa" => %{"code" => totp(secret)}})
    assert redirected_to(verified) == "/admin"

    assert get(recycle(verified), "/admin") |> html_response(200) =~ "Estado del catálogo"
  end

  test "pending enrollment is session-bound and expires without granting admin access", %{
    conn: conn
  } do
    {first, user} = owner_session(conn)
    secret = prepare(first)
    second = log_in_user(conn, user)
    refute get(second, "/admin/mfa/enroll") |> html_response(200) =~ "mfa-setup-key"
    assert post(second, "/admin/mfa/start") |> html_response(422) =~ "configuración"

    assert post(second, "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(secret)}})
           |> html_response(422) =~ "configuración"

    advance(301)

    assert post(first, "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(secret)}})
           |> html_response(422) =~ "caducada"

    assert {:ok, _, :enroll} = Admin.session_status(session_id(first))
    assert post(first, "/admin/mfa/start") |> html_response(200) =~ "mfa-setup-key"
  end

  test "malformed, expired and repeated codes are rejected and attempts are bounded", %{
    conn: conn
  } do
    {conn, _} = owner_session(conn)
    secret = prepare(conn)

    expired =
      NimbleTOTP.verification_code(secret, time: DateTime.add(Clock.utc_now(), -90, :second))

    for code <- ["bad", String.duplicate("1", 3_000), ["123456"], expired, "000000"] do
      assert post(conn, "/admin/mfa/enroll", %{"mfa" => %{"code" => code}}).status == 422
    end

    for _ <- 1..4 do
      assert post(conn, "/admin/mfa/enroll", %{"mfa" => %{"code" => "invalid"}}).status == 422
    end

    assert post(conn, "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(secret)}})
           |> html_response(429) =~ "Demasiados intentos"

    assert {:ok, _, :enroll} = Admin.session_status(session_id(conn))
  end

  test "normal password reauthentication cannot replace or bypass an active authenticator", %{
    conn: conn
  } do
    {first, user} = owner_session(conn)
    {_secret, _, _} = enroll(first)
    credential = Repo.get_by!(Credential, user_id: user.id)

    recovered =
      post(conn, "/users/log-in", %{
        "user" => %{"identifier" => user.email, "password" => valid_user_password()}
      })

    assert get(recycle(recovered), "/admin") |> redirected_to() == "/admin/mfa/challenge"
    assert post(recycle(recovered), "/admin/mfa/start").status == 422

    assert Repo.get_by!(Credential, user_id: user.id).secret_ciphertext ==
             credential.secret_ciphertext

    assert {:ok, _, :challenge} = Admin.session_status(session_id(recovered))
  end

  test "already connected admin events recheck role and current credential version", %{conn: conn} do
    {conn, user} = owner_session(conn)
    {_secret, response, _} = enroll(conn)
    conn = response
    {:ok, view, _} = live(conn, "/admin")
    Repo.update_all(from(c in Credential, where: c.user_id == ^user.id), inc: [version: 1])
    assert {:error, {:redirect, %{to: "/admin/mfa/challenge"}}} = render_click(view, "refresh")
    assert get(conn, "/admin") |> redirected_to() == "/admin/mfa/challenge"
  end

  test "notice dismissal still rechecks the connected administrator credential", %{conn: conn} do
    {conn, user} = owner_session(conn)
    {_secret, response, _} = enroll(conn)
    {:ok, view, _} = live(response, "/admin")
    Repo.update_all(from(c in Credential, where: c.user_id == ^user.id), inc: [version: 1])

    assert {:error, {:redirect, %{to: "/admin/mfa/challenge"}}} =
             render_hook(view, "dismiss_notice", %{"key" => "info", "id" => "old-notice"})
  end

  test "removed role, revoked normal login and stale authentication fail closed", %{conn: conn} do
    {conn, user} = owner_session(conn)
    {_secret, response, _} = enroll(conn)
    conn = response
    {:ok, view, _} = live(conn, "/admin")
    Repo.update_all(from(u in Accounts.User, where: u.id == ^user.id), set: [role: :player])
    assert {:error, {:redirect, %{to: "/"}}} = render_click(view, "refresh")
    assert get(conn, "/admin").status == 403
    Repo.update_all(from(u in Accounts.User, where: u.id == ^user.id), set: [role: :admin])
    advance(14 * 86_400 + 1)
    assert get(conn, "/admin") |> redirected_to() == "/users/log-in"
    Accounts.delete_user_session_token(get_session(conn, :user_token))
    assert {:error, :unauthenticated} = Admin.session_status(session_id(conn))
  end

  defp owner_session(conn) do
    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    {log_in_user(conn, user), user}
  end

  defp session_id(conn), do: Admin.session_id(get_session(conn, :user_token))
  defp totp(secret), do: NimbleTOTP.verification_code(secret, time: Clock.utc_now())
  defp advance(seconds), do: Agent.update(TestClock, &DateTime.add(&1, seconds, :second))

  defp prepare(conn) do
    body = post(conn, "/admin/mfa/start") |> html_response(200)
    [_, key] = Regex.run(~r/id="mfa-setup-key"[^>]*>([^<]+)</, body)
    Base.decode32!(String.trim(key), padding: false)
  end

  defp enroll(conn) do
    secret = prepare(conn)
    response = post(conn, "/admin/mfa/enroll", %{"mfa" => %{"code" => totp(secret)}})
    body = html_response(response, 200)

    codes =
      Regex.scan(~r/<li>([A-Z2-7]{26})<\/li>/, body, capture: :all_but_first) |> List.flatten()

    {secret, response, codes}
  end
end
