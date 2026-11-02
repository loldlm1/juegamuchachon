defmodule Juegamuchachon.Accounts.UserNotifier do
  import Swoosh.Email

  alias Juegamuchachon.Mailer
  alias Juegamuchachon.Accounts.User

  # Delivers the email using the application mailer.
  defp deliver(recipient, subject, body, options \\ []) do
    email =
      new()
      |> to(recipient)
      |> from({"Juegamuchachon", sender()})
      |> subject(subject)
      |> text_body(body)

    with {:ok, _metadata} <- Mailer.deliver(email, options) do
      {:ok, email}
    end
  end

  defp sender do
    Application.get_env(:juegamuchachon, :mail_from, "no-reply@juegamuchachon.invalid")
  end

  @doc """
  Deliver instructions to update a user email.
  """
  def deliver_update_email_instructions(user, url) do
    deliver(user.email, "Confirma tu nuevo correo", """

    ==============================

    Hola #{user.email},

    Para confirmar tu nuevo correo, abre este enlace:

    #{url}

    Si no solicitaste este cambio, ignora este mensaje.

    ==============================
    """)
  end

  def deliver_registration_instructions(user, access_url, verification_url) do
    deliver(user.email, "Verifica tu correo y accede a tu cuenta", """
    Hola #{user.email},

    Verifica tu correo con este enlace de un solo uso (caduca en 7 días):
    #{verification_url}

    La verificación no inicia sesión ni cambia tu contraseña.
    Mientras completamos el acceso con contraseña, este enlace separado permite acceder a tu cuenta (caduca en 15 minutos):
    #{access_url}

    El enlace de acceso no verifica tu correo. Si no creaste esta cuenta, ignora este mensaje.
    """)
  end

  def deliver_password_reset_instructions(user, url, options \\ []) do
    deliver(
      user.email,
      "Restablece tu contraseña",
      """
      Hola,

      Elige una nueva contraseña con este enlace de un solo uso (caduca en 15 minutos):

      #{url}

      Abrirlo no cambia tu contraseña. Después de guardarla, inicia sesión normalmente.
      Si no solicitaste este cambio, ignora este mensaje. Tu contraseña actual sigue vigente.
      """,
      options
    )
  end

  def deliver_verification_instructions(user, url, options \\ []) do
    deliver(
      user.email,
      "Verifica tu correo",
      """
      Hola #{user.email},

      Confirma tu correo con este enlace de un solo uso (caduca en 7 días):

      #{url}

      Abre el enlace y pulsa Confirmar correo. No inicia sesión ni cambia tu contraseña.
      Si ya tienes contraseña, usa el navegador donde acabas de iniciar sesión.
      Si no solicitaste esta verificación, ignora este mensaje.
      """,
      options
    )
  end

  @doc """
  Deliver instructions to log in with a magic link.
  """
  def deliver_login_instructions(user, url, options \\ []) do
    case user do
      %User{confirmed_at: nil} -> deliver_confirmation_instructions(user, url, options)
      _ -> deliver_magic_link_instructions(user, url, options)
    end
  end

  defp deliver_magic_link_instructions(user, url, options) do
    deliver(
      user.email,
      "Accede o recupera tu cuenta",
      """

      ==============================

      Hola #{user.email},

      Para acceder o recuperar tu cuenta, abre este enlace (caduca en 15 minutos):

      #{url}

      Si no solicitaste este acceso, ignora este mensaje.

      ==============================
      """,
      options
    )
  end

  defp deliver_confirmation_instructions(user, url, options) do
    deliver(
      user.email,
      "Acceso temporal a tu cuenta",
      """

      ==============================

      Hola #{user.email},

      Para acceder temporalmente a tu cuenta, abre este enlace (caduca en 15 minutos):

      #{url}

      Si no creaste esta cuenta, ignora este mensaje.

      ==============================
      """,
      options
    )
  end
end
