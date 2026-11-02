defmodule JuegamuchachonWeb.UserSessionController do
  use JuegamuchachonWeb, :controller

  alias Juegamuchachon.Accounts
  alias JuegamuchachonWeb.UserAuth

  def create(conn, %{"_action" => "confirmed"} = params) do
    create(conn, params, "Acceso confirmado. La verificación del correo se realiza por separado.")
  end

  def create(conn, params) do
    create(conn, params, "Te damos la bienvenida.")
  end

  # magic link login
  defp create(conn, %{"user" => %{"token" => token} = user_params}, info)
       when is_binary(token) and byte_size(token) <= 512 do
    case Accounts.login_user_by_magic_link(token, get_session(conn, :user_token)) do
      {:ok, {user, tokens_to_disconnect}} ->
        UserAuth.disconnect_sessions(tokens_to_disconnect)

        conn
        |> put_flash(:info, info)
        |> UserAuth.log_in_user(user, user_params)

      _ ->
        conn
        |> put_flash(:error, "El enlace es inválido o ha caducado.")
        |> redirect(to: ~p"/users/log-in")
    end
  end

  # email + password login
  defp create(conn, %{"user" => %{"email" => email, "password" => password} = user_params}, info)
       when is_binary(email) and byte_size(email) in 1..160 and is_binary(password) and
              byte_size(password) in 1..72 do
    if user = Accounts.get_user_by_email_and_password(email, password) do
      conn
      |> put_flash(:info, info)
      |> UserAuth.log_in_user(user, user_params)
    else
      # In order to prevent user enumeration attacks, don't disclose whether the email is registered.
      conn
      |> put_flash(:error, "Correo o contraseña inválidos")
      |> put_flash(:email, String.slice(email, 0, 160))
      |> redirect(to: ~p"/users/log-in")
    end
  end

  defp create(conn, _params, _info),
    do: conn |> put_status(:unprocessable_entity) |> html("Solicitud inválida.")

  def update_password(conn, %{"user" => user_params}) when is_map(user_params) do
    user = conn.assigns.current_scope.user

    if Accounts.sudo_mode?(user) do
      case Accounts.update_user_password(user, user_params) do
        {:ok, {updated, expired_tokens}} ->
          UserAuth.disconnect_sessions(expired_tokens)

          conn
          |> put_flash(:info, "Contraseña actualizada.")
          |> put_session(:user_return_to, ~p"/users/settings")
          |> UserAuth.log_in_user(updated, user_params)

        {:error, _changeset} ->
          conn
          |> put_flash(:error, "Revisa la contraseña e intenta de nuevo.")
          |> redirect(to: ~p"/users/settings")
      end
    else
      conn |> put_status(:forbidden) |> html("Confirma tu acceso antes de cambiar la contraseña.")
    end
  end

  def update_password(conn, _params),
    do: conn |> put_status(:unprocessable_entity) |> html("Solicitud inválida.")

  def delete(conn, _params) do
    conn
    |> put_flash(:info, "Sesión cerrada.")
    |> UserAuth.log_out_user()
  end
end
