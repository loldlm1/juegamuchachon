defmodule JuegamuchachonWeb.OwnerOnboardingTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Phoenix.LiveViewTest
  alias Juegamuchachon.{Accounts, Admin, Repo}
  alias Juegamuchachon.Accounts.User
  @email "onboarding-owner@example.test"
  @password "synthetic onboarding password"

  defmodule FailingAdapter do
    use Swoosh.Adapter
    def deliver(_email, _config), do: {:error, :delivery_failed}
  end

  setup do
    previous = Application.fetch_env(:juegamuchachon, :owner_email)
    Application.put_env(:juegamuchachon, :owner_email, @email)

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :owner_email, value)
        :error -> Application.delete_env(:juegamuchachon, :owner_email)
      end
    end)

    :ok
  end

  test "configured login collects declarations before confirmation and MFA", %{conn: conn} do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)

    response =
      post(conn, "/users/log-in", %{"user" => %{"email" => @email, "password" => @password}})

    assert redirected_to(response) == "/users/onboarding"
    page = get(recycle(response), "/users/onboarding")
    html = html_response(page, 200)
    assert html =~ "Completa tu cuenta"
    dom = LazyHTML.from_document(html)

    assert dom |> LazyHTML.query("#owner_onboarding_form input[type=checkbox]") |> Enum.count() ==
             1

    refute html =~ "Declaro que tengo 18 años o más"

    assert dom
           |> LazyHTML.query("input[type=checkbox][name='user[accept_terms]']")
           |> LazyHTML.attribute("checked") == []

    assert get(recycle(response), "/saldo").status in [302, 403]
    assert get(recycle(response), "/admin").status in [302, 403]

    invalid =
      post(recycle(response), "/users/onboarding", %{"user" => %{"accept_terms" => "true"}})

    assert invalid.status == 422
    refute Accounts.get_user_by_email(@email).terms_accepted_at

    valid =
      post(recycle(response), "/users/onboarding", %{
        "user" => %{
          "accept_terms" => "true",
          "terms_version" => User.terms_version()
        }
      })

    assert redirected_to(valid) == "/users/onboarding"
    declared = Accounts.get_user_by_email(@email)
    assert declared.terms_accepted_at
    refute declared.adult_declared_at
    refute declared.confirmed_at

    repeated =
      post(recycle(valid), "/users/onboarding", %{
        "user" => %{
          "accept_terms" => "false",
          "terms_version" => "2099-01-01",
          "adult_declared_at" => "2000-01-01T00:00:00Z"
        }
      })

    assert redirected_to(repeated) == "/users/onboarding"
    assert Accounts.get_user_by_email(@email) == declared
    assert redirected_to(get(recycle(valid), "/users/settings")) == "/users/onboarding"
    {:error, {:redirect, %{to: "/users/onboarding"}}} = live(recycle(valid), "/users/settings")
    assert_receive {:email, confirmation}
    [_, link] = Regex.run(~r{/users/log-in/([^\s]+)}, confirmation.text_body)
    anonymous = post(build_conn(), "/users/log-in", %{"user" => %{"token" => link}})
    assert redirected_to(anonymous) == "/users/log-in"
    refute Repo.get!(User, declared.id).confirmed_at
    confirmed = post(recycle(valid), "/users/log-in", %{"user" => %{"token" => link}})
    assert Repo.get!(User, declared.id).confirmed_at
    assert redirected_to(get(recycle(confirmed), "/admin")) == "/admin/mfa/enroll"
  end

  test "password-owner confirmation explains the same-browser requirement", %{conn: conn} do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    user = Accounts.get_user_by_email(@email)
    link = extract_user_token(&Accounts.deliver_login_instructions(user, &1))
    {:ok, _view, html} = live(conn, "/users/log-in/#{link}")
    assert html =~ "Abre este enlace en el navegador donde ingresaste tu contraseña."
    refute html =~ "Puedes configurar una contraseña en tu cuenta después"
  end

  test "owner mail failure preserves credentials and offers truthful bounded guidance", %{
    conn: conn
  } do
    mailer = Application.fetch_env!(:juegamuchachon, Juegamuchachon.Mailer)
    Application.put_env(:juegamuchachon, Juegamuchachon.Mailer, adapter: FailingAdapter)
    on_exit(fn -> Application.put_env(:juegamuchachon, Juegamuchachon.Mailer, mailer) end)
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)
    original = Accounts.get_user_by_email(@email)

    signed_in =
      post(conn, "/users/log-in", %{"user" => %{"email" => @email, "password" => @password}})

    response =
      post(recycle(signed_in), "/users/onboarding", %{
        "user" => %{
          "accept_terms" => "true",
          "adult_declaration" => "true",
          "terms_version" => User.terms_version()
        }
      })

    assert redirected_to(response) == "/users/onboarding"
    guidance = Phoenix.Flash.get(response.assigns.flash, :error)
    assert guidance =~ "No pudimos confirmar el envío"
    assert guidance =~ "Espera al menos un minuto"
    user = Accounts.get_user_by_email(@email)
    assert user.id == original.id
    assert user.hashed_password == original.hashed_password
    refute user.confirmed_at
  end

  test "anonymous requests cannot fabricate owner declarations", %{conn: conn} do
    assert {:ok, :created} = Admin.bootstrap_owner(@email, @password)

    response =
      post(conn, "/users/onboarding", %{
        "user" => %{
          "accept_terms" => "true",
          "terms_version" => User.terms_version()
        }
      })

    assert redirected_to(response) == "/users/log-in"
    refute Accounts.get_user_by_email(@email).terms_accepted_at
  end
end
