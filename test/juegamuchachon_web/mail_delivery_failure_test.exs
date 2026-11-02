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
    assert html =~ "Recibir enlace de acceso"
    refute html =~ "Enviamos un enlace"
    assert user = Accounts.get_user_by_email(email)
    refute Repo.exists?(from token in Accounts.UserToken, where: token.user_id == ^user.id)
  end

  test "login gives the same truthful retry guidance for failed known and unknown accounts", %{
    conn: conn
  } do
    user = user_fixture()
    fail_delivery()

    for email <- [user.email, "unknown@realmail.com"] do
      {:ok, view, _} = live(conn, ~p"/users/log-in")

      {:ok, _view, html} =
        view
        |> form("#login_form_magic", user: %{email: email})
        |> render_submit()
        |> follow_redirect(conn, ~p"/users/log-in")

      assert html =~ "Si tu correo está registrado, puedes recibir un enlace"
      assert html =~ "Si no llega, vuelve a intentarlo más tarde"
      refute html =~ "recibirás"
      refute html =~ "delivery_failed"
    end

    refute Repo.exists?(
             from token in Accounts.UserToken,
               where: token.user_id == ^user.id and token.context == "login"
           )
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

  test "SMTP login uses the same bounded response window for success, failure and unknown users",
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

      {:ok, view, _} = live(conn, ~p"/users/log-in")
      started = System.monotonic_time(:millisecond)
      response = view |> form("#login_form_magic", user: %{email: email}) |> render_submit()
      elapsed = System.monotonic_time(:millisecond) - started
      assert elapsed >= 90
      assert elapsed < 1_000
      {:ok, _view, html} = follow_redirect(response, conn, ~p"/users/log-in")
      assert html =~ "Si tu correo está registrado, puedes recibir un enlace"
    end
  end
end
