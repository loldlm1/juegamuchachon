defmodule JuegamuchachonWeb.UserSessionController do
  use JuegamuchachonWeb, :controller

  alias Juegamuchachon.Accounts
  alias JuegamuchachonWeb.UserAuth

  def create(conn, %{"user" => %{"password" => password} = params})
      when is_binary(password) and byte_size(password) in 1..72 do
    # Retain ordinary email/password API clients while the public form uses one identifier.
    identifier = Map.get(params, "identifier", params["email"])

    if is_binary(identifier) and byte_size(identifier) in 1..160 and String.valid?(identifier) do
      if user = Accounts.get_user_by_identifier_and_password(identifier, password) do
        conn
        |> put_flash(:info, "Te damos la bienvenida.")
        |> UserAuth.log_in_user(user, %{"remember_me" => "true"})
      else
        conn
        |> put_flash(:error, "Usuario o contraseña inválidos")
        |> put_flash(:identifier, String.slice(identifier, 0, 160))
        |> redirect(to: ~p"/users/log-in")
      end
    else
      invalid(conn)
    end
  end

  def create(conn, _params), do: invalid(conn)

  defp invalid(conn), do: conn |> put_status(:unprocessable_entity) |> html("Solicitud inválida.")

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
