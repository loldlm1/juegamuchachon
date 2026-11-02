defmodule JuegamuchachonWeb.BoundedAccountMailTest do
  use JuegamuchachonWeb.ConnCase, async: false

  import Phoenix.LiveViewTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Repo}

  defmodule ControlledClock do
    def utc_now, do: Application.fetch_env!(:juegamuchachon, :account_mail_test_time)
  end

  setup do
    previous = Application.fetch_env(:juegamuchachon, :clock)
    Application.put_env(:juegamuchachon, :clock, ControlledClock)
    set_time(~U[2026-11-02 10:00:00Z])

    on_exit(fn ->
      case previous do
        {:ok, clock} -> Application.put_env(:juegamuchachon, :clock, clock)
        :error -> Application.delete_env(:juegamuchachon, :clock)
      end

      Application.delete_env(:juegamuchachon, :account_mail_test_time)
    end)

    :ok
  end

  test "duplicate deliberate public requests send once and give generic bounded guidance", %{
    conn: conn
  } do
    user = unconfirmed_user_fixture()
    first = request_link(conn, user.email)
    second = request_link(conn, String.upcase(user.email))
    unknown = request_link(conn, unique_user_email())

    assert token_count(user) == 1
    assert_receive {:email, _}
    refute_received {:email, _}
    assert first == second
    assert first == unknown
    assert first =~ "Espera al menos un minuto"
    refute first =~ "Enviamos"
  end

  test "recipient minute boundary is shared with email changes", %{conn: conn} do
    user = unconfirmed_user_fixture()
    request_link(conn, user.email)
    set_time(~U[2026-11-02 10:00:59Z])

    assert {:error, :rate_limited} =
             Accounts.deliver_user_update_email_instructions(user, "old@example.com", & &1)

    assert token_count(user) == 1
    set_time(~U[2026-11-02 10:01:00Z])

    assert {:ok, _} =
             Accounts.deliver_user_update_email_instructions(user, "old@example.com", & &1)

    assert token_count(user) == 2
  end

  test "five attempts use a rolling hour with the exact oldest boundary released", %{conn: conn} do
    user = unconfirmed_user_fixture()

    for minute <- 0..4 do
      set_time(DateTime.add(~U[2026-11-02 10:00:00Z], minute, :minute))
      request_link(conn, user.email)
    end

    assert token_count(user) == 5
    set_time(~U[2026-11-02 10:59:59Z])
    request_link(conn, user.email)
    assert token_count(user) == 5
    set_time(~U[2026-11-02 11:00:00Z])
    request_link(conn, user.email)
    assert token_count(user) == 6
    set_time(~U[2026-11-02 11:00:59Z])
    request_link(conn, user.email)
    assert token_count(user) == 6
  end

  test "registration navigation and validation do not send; duplicate signup sends once", %{
    conn: conn
  } do
    email = unique_user_email()
    {:ok, view, _} = live(conn, ~p"/users/register")
    attrs = valid_user_attributes(email: email)
    view |> form("#registration_form", user: attrs) |> render_change()
    refute Accounts.get_user_by_email(email)
    refute_received {:email, _}

    view |> form("#registration_form", user: attrs) |> render_submit()
    user = Accounts.get_user_by_email(email)
    assert token_count(user) == 1
    {:ok, other, _} = live(conn, ~p"/users/register")
    other |> form("#registration_form", user: attrs) |> render_submit()
    assert token_count(user) == 1
    assert_receive {:email, _}
    refute_received {:email, _}
  end

  test "ordinary password login and page navigation do not send account mail", %{conn: conn} do
    user = user_fixture() |> set_password()
    {:ok, _view, _} = live(conn, ~p"/users/log-in")

    response =
      post(conn, ~p"/users/log-in", %{
        "user" => %{"email" => user.email, "password" => valid_user_password()}
      })

    assert redirected_to(response) == "/"
    assert get(recycle(response), "/").status == 200
    refute_received {:email, _}

    refute Repo.exists?(
             from t in Accounts.UserToken, where: t.user_id == ^user.id and t.context == "login"
           )
  end

  defp request_link(conn, email) do
    {:ok, view, _} = live(conn, ~p"/users/log-in")

    {:ok, next, _} =
      view
      |> form("#login_form_magic", user: %{email: email})
      |> render_submit()
      |> follow_redirect(conn, ~p"/users/log-in")

    next |> element("#flash-info") |> render() |> strip_html()
  end

  defp strip_html(html), do: html |> String.replace(~r/<[^>]+>/, "") |> String.trim()

  defp token_count(user),
    do: Repo.aggregate(from(t in Accounts.UserToken, where: t.user_id == ^user.id), :count)

  defp set_time(now), do: Application.put_env(:juegamuchachon, :account_mail_test_time, now)
end
