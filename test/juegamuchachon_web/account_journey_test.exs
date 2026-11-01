defmodule JuegamuchachonWeb.AccountJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Repo}

  test "registration asks for current terms and an explicit adult declaration in Spanish", %{conn: conn} do
    {:ok, _view, body} = live(conn, "/users/register")
    assert body =~ "Crear cuenta"
    assert body =~ "Acepto los términos"
    assert body =~ "Declaro que tengo 18 años o más"
    assert body =~ "Saldo de prueba"
  end

  test "registration rejects missing declarations and client-selected roles", %{conn: conn} do
    {:ok, view, _} = live(conn, "/users/register")
    body = render_submit(view, "save", %{"user" => %{"email" => "sin-consentimiento@example.test", "role" => "admin"}})
    assert body =~ "Debes aceptar los términos"
    assert body =~ "Debes declarar que tienes 18 años o más"
    assert body =~ "No puedes elegir un rol"
  end

  test "invalid and malformed login requests fail safely", %{conn: conn} do
    bad_link = post(conn, "/users/log-in", %{"user" => %{"token" => "invalid"}})
    assert redirected_to(bad_link) == "/users/log-in"
    assert Phoenix.Flash.get(bad_link.assigns.flash, :error) =~ "inválido"

    malformed = post(build_conn(), "/users/log-in", %{"user" => %{}})
    assert html_response(malformed, 422) =~ "Solicitud inválida"
  end

  test "unconfirmed accounts cannot launch either mode", %{conn: conn} do
    user = unconfirmed_user_fixture()
    conn = log_in_user(conn, user)
    for mode <- ["competicion", "practica"] do
      response = post(conn, "/juegos/personalizado/#{mode}")
      assert html_response(response, 403) =~ "Confirma tu correo"
    end
  end

  test "normal confirmation records declarations and token cannot be reused", %{conn: conn} do
    email = unique_user_email()
    {:ok, view, _} = live(conn, "/users/register")
    result = render_submit(view, "save", %{"user" => %{"email" => email, "accept_terms" => "true", "adult_declaration" => "true", "terms_version" => "2026-11-01"}})
    assert {:error, {:live_redirect, %{to: "/users/log-in"}}} = result
    user = Accounts.get_user_by_email(email)
    assert user.terms_version == "2026-11-01"
    assert user.terms_accepted_at
    assert user.adult_declared_at
    assert is_nil(user.confirmed_at)
    assert_receive {:email, mail}
    assert mail.subject =~ "Confirma"
    [_, token] = Regex.run(~r{/users/log-in/([^\s]+)}, mail.text_body)
    response = post(conn, "/users/log-in", %{"user" => %{"token" => token}})
    assert get_session(response, :user_token)
    assert Repo.get!(Accounts.User, user.id).confirmed_at
    reused = post(build_conn(), "/users/log-in", %{"user" => %{"token" => token}})
    refute get_session(reused, :user_token)
  end
end
