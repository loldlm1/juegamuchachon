defmodule JuegamuchachonWeb.UserLive.SettingsTest do
  use JuegamuchachonWeb.ConnCase, async: true

  alias Juegamuchachon.Accounts
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures

  describe "Mi cuenta page" do
    test "renders settings page", %{conn: conn} do
      {:ok, _lv, html} =
        conn
        |> log_in_user(user_fixture())
        |> live(~p"/users/settings")

      assert html =~ "Cambiar correo"
      assert html =~ "Guardar contraseña"
    end

    test "redirects if user is not logged in", %{conn: conn} do
      assert {:error, redirect} = live(conn, ~p"/users/settings")

      assert {:redirect, %{to: path, flash: flash}} = redirect
      assert path == ~p"/users/log-in"
      assert %{"error" => "Debes iniciar sesión para acceder a esta página."} = flash
    end

    test "redirects if user is not in sudo mode", %{conn: conn} do
      {:ok, conn} =
        conn
        |> log_in_user(user_fixture(),
          token_authenticated_at: DateTime.add(DateTime.utc_now(:second), -11, :minute)
        )
        |> live(~p"/users/settings")
        |> follow_redirect(conn, ~p"/users/log-in")

      assert conn.resp_body =~ "Debes confirmar tu acceso para entrar a esta página."
    end
  end

  describe "update email form" do
    setup %{conn: conn} do
      user = user_fixture()
      %{conn: log_in_user(conn, user), user: user}
    end

    test "updates the user email", %{conn: conn, user: user} do
      new_email = unique_user_email()

      {:ok, lv, _html} = live(conn, ~p"/users/settings")

      result =
        lv
        |> form("#email_form", %{
          "user" => %{"email" => new_email}
        })
        |> render_submit()

      assert result =~ "Enviamos un enlace de confirmación"
      assert Accounts.get_user_by_email(user.email)
    end

    test "renders errors with invalid data (phx-change)", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/settings")

      result =
        lv
        |> element("#email_form")
        |> render_change(%{
          "action" => "update_email",
          "user" => %{"email" => "with spaces"}
        })

      assert result =~ "Cambiar correo"
      assert result =~ "debe incluir @ y no tener espacios"
    end

    test "renders errors with invalid data (phx-submit)", %{conn: conn, user: user} do
      {:ok, lv, _html} = live(conn, ~p"/users/settings")

      result =
        lv
        |> form("#email_form", %{
          "user" => %{"email" => user.email}
        })
        |> render_submit()

      assert result =~ "Cambiar correo"
      assert result =~ "no cambió"
    end
  end

  describe "update password form" do
    setup %{conn: conn} do
      user = user_fixture()
      %{conn: log_in_user(conn, user), user: user}
    end

    test "updates the user password", %{conn: conn, user: user} do
      new_password = valid_user_password()

      {:ok, lv, _html} = live(conn, ~p"/users/settings")

      form =
        form(lv, "#password_form", %{
          "user" => %{
            "email" => user.email,
            "password" => new_password,
            "password_confirmation" => new_password
          }
        })

      render_submit(form)

      new_password_conn = follow_trigger_action(form, conn)

      assert redirected_to(new_password_conn) == ~p"/users/settings"

      assert get_session(new_password_conn, :user_token) != get_session(conn, :user_token)

      assert Phoenix.Flash.get(new_password_conn.assigns.flash, :info) =~
               "Contraseña actualizada"

      assert Accounts.get_user_by_email_and_password(user.email, new_password)
    end

    test "renders errors with invalid data (phx-change)", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/settings")

      result =
        lv
        |> element("#password_form")
        |> render_change(%{
          "user" => %{
            "password" => "too short",
            "password_confirmation" => "does not match"
          }
        })

      assert result =~ "Guardar contraseña"
      assert result =~ "debe tener al menos 12 caracteres"
      assert result =~ "no coincide con la contraseña"
    end

    test "renders errors with invalid data (phx-submit)", %{conn: conn} do
      {:ok, lv, _html} = live(conn, ~p"/users/settings")

      result =
        lv
        |> form("#password_form", %{
          "user" => %{
            "password" => "too short",
            "password_confirmation" => "does not match"
          }
        })
        |> render_submit()

      assert result =~ "Guardar contraseña"
      assert result =~ "debe tener al menos 12 caracteres"
      assert result =~ "no coincide con la contraseña"
    end
  end

  describe "confirm email" do
    setup %{conn: conn} do
      user = user_fixture()
      email = unique_user_email()

      token =
        extract_user_token(fn url ->
          Accounts.deliver_user_update_email_instructions(%{user | email: email}, user.email, url)
        end)

      %{conn: log_in_user(conn, user), token: token, email: email, user: user}
    end

    test "updates the user email once", %{conn: conn, user: user, token: token, email: email} do
      {:ok, view, _} = live(conn, ~p"/users/settings/confirm-email/#{token}")

      {:error, redirect} =
        view |> form("#email_change_confirmation", user: %{token: token}) |> render_submit()

      assert {:live_redirect, %{to: path}} = redirect
      assert path == ~p"/users/settings"
      {:ok, _, html} = follow_redirect({:error, redirect}, conn)
      assert html =~ "Correo actualizado."
      refute Accounts.get_user_by_email(user.email)
      assert Accounts.get_user_by_email(email)

      # use confirm token again
      {:ok, view, _} = live(conn, ~p"/users/settings/confirm-email/#{token}")

      {:error, redirect} =
        view |> form("#email_change_confirmation", user: %{token: token}) |> render_submit()

      assert {:live_redirect, %{to: path}} = redirect
      assert path == ~p"/users/settings"
      {:ok, _, html} = follow_redirect({:error, redirect}, conn)
      assert html =~ "El enlace de cambio de correo es inválido o ha caducado."
    end

    test "does not update email with invalid token", %{conn: conn, user: user} do
      {:ok, view, _} = live(conn, ~p"/users/settings/confirm-email/oops")

      {:error, redirect} =
        view |> form("#email_change_confirmation", user: %{token: "oops"}) |> render_submit()

      assert {:live_redirect, %{to: path}} = redirect
      assert path == ~p"/users/settings"
      {:ok, _, html} = follow_redirect({:error, redirect}, conn)
      assert html =~ "El enlace de cambio de correo es inválido o ha caducado."
      assert Accounts.get_user_by_email(user.email)
    end

    test "redirects if user is not logged in", %{token: token} do
      conn = build_conn()
      {:error, redirect} = live(conn, ~p"/users/settings/confirm-email/#{token}")
      assert {:redirect, %{to: path, flash: flash}} = redirect
      assert path == ~p"/users/log-in"
      assert %{"error" => message} = flash
      assert message == "Debes iniciar sesión para acceder a esta página."
    end
  end
end
