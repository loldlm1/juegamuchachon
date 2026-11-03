defmodule JuegamuchachonWeb.PasswordResetController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.Accounts
  alias JuegamuchachonWeb.UserAuth

  plug :private_page

  def new(conn, _), do: render(conn, :new)

  def request(conn, %{"user" => %{"identifier" => identifier}}) do
    JuegamuchachonWeb.AccountMailRequest.run(fn options ->
      if user = Accounts.get_user_by_identifier(identifier) do
        Accounts.deliver_password_reset_instructions(
          user,
          &url(~p"/users/reset-password/#{&1}"),
          options
        )
      end
    end)

    conn
    |> put_flash(
      :info,
      "Si la cuenta tiene un correo verificado, puedes recibir instrucciones. El enlace dura 15 minutos. Si no llega, intenta más tarde. Espera al menos un minuto antes de solicitar otro enlace; también hay límites por hora y por día. Tu enlace anterior sigue vigente hasta caducar."
    )
    |> redirect(to: ~p"/users/forgot-password")
  end

  def show(conn, %{"token" => token}) do
    render_form(conn, if(Accounts.get_user_by_password_reset_token(token), do: token))
  end

  def update(conn, %{"token" => token, "user" => attrs}) when is_map(attrs) do
    user_id = conn.assigns.current_scope && conn.assigns.current_scope.user.id

    case Accounts.reset_user_password(token, attrs, user_id) do
      {:ok, {_user, expired}} ->
        UserAuth.disconnect_sessions(expired)

        conn
        |> UserAuth.clear_user_session()
        |> put_flash(:info, "Contraseña guardada. Inicia sesión con tu nueva contraseña.")
        |> redirect(to: ~p"/users/log-in")

      {:error, %Ecto.Changeset{} = changeset} ->
        conn |> put_status(:unprocessable_entity) |> render_form(token, changeset)

      _ ->
        invalid(conn)
    end
  end

  def update(conn, _), do: invalid(conn)

  defp invalid(conn), do: conn |> put_status(:unprocessable_entity) |> render_form(nil)

  defp render_form(conn, token, changeset \\ nil) do
    changeset =
      changeset || Accounts.change_user_password(%Accounts.User{}, %{}, hash_password: false)

    render(conn, :edit, token: token, form: Phoenix.Component.to_form(changeset, as: "user"))
  end

  defp private_page(conn, _), do: JuegamuchachonWeb.AdminAuth.no_store(conn)
end
