defmodule JuegamuchachonWeb.AccountJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Repo}

  test "otherwise valid registration rejects stale terms and role injection", %{conn: conn} do
    for {extra, message} <- [
          {%{"terms_version" => "2025-01-01"}, "Acepta la versión actual"},
          {%{"role" => "admin"}, "No puedes elegir un rol"}
        ] do
      email = unique_user_email()

      attrs =
        Map.merge(
          %{
            "email" => email,
            "username" => unique_username(),
            "password" => valid_user_password(),
            "accept_terms" => "true",
            "terms_version" => Accounts.User.terms_version()
          },
          extra
        )

      {:ok, view, _} = live(conn, "/users/register")
      assert render_submit(view, "save", %{"user" => attrs}) =~ message
      refute Accounts.get_user_by_email(email)
    end
  end

  test "password recovery invalidates an older browser session", %{conn: conn} do
    user = user_fixture() |> set_password()

    old_session =
      post(conn, "/users/log-in", %{
        "user" => %{"email" => user.email, "password" => valid_user_password()}
      })

    assert get_session(old_session, :user_token)

    requested =
      post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => user.email}})

    assert redirected_to(requested) == "/users/forgot-password"
    assert_receive {:email, mail}
    [_, token] = Regex.run(~r{/users/reset-password/([^\s]+)}, mail.text_body)

    updated =
      post(build_conn(), "/users/reset-password", %{
        "token" => token,
        "user" => %{"password" => "a replacement password"}
      })

    assert redirected_to(updated) == "/users/log-in"
    refute get_session(updated, :user_token)
    rejected = get(recycle(old_session), "/users/settings")
    assert redirected_to(rejected) == "/users/log-in"
  end

  defmodule ControlledClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Application.fetch_env!(:juegamuchachon, :account_test_now)
  end

  for event <- ["update_email", "update_password"] do
    @event event
    test "stale connected #{@event} asks for reauthentication", %{conn: conn} do
      now = DateTime.utc_now(:second)
      Application.put_env(:juegamuchachon, :clock, ControlledClock)
      Application.put_env(:juegamuchachon, :account_test_now, now)

      on_exit(fn ->
        Application.delete_env(:juegamuchachon, :clock)
        Application.delete_env(:juegamuchachon, :account_test_now)
      end)

      authed = log_in_user(conn, user_fixture())
      {:ok, view, _} = live(authed, "/users/settings")
      Application.put_env(:juegamuchachon, :account_test_now, DateTime.add(now, 21, :minute))

      result =
        render_submit(view, @event, %{
          "user" => %{"email" => unique_user_email(), "password" => "a new safe password"}
        })

      assert {:error, {:live_redirect, %{to: "/users/log-in"}}} = result
    end
  end

  test "connected LiveView mounts do not disclose session credentials", %{conn: conn} do
    import ExUnit.CaptureLog
    authed = log_in_user(conn, user_fixture())
    session_token = get_session(authed, :user_token)
    previous = Logger.level()
    Logger.configure(level: :debug)
    on_exit(fn -> Logger.configure(level: previous) end)

    log =
      capture_log(fn ->
        assert {:ok, _view, _html} = live(authed, "/users/settings")
      end)

    assert log =~ "GET /users/settings"
    refute log =~ inspect(session_token)
  end

  test "database query logs do not disclose live session credentials", %{conn: conn} do
    import ExUnit.CaptureLog
    authed = log_in_user(conn, user_fixture())
    session_token = get_session(authed, :user_token)
    previous = Logger.level()
    Logger.configure(level: :debug)
    on_exit(fn -> Logger.configure(level: previous) end)
    log = capture_log(fn -> get(authed, "/users/settings") end)
    assert log =~ "GET /users/settings"
    refute log =~ inspect(session_token)
  end

  test "password submissions are limited through connected LiveView events", %{conn: conn} do
    email = unique_user_email()

    results =
      for _ <- 1..11 do
        {:ok, view, _} = live(conn, "/users/log-in")

        render_submit(view, "submit_password", %{
          "user" => %{"identifier" => email, "password" => "invalid-password"}
        })
      end

    assert is_binary(List.last(results))
    assert List.last(results) =~ "Demasiados intentos"
  end

  test "direct password change validates data and recent authentication", %{conn: conn} do
    user = user_fixture()
    authed = log_in_user(conn, user)
    response = post(authed, "/users/update-password", %{"user" => %{"password" => "short"}})
    assert redirected_to(response) == "/users/settings"
    assert Phoenix.Flash.get(response.assigns.flash, :error) =~ "Revisa"

    token = get_session(authed, :user_token)

    override_token_authenticated_at(
      token,
      DateTime.add(DateTime.utc_now(:second), -3600, :second)
    )

    stale =
      post(authed, "/users/update-password", %{"user" => %{"password" => valid_user_password()}})

    assert html_response(stale, 403) =~ "Confirma tu acceso"
  end

  test "current terms are readable without an account", %{conn: conn} do
    body = get(conn, "/terminos") |> html_response(200)
    assert body =~ Accounts.User.terms_version()
    assert body =~ "sin valor monetario"
    refute body =~ "declaras que tienes 18"
  end

  test "password login is rate limited", %{conn: conn} do
    email = unique_user_email()

    responses =
      for _ <- 1..11 do
        post(%{conn | remote_ip: {10, 10, 10, 21}}, "/users/log-in", %{
          "user" => %{"email" => email, "password" => "wrong"}
        })
      end

    assert html_response(List.last(responses), 429) =~ "Demasiados intentos"
  end

  test "token-bearing requests do not disclose tokens in logs", %{conn: conn} do
    import ExUnit.CaptureLog
    marker = "test-token-that-must-not-appear-in-logs"
    previous = Logger.level()
    Logger.configure(level: :debug)
    on_exit(fn -> Logger.configure(level: previous) end)

    log =
      capture_log(fn ->
        get(conn, "/")
        assert get(conn, "/users/log-in/" <> marker).status == 404
        get(conn, "/users/verify-email/" <> marker)
        post(conn, "/users/verify-email", %{"token" => marker})
      end)

    assert log =~ "GET /"
    refute log =~ marker
  end

  test "registration asks only for unchecked terms in Spanish", %{
    conn: conn
  } do
    {:ok, _view, body} = live(conn, "/users/register")
    assert body =~ "Crear cuenta"
    assert body =~ "Acepto los términos"
    dom = LazyHTML.from_document(body)
    assert dom |> LazyHTML.query("#registration_form input[type=checkbox]") |> Enum.count() == 1

    assert dom
           |> LazyHTML.query("input[name='user[accept_terms]']")
           |> LazyHTML.attribute("checked") == []

    refute body =~ "Declaro que tengo 18 años o más"
    refute body =~ "no verifican tu edad ni tu identidad"
    assert body =~ "chapitas de prueba gratuitas y simuladas"
  end

  test "registration rejects missing declarations and client-selected roles", %{conn: conn} do
    {:ok, view, _} = live(conn, "/users/register")

    body =
      render_submit(view, "save", %{
        "user" => %{"email" => "sin-consentimiento@example.test", "role" => "admin"}
      })

    assert body =~ "Debes aceptar los términos"
    refute body =~ "Debes declarar que tienes 18 años o más"
    assert body =~ "No puedes elegir un rol"
  end

  test "invalid and malformed login requests fail safely", %{conn: conn} do
    for token <- ["invalid", "***"] do
      bad_link = post(conn, "/users/log-in", %{"user" => %{"token" => token}})
      assert html_response(bad_link, 422) =~ "Solicitud inválida"
      refute get_session(bad_link, :user_token)
    end

    malformed = post(build_conn(), "/users/log-in", %{"user" => %{}})
    assert html_response(malformed, 422) =~ "Solicitud inválida"
  end

  test "unconfirmed accounts cannot launch either mode", %{conn: conn} do
    user = unconfirmed_user_fixture()
    conn = log_in_user(conn, user)

    for mode <- ["competicion", "practica"] do
      response = post(conn, "/juegos/personalizado/#{mode}")
      assert html_response(response, 403) =~ "Verifica tu correo"
    end
  end

  test "password signup preserves declarations without creating mailbox proof", %{
    conn: conn
  } do
    email = unique_user_email()
    {:ok, view, _} = live(conn, "/users/register")

    result =
      render_submit(view, "save", %{
        "user" => %{
          "email" => email,
          "username" => unique_username(),
          "password" => valid_user_password(),
          "accept_terms" => "true",
          "terms_version" => Accounts.User.terms_version()
        }
      })

    assert {:error, {:live_redirect, %{to: "/users/log-in"}}} = result
    user = Accounts.get_user_by_email(email)
    assert user.terms_version == Accounts.User.terms_version()
    assert user.terms_accepted_at
    refute user.adult_declared_at
    assert is_nil(user.confirmed_at)
    assert_receive {:email, mail}
    assert mail.subject =~ "Verifica"
    refute mail.text_body =~ "/users/log-in/"

    response =
      post(conn, "/users/log-in", %{
        "user" => %{"identifier" => user.username, "password" => valid_user_password()}
      })

    assert get_session(response, :user_token)
    refute Repo.get!(Accounts.User, user.id).confirmed_at
    refute Accounts.User.email_verified?(Repo.get!(Accounts.User, user.id))
  end
end
