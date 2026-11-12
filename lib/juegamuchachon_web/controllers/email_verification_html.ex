defmodule JuegamuchachonWeb.EmailVerificationHTML do
  use JuegamuchachonWeb, :html

  def status(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <PlayerPresentation.account title="Verificación del correo">
        <%= cond do %>
          <% @verified? -> %>
            <p>
              Tu correo está verificado. La verificación permanece mientras conserves este correo.
            </p>
          <% @current_scope -> %>
            <p>
              Puedes explorar y practicar mientras verificas tu correo. La competición y las operaciones de saldo requieren verificación.
            </p>
            <.form
              for={%{}}
              action={~p"/users/verification"}
              method="post"
              id="verification_resend"
              class="account-form"
            >
              <.button>Reenviar verificación</.button>
            </.form>
          <% true -> %>
            <p>
              La verificación no inicia sesión ni establece una contraseña. Solicita un enlace si tu cuenta todavía necesita verificar el correo.
            </p>
            <.form
              for={%{}}
              action={~p"/users/verification"}
              method="post"
              id="verification_public_request"
              class="account-form"
            >
              <PlayerPresentation.input
                name="user[identifier]"
                value=""
                type="text"
                label="Usuario o correo"
                autocomplete="username"
                maxlength="160"
                required
              />
              <.button>Reenviar verificación</.button>
            </.form>
            <.link href={~p"/users/forgot-password"} class="text-link">Crear o recuperar contraseña</.link>
            <.link href={~p"/users/log-in"} class="text-link">Iniciar sesión</.link>
        <% end %>
        <.link href={~p"/"} class="text-link">Volver al catálogo</.link>
      </PlayerPresentation.account>
    </Layouts.player>
    """
  end

  def confirm(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <PlayerPresentation.account title="Verifica tu correo">
        <%= if @token do %>
          <p>
            Confirma el correo de la cuenta que solicitó este enlace. Este paso no inicia sesión ni cambia contraseñas.
          </p>
          <p :if={@password?}>Usa el navegador donde acabas de iniciar sesión con tu contraseña.</p>
          <.form
            for={%{}}
            action={~p"/users/verify-email"}
            method="post"
            id="email_verification_form"
            class="account-form"
          >
            <input type="hidden" name="token" value={@token} />
            <.button>Confirmar correo</.button>
          </.form>
        <% else %>
          <p>El enlace es inválido, caducó o ya fue usado. Los enlaces duran 7 días.</p>
          <.link href={~p"/users/verification"} class="text-link">Reenviar verificación</.link>
        <% end %>
      </PlayerPresentation.account>
    </Layouts.player>
    """
  end
end
