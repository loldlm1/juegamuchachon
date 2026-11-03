defmodule JuegamuchachonWeb.NoticeTest do
  use JuegamuchachonWeb.ConnCase, async: true

  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures

  setup %{conn: conn} do
    conn = log_in_user(conn, user_fixture())
    {:ok, view, _html} = live(conn, ~p"/users/settings")

    view
    |> form("#email_form", %{"user" => %{"email" => unique_user_email()}})
    |> render_submit()

    %{view: view}
  end

  test "dismissal only clears the rendered message, preserving a newer notice", %{view: view} do
    message = "Enviamos un enlace de confirmación al nuevo correo."
    assert has_element?(view, "#flash-info", message)

    render_hook(view, "dismiss_notice", %{"key" => "info", "id" => "an-earlier-notice"})
    assert has_element?(view, "#flash-info", message)

    id = notice_id(view)
    render_hook(view, "dismiss_notice", %{"key" => "info", "id" => id})
    refute has_element?(view, "#flash-info")
  end

  test "an older dismissal cannot remove a fresh notice with identical text", %{view: view} do
    old_id = notice_id(view)

    view
    |> form("#email_form", %{"user" => %{"email" => unique_user_email()}})
    |> render_submit()

    render_hook(view, "dismiss_notice", %{"key" => "info", "id" => old_id})
    assert has_element?(view, "#flash-info", "Enviamos un enlace de confirmación")

    render_hook(view, "dismiss_notice", %{"key" => "info", "id" => notice_id(view)})
    refute has_element?(view, "#flash-info")
  end

  test "malformed dismissal cannot clear a message or break the connected page", %{view: view} do
    for payload <- [
          %{},
          %{"key" => "info"},
          %{"key" => "unknown", "id" => "anything"},
          %{"key" => "info", "id" => %{}}
        ] do
      render_hook(view, "dismiss_notice", payload)
      assert has_element?(view, "#flash-info", "Enviamos un enlace de confirmación")
      refute has_element?(view, "#flash-error")
    end

    view
    |> form("#password_form", %{"user" => %{"password" => "short"}})
    |> render_change()

    assert has_element?(view, "#password_form", "debe tener al menos 12 caracteres")
  end

  defp notice_id(view) do
    view
    |> render()
    |> LazyHTML.from_document()
    |> LazyHTML.query("#flash-info")
    |> LazyHTML.attribute("data-notice-id")
    |> List.first()
  end
end
