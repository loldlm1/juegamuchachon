defmodule JuegamuchachonWeb.UserLive.RegistrationTest do
  use JuegamuchachonWeb.ConnCase, async: true

  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures

  describe "Registration page" do
    test "renders registration page", %{conn: conn} do
      {:ok, _lv, html} = live(conn, ~p"/users/register")

      assert html =~ "Crear cuenta"
      assert html =~ "Iniciar sesión"
    end

    test "redirects if already logged in", %{conn: conn} do
      result =
        conn
        |> log_in_user(user_fixture())
        |> live(~p"/users/register")
        |> follow_redirect(conn, ~p"/")

      assert {:ok, _conn} = result
    end

    test "renders errors for invalid data", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/register")

      result =
        lv
        |> element("#registration_form")
        |> render_change(user: %{"email" => "with spaces"})

      assert result =~ "Crear cuenta"
      assert result =~ "debe incluir @ y no tener espacios"
    end

    test "associates inline errors with the used field and retains its help after correction", %{
      conn: conn
    } do
      {:ok, lv, _html} = live(conn, ~p"/users/register")

      refute has_element?(lv, "#user_username[aria-invalid=true]")

      lv
      |> element("#registration_form")
      |> render_change(
        user: %{
          "username" => "áéí",
          "email" => "",
          "_unused_email" => "",
          "password" => "",
          "_unused_password" => "",
          "accept_terms" => "false",
          "_unused_accept_terms" => ""
        }
      )

      assert has_element?(lv, "#user_username[aria-invalid=true]")

      assert has_element?(
               lv,
               "#user_username[aria-describedby='username-help user_username-errors']"
             )

      assert has_element?(lv, "#user_username-errors", "entre 3 y 20 letras")
      refute has_element?(lv, "#user_email[aria-invalid=true]")
      refute has_element?(lv, "#user_email-errors")

      lv
      |> form("#registration_form", user: %{"username" => "nombre_valido"})
      |> render_change()

      refute has_element?(lv, "#user_username[aria-invalid=true]")
      refute has_element?(lv, "#user_username-errors")
      assert has_element?(lv, "#user_username[aria-describedby='username-help']")
    end

    test "a missing terms consent is explained beside its checkbox", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/register")

      lv
      |> form("#registration_form", user: valid_user_attributes(accept_terms: false))
      |> render_submit()

      assert has_element?(lv, "#user_accept_terms[aria-invalid=true]")

      assert has_element?(
               lv,
               "#user_accept_terms[aria-describedby='user_accept_terms-errors']"
             )

      assert has_element?(lv, "#user_accept_terms-errors", "aceptar los términos")
    end
  end

  describe "register user" do
    test "creates account but does not log in", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/register")

      email = unique_user_email()
      form = form(lv, "#registration_form", user: valid_user_attributes(email: email))

      {:ok, _lv, html} =
        render_submit(form)
        |> follow_redirect(conn, ~p"/users/log-in")

      assert html =~
               ~r/Enviamos a .* un enlace para verificar tu correo/
    end

    test "renders errors for duplicated email", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/register")

      user = unconfirmed_user_fixture(%{email: "test@email.com"})

      result =
        lv
        |> form("#registration_form",
          user: %{"email" => user.email}
        )
        |> render_submit()

      assert result =~ "ya está registrado"
    end
  end

  describe "registration navigation" do
    test "redirects to login page when the Iniciar sesión button is clicked", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/register")

      {:ok, _login_live, login_html} =
        lv
        |> element("main a", "Iniciar sesión")
        |> render_click()
        |> follow_redirect(conn, ~p"/users/log-in")

      assert login_html =~ "Iniciar sesión"
    end
  end
end
