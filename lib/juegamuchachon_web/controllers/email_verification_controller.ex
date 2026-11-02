defmodule JuegamuchachonWeb.EmailVerificationController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.Accounts
  alias Accounts.User

  plug :private_page

  def status(conn, _) do
    render(conn, :status,
      verified?:
        conn.assigns.current_scope && User.email_verified?(conn.assigns.current_scope.user)
    )
  end

  def resend(%{assigns: %{current_scope: nil}} = conn, %{"user" => %{"identifier" => identifier}}) do
    JuegamuchachonWeb.AccountMailRequest.run(fn options ->
      if user = Accounts.get_user_by_identifier(identifier) do
        Accounts.deliver_verification_instructions(
          user,
          &url(~p"/users/verify-email/#{&1}"),
          options
        )
      end
    end)

    conn
    |> put_flash(
      :info,
      "Si la cuenta necesita verificación, puedes recibir un enlace de 7 días. Si no llega, intenta más tarde. Espera al menos un minuto antes de reenviar; también hay límites por hora y por día. Tu enlace anterior sigue vigente hasta caducar."
    )
    |> redirect(to: ~p"/users/verification")
  end

  def resend(conn, _) do
    result =
      Accounts.deliver_verification_instructions(
        conn.assigns.current_scope.user,
        &url(~p"/users/verify-email/#{&1}")
      )

    conn =
      case result do
        {:ok, _} ->
          put_flash(conn, :info, "Enviamos la verificación. El enlace dura 7 días.")

        {:error, :already_verified} ->
          put_flash(conn, :info, "Tu correo ya está verificado.")

        {:error, _} ->
          put_flash(
            conn,
            :error,
            "No pudimos confirmar el envío. Espera al menos un minuto antes de reenviar. Tu enlace anterior sigue siendo válido hasta que caduque."
          )
      end

    redirect(conn, to: ~p"/users/verification")
  end

  def show(conn, %{"token" => token}) do
    user = Accounts.get_user_by_verification_token(token)

    render(conn, :confirm,
      token: if(user, do: token),
      password?: user && not is_nil(user.hashed_password)
    )
  end

  def confirm(conn, %{"token" => token}) do
    case Accounts.verify_user_email(token, get_session(conn, :user_token)) do
      {:ok, _} ->
        conn
        |> put_flash(
          :info,
          "Correo verificado. Puedes continuar con tu sesión o iniciar sesión con tu contraseña."
        )
        |> redirect(to: ~p"/users/verification")

      {:error, :reauthenticate} ->
        conn
        |> put_status(:unprocessable_entity)
        |> put_flash(
          :error,
          "Inicia sesión en la cuenta de este correo y vuelve a confirmar el enlace. No se ha consumido."
        )
        |> render(:confirm, token: token, password?: true)

      {:error, :unproven_delivery} ->
        conn
        |> put_status(:unprocessable_entity)
        |> put_flash(
          :error,
          "Este envío de prueba no acredita la propiedad del correo. Solicita una verificación cuando el envío real esté disponible."
        )
        |> render(:confirm, token: nil, password?: false)

      _ ->
        invalid(conn)
    end
  end

  def confirm(conn, _), do: invalid(conn)

  defp invalid(conn),
    do:
      conn |> put_status(:unprocessable_entity) |> render(:confirm, token: nil, password?: false)

  defp private_page(conn, _), do: JuegamuchachonWeb.AdminAuth.no_store(conn)
end
