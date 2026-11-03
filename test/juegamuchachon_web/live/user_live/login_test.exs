defmodule JuegamuchachonWeb.UserLive.LoginTest do
  use JuegamuchachonWeb.ConnCase, async: true

  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures

  describe "login page" do
    test "renders login page", %{conn: conn} do
      {:ok, _lv, html} = live(conn, ~p"/users/log-in")

      assert html =~ "Iniciar sesión"
      assert html =~ "Crear cuenta"
      refute html =~ "Recibir enlace de acceso"
    end
  end

  describe "user login - password" do
    test "redirects if user logs in with valid credentials", %{conn: conn} do
      user = user_fixture() |> set_password()

      {:ok, lv, _html} = live(conn, ~p"/users/log-in")

      form =
        form(lv, "#login_form_password",
          user: %{identifier: user.email, password: valid_user_password()}
        )

      conn = submit_form(form, conn)

      assert redirected_to(conn) == ~p"/"
    end

    test "redirects to login page with a flash error if credentials are invalid", %{
      conn: conn
    } do
      {:ok, lv, _html} = live(conn, ~p"/users/log-in")

      form =
        form(lv, "#login_form_password",
          user: %{identifier: "test@email.com", password: "123456"}
        )

      render_submit(form)

      conn = follow_trigger_action(form, conn)
      assert Phoenix.Flash.get(conn.assigns.flash, :error) == "Usuario o contraseña inválidos"
      assert redirected_to(conn) == ~p"/users/log-in"
    end
  end

  describe "login navigation" do
    test "redirects to registration page when the Crear cuenta button is clicked", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/log-in")

      {:ok, _login_live, login_html} =
        lv
        |> element("main a", "Crear cuenta")
        |> render_click()
        |> follow_redirect(conn, ~p"/users/register")

      assert login_html =~ "Crear cuenta"
    end
  end

  describe "re-authentication (sudo mode)" do
    setup %{conn: conn} do
      user = user_fixture()
      %{user: user, conn: log_in_user(conn, user)}
    end

    test "shows login page with email filled in", %{conn: conn, user: user} do
      {:ok, _lv, html} = live(conn, ~p"/users/log-in")

      assert html =~ "Confirma tu acceso"
      refute html =~ "Crear cuenta"
      refute html =~ "Recibir enlace de acceso"

      assert html =~
               ~s(name="user[identifier]" id="login_form_password_identifier" value="#{user.email}")
    end
  end
end
