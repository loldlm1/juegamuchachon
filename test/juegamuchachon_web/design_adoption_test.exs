defmodule JuegamuchachonWeb.DesignAdoptionTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Repo, Catalog}

  test "practice and match pages select the source player stylesheet without changing admin" do
    for path <- [
          "/practica/rebulu",
          "/practica/que-bolas",
          "/partidas/saved-id",
          "/partidas/saved-id/resultado"
        ] do
      assert JuegamuchachonWeb.Layouts.player_design_path?(path)
    end

    refute JuegamuchachonWeb.Layouts.player_design_path?("/admin")
    refute JuegamuchachonWeb.Layouts.player_design_path?("/admin/partidas/saved-id")
  end

  test "public discovery uses source shell, real catalog rows and real gated actions", %{
    conn: conn
  } do
    Catalog.seed_defaults!()
    body = conn |> get("/") |> html_response(200)
    assert body =~ ~s(class="site-header")
    assert body =~ ~s(class="catalog-grid")
    assert body =~ ~s(href="/juegos/rebulu")
    assert body =~ "Juego personalizado"
    refute body =~ "Datos ficticios"
    refute body =~ "Herramientas de revisión"
    refute body =~ "preview-response"

    for slug <- ["rebulu", "que-bolas", "serpientes-preview", "personalizado"] do
      info = build_conn() |> get("/juegos/#{slug}") |> html_response(200)
      assert info =~ "Cómo se juega"
      assert info =~ "Sin entrada, premios ni cambios"
      assert info =~ ~s(name="_csrf_token") or info =~ "disabled"
    end

    assert build_conn() |> get("/juegos/unknown") |> response(404)

    assert post(build_conn(), "/juegos/serpientes-preview/practica") |> html_response(403) =~
             "no disponible"
  end

  test "source account presentation submits actual validation and saved consent", %{conn: conn} do
    {:ok, view, html} = live(conn, "/users/register")
    assert html =~ ~s(class="account-layout")
    attrs = valid_user_attributes(accept_terms: false)
    html = view |> form("#registration_form", user: attrs) |> render_submit()
    assert html =~ "aceptar los términos"
    refute Accounts.get_user_by_email(attrs.email)
    assert has_element?(view, "#user_accept_terms[aria-invalid=true]")

    assert {:error, {:live_redirect, %{to: "/users/log-in"}}} =
             view
             |> form("#registration_form", user: %{attrs | accept_terms: true})
             |> render_submit()

    saved = Accounts.get_user_by_email(attrs.email)
    assert saved.terms_version == Accounts.User.terms_version()
    refute Accounts.User.email_verified?(saved)
  end

  test "real unverified account keeps practice but cannot access competition or another account",
       %{conn: conn} do
    user = unconfirmed_user_fixture() |> set_password()
    authed = log_in_user(conn, user)
    body = authed |> get("/") |> html_response(200)
    assert body =~ ~s(class="site-header")
    assert body =~ "Puedes explorar y practicar"

    assert authed |> post("/juegos/rebulu/practica") |> redirected_to() ==
             "/practica/rebulu"

    keys = [rebulu_enabled: true, game_runtime_enabled: true, environment: :test]

    previous =
      Map.new(keys, fn {key, _} -> {key, Application.fetch_env(:juegamuchachon, key)} end)

    Enum.each(keys, fn {key, value} -> Application.put_env(:juegamuchachon, key, value) end)

    on_exit(fn ->
      Enum.each(previous, fn {key, value} ->
        case value do
          {:ok, old} -> Application.put_env(:juegamuchachon, key, old)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end)
    end)

    assert authed |> post("/juegos/rebulu/competicion") |> html_response(403) =~
             "Verifica tu correo"

    assert {:error, {:redirect, %{to: "/users/onboarding"}}} = live(authed, "/users/settings")
    user = user_fixture()
    authed = log_in_user(build_conn(), user)
    {:ok, view, html} = live(authed, "/users/settings")
    assert html =~ ~s(class="account-layout")
    assert html =~ user.email
    view |> form("#email_form", user: %{email: "wrong address"}) |> render_submit()
    assert has_element?(view, "#user_email[aria-invalid=true]")
    assert Repo.get!(Accounts.User, user.id).email == user.email
  end

  test "administrator pages keep their own shell and player settings stay private", %{conn: conn} do
    assert redirected_to(get(conn, "/users/settings")) == "/users/log-in"
    admin = user_fixture() |> Ecto.Changeset.change(role: :admin) |> Repo.update!()
    body = conn |> log_in_user(admin) |> get("/admin/mfa/enroll") |> html_response(200)
    refute body =~ ~s(class="site-header")
    refute body =~ "/assets/css/player.css"
    assert body =~ ~s(data-theme="light")
    assert body =~ "Administración" or body =~ "autenticación" or body =~ "Authenticator"
  end

  test "native account actions require CSRF before processing credentials", %{conn: conn} do
    assert_raise Plug.CSRFProtection.InvalidCSRFTokenError, fn ->
      conn
      |> put_private(:plug_skip_csrf_protection, false)
      |> post("/users/log-in", %{
        "user" => %{"identifier" => "absent@example.test", "password" => "invalid"}
      })
    end
  end
end
