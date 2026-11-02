defmodule JuegamuchachonWeb.MailDeliveryFailureTest do
  use JuegamuchachonWeb.ConnCase, async: false

  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Mailer, Repo}

  defmodule FailingAdapter do
    use Swoosh.Adapter
    def deliver(_email, _config), do: {:error, :delivery_failed}
  end

  defmodule ControlledSMTP do
    def deliver(_email, config), do: config[:test_result]
  end

  setup do
    previous = Application.fetch_env!(:juegamuchachon, Mailer)
    on_exit(fn -> Application.put_env(:juegamuchachon, Mailer, previous) end)
    :ok
  end

  defp fail_delivery do
    Application.put_env(:juegamuchachon, Mailer, adapter: FailingAdapter)
  end

  test "registration keeps its account and offers bounded resend after delivery failure", %{
    conn: conn
  } do
    fail_delivery()
    {:ok, view, _} = live(conn, ~p"/users/register")
    email = unique_user_email()

    {:ok, _view, html} =
      view
      |> form("#registration_form", user: valid_user_attributes(email: email))
      |> render_submit()
      |> follow_redirect(conn, ~p"/users/log-in")

    assert html =~ "Creamos tu cuenta"
    assert html =~ "no pudimos confirmar el envío"
    assert html =~ "Puedes iniciar sesión con tu contraseña"
    refute html =~ "Enviamos un enlace"
    assert user = Accounts.get_user_by_email(email)
    refute Repo.exists?(from token in Accounts.UserToken, where: token.user_id == ^user.id)
  end

  test "verification gives identical retry guidance for failed known and unknown accounts", %{
    conn: conn
  } do
    user = unconfirmed_user_fixture()
    fail_delivery()

    messages =
      for identifier <- [user.email, "unknown@realmail.com"] do
        response = post(conn, "/users/verification", %{"user" => %{"identifier" => identifier}})
        assert redirected_to(response) == "/users/verification"
        Phoenix.Flash.get(response.assigns.flash, :info)
      end

    assert Enum.uniq(messages) |> length() == 1
    assert hd(messages) =~ "Si la cuenta necesita verificación"
    refute Repo.exists?(from token in Accounts.UserToken, where: token.user_id == ^user.id)
  end

  test "authenticated email changes report failure and retain the current email", %{conn: conn} do
    user = user_fixture()
    conn = log_in_user(conn, user)
    fail_delivery()
    {:ok, view, _} = live(conn, ~p"/users/settings")

    html =
      view
      |> form("#email_form", user: %{email: "new@realmail.com"})
      |> render_submit()

    assert html =~ "No pudimos confirmar el envío del correo. Vuelve a intentarlo más tarde."
    refute html =~ "Enviamos un enlace de confirmación"
    assert Accounts.get_user_by_email(user.email)

    refute Repo.exists?(
             from token in Accounts.UserToken,
               where: token.user_id == ^user.id and like(token.context, "change:%")
           )
  end

  test "failed email resend clears an earlier success message", %{conn: conn} do
    user = user_fixture()
    conn = log_in_user(conn, user)
    {:ok, view, _} = live(conn, ~p"/users/settings")
    html = view |> form("#email_form", user: %{email: "first@realmail.com"}) |> render_submit()
    assert html =~ "Enviamos un enlace de confirmación"

    fail_delivery()
    html = view |> form("#email_form", user: %{email: "second@realmail.com"}) |> render_submit()
    assert html =~ "No pudimos confirmar el envío del correo"
    refute html =~ "Enviamos un enlace de confirmación"
  end

  test "SMTP verification uses the same bounded response window for success, failure and unknown users",
       %{conn: conn} do
    user = unconfirmed_user_fixture(email: "timing-owner@realmail.com")
    failed_user = unconfirmed_user_fixture(email: "timing-failure@realmail.com")

    for {email, result} <- [
          {user.email, {:ok, "accepted"}},
          {failed_user.email, {:error, :synthetic_failure}},
          {user.email, {:ok, "rate-limited"}},
          {"unknown@realmail.com", {:ok, "unused"}}
        ] do
      Application.put_env(:juegamuchachon, Mailer,
        adapter: Juegamuchachon.Mail.SMTP,
        environment: :staging,
        recipient_allowlist: [user.email, failed_user.email],
        smtp_adapter: ControlledSMTP,
        test_result: result,
        delivery_timeout: 100
      )

      started = System.monotonic_time(:millisecond)
      response = post(conn, "/users/verification", %{"user" => %{"identifier" => email}})
      elapsed = System.monotonic_time(:millisecond) - started
      assert elapsed >= 90
      assert elapsed < 1_000
      assert redirected_to(response) == "/users/verification"

      assert Phoenix.Flash.get(response.assigns.flash, :info) =~
               "Si la cuenta necesita verificación"
    end
  end
end
