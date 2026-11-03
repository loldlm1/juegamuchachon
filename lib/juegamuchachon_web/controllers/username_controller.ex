defmodule JuegamuchachonWeb.UsernameController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.Accounts
  alias Accounts.User

  plug :private_page

  def new(conn, _params) do
    user = conn.assigns.current_scope.user

    if User.username_complete?(user),
      do: redirect(conn, to: ~p"/"),
      else: render_form(conn, Ecto.Changeset.change(user))
  end

  def update(conn, params) do
    attrs = if is_map(params["user"]), do: params["user"], else: %{}

    case Accounts.choose_username(get_session(conn, :user_token), attrs) do
      {:ok, _user} ->
        conn |> put_flash(:info, "Nombre de usuario guardado.") |> redirect(to: ~p"/")

      {:error, %Ecto.Changeset{} = changeset} ->
        conn |> put_status(:unprocessable_entity) |> render_form(changeset)

      {:error, _} ->
        conn
        |> put_flash(:error, "Inicia sesión para completar tu cuenta.")
        |> redirect(to: ~p"/users/log-in")
    end
  end

  defp render_form(conn, changeset),
    do: render(conn, :edit, form: Phoenix.Component.to_form(changeset, as: "user"))

  defp private_page(conn, _), do: put_resp_header(conn, "cache-control", "private, no-store")
end
