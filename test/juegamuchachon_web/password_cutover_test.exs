defmodule JuegamuchachonWeb.PasswordCutoverTest do
  use JuegamuchachonWeb.ConnCase, async: false

  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Repo}
  alias Accounts.{User, UserToken}

  test "signup hashes a required password and sends exactly one verification-only message", %{
    conn: conn
  } do
    attrs = valid_user_attributes(password: valid_user_password())
    {:ok, view, html} = live(conn, "/users/register")
    assert html =~ ~s(autocomplete="new-password")
    assert has_element?(view, "input[name='user[password]'][type=password]")

    assert {:error, {:live_redirect, %{to: "/users/log-in"}}} =
             view |> form("#registration_form", user: attrs) |> render_submit()

    user = Accounts.get_user_by_email(attrs.email)
    assert User.valid_password?(user, attrs.password)
    assert user.role == :player
    refute user.password
    refute User.email_verified?(user)
    assert_receive {:email, mail}
    assert mail.subject == "Verifica tu correo"
    assert mail.text_body =~ "/users/verify-email/"
    refute mail.text_body =~ "/users/log-in/"
    refute mail.text_body =~ attrs.password
    refute_received {:email, _}

    assert Repo.all(from t in UserToken, where: t.user_id == ^user.id, select: t.context) == [
             "verify_email"
           ]

    refute get_session(get(conn, "/"), :user_token)
  end

  test "signup rejects missing, short and overlong passwords without creating an account", %{
    conn: conn
  } do
    for password <- ["", "short", String.duplicate("a", 73), String.duplicate("é", 37)] do
      {:ok, view, _} = live(conn, "/users/register")
      attrs = valid_user_attributes(password: password)

      result =
        render_submit(view, "save", %{
          "user" => Map.new(attrs, fn {k, v} -> {to_string(k), v} end)
        })

      assert is_binary(result)
      refute Accounts.get_user_by_email(attrs.email)
    end

    refute_received {:email, _}
  end

  test "one password form accepts either identifier and always remembers for fourteen days", %{
    conn: conn
  } do
    user = user_fixture() |> set_password()
    {:ok, view, _} = live(conn, "/users/log-in")
    assert has_element?(view, "#login_form_password input[name='user[identifier]'][type=text]")
    assert has_element?(view, "#login_form_password button", "Iniciar sesión")
    refute has_element?(view, "#login_form_magic")
    refute has_element?(view, "[name='user[remember_me]']")

    for identifier <- [" #{String.upcase(user.username)} ", String.upcase(user.email)] do
      response =
        post(conn, "/users/log-in", %{
          "user" => %{
            "identifier" => identifier,
            "password" => valid_user_password(),
            "remember_me" => "false"
          }
        })

      assert redirected_to(response) == "/"
      assert get_session(response, :user_token)
      assert get_session(response, :user_remember_me)
      cookie = response.resp_cookies[JuegamuchachonWeb.CookieConfig.remember_me_cookie()]
      assert cookie.max_age == 14 * 86_400
      assert cookie.http_only
    end

    refute_received {:email, _}
  end

  test "malformed identifiers are rejected and ordinary wrong credentials remain generic", %{
    conn: conn
  } do
    for identifier <- [
          nil,
          [],
          %{},
          true,
          "",
          String.duplicate("x", 161),
          "name" <> <<0>>,
          <<255>>
        ] do
      response =
        post(conn, "/users/log-in", %{
          "user" => %{"identifier" => identifier, "password" => valid_user_password()}
        })

      assert response.status == 422
      refute get_session(response, :user_token)
    end

    user = user_fixture()

    messages =
      for identifier <- [user.email, user.username, unique_user_email()] do
        response =
          post(conn, "/users/log-in", %{
            "user" => %{"identifier" => identifier, "password" => "wrong-password"}
          })

        assert redirected_to(response) == "/users/log-in"
        refute get_session(response, :user_token)
        Phoenix.Flash.get(response.assigns.flash, :error)
      end

    assert Enum.uniq(messages) == ["Usuario o contraseña inválidos"]
    refute_received {:email, _}
  end

  test "signup rejects a NUL-bearing email with validation instead of crashing", %{conn: conn} do
    {:ok, view, _} = live(conn, "/users/register")
    attrs = valid_user_attributes(email: "malformed" <> <<0>> <> "@example.test")

    result =
      render_submit(view, "save", %{"user" => Map.new(attrs, fn {k, v} -> {to_string(k), v} end)})

    assert is_binary(result)
    refute_received {:email, _}
  end

  test "recovery and verification reject NUL and invalid UTF-8 identifiers", %{conn: conn} do
    for path <- ["/users/verification", "/users/forgot-password"],
        identifier <- ["name" <> <<0>>, <<255>>] do
      response = post(conn, path, %{"user" => %{"identifier" => identifier}})
      assert response.status == 422
      refute get_session(response, :user_token)
    end

    refute_received {:email, _}
  end

  test "a NUL suffix is not accepted as the existing password", %{conn: conn} do
    user = user_fixture()

    response =
      post(conn, "/users/log-in", %{
        "user" => %{
          "identifier" => user.username,
          "password" => valid_user_password() <> <<0>> <> "suffix"
        }
      })

    refute get_session(response, :user_token)
    assert response.status == 422
  end

  test "signup refuses a NUL that would truncate the hashed password", %{conn: conn} do
    {:ok, view, _} = live(conn, "/users/register")
    attrs = valid_user_attributes(password: "short" <> <<0>> <> "ignored-padding")

    result =
      render_submit(view, "save", %{"user" => Map.new(attrs, fn {k, v} -> {to_string(k), v} end)})

    assert is_binary(result)
    refute Accounts.get_user_by_email(attrs.email)
    refute_received {:email, _}
  end

  test "legacy login credentials cannot be consumed by GET or POST", %{conn: conn} do
    user = user_fixture()
    {token, _} = generate_user_magic_link_token(user)
    assert get(conn, "/users/log-in/#{token}").status == 404

    response =
      post(conn, "/users/log-in", %{"user" => %{"token" => token}, "_action" => "confirmed"})

    assert response.status == 422
    refute get_session(response, :user_token)
    refute_received {:email, _}
  end

  test "the retired private access helper cannot issue credentials or modify an account" do
    user = user_fixture()
    before = Repo.all(from t in UserToken, where: t.user_id == ^user.id)

    assert {:error, :access_links_retired} =
             Juegamuchachon.Staging.QA.handoff(user.email, Ecto.UUID.generate())

    assert Accounts.get_user!(user.id) == user
    assert Repo.all(from t in UserToken, where: t.user_id == ^user.id) == before
    refute_received {:email, _}
  end

  test "username and email attempts share the existing account budget", %{conn: conn} do
    user = user_fixture() |> set_password()
    conn = %{conn | remote_ip: {198, 19, 33, 1}}

    for identifier <- List.duplicate([user.username, user.email], 5) |> List.flatten() do
      response =
        post(conn, "/users/log-in", %{
          "user" => %{"identifier" => identifier, "password" => "wrong-password"}
        })

      assert response.status == 302
      assert Phoenix.Flash.get(response.assigns.flash, :error) == "Usuario o contraseña inválidos"
    end

    assert post(conn, "/users/log-in", %{
             "user" => %{
               "identifier" => String.upcase(user.username),
               "password" => valid_user_password()
             }
           }).status == 429
  end
end
