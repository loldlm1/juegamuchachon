defmodule Juegamuchachon.Accounts.UserNotifier do
  import Swoosh.Email

  alias Juegamuchachon.Mailer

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
end
