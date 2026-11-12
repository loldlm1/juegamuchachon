defmodule JuegamuchachonWeb.PasswordResetHTML do
  use JuegamuchachonWeb, :html

  def new(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <PlayerPresentation.account title="Olvidé mi contraseña">
        <p>
          Usa tu usuario o correo. Las instrucciones solo pueden enviarse al correo verificado de la cuenta.
        </p>
        <.form
          for={%{}}
          as={:user}
          action={~p"/users/forgot-password"}
          method="post"
          id="password_reset_request"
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
          <.button>Enviar instrucciones</.button>
        </.form>
        <p>
          Si tu cuenta antigua todavía no tiene contraseña, primero verifica tu correo y luego solicita aquí las instrucciones para crearla.
        </p>
        <.link href={~p"/users/verification"} class="text-link">Verificar o reenviar verificación</.link>
        <.link href={~p"/users/log-in"} class="text-link">Volver a iniciar sesión</.link>
      </PlayerPresentation.account>
    </Layouts.player>
    """
  end

  def edit(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <PlayerPresentation.account title="Restablecer contraseña">
        <%= if @token do %>
          <p>
            Guarda una nueva contraseña de al menos 12 caracteres. Tus sesiones anteriores se cerrarán; después deberás iniciar sesión.
          </p>
          <.form
            for={@form}
            action={~p"/users/reset-password"}
            method="post"
            id="password_reset_form"
            class="account-form"
          >
            <input type="hidden" name="token" value={@token} />
            <PlayerPresentation.input
              field={@form[:password]}
              value={nil}
              type="password"
              label="Nueva contraseña"
              autocomplete="new-password"
              minlength="12"
              maxlength="72"
              required
            />
            <PlayerPresentation.input
              field={@form[:password_confirmation]}
              value={nil}
              type="password"
              label="Confirmar nueva contraseña"
              autocomplete="new-password"
              minlength="12"
              maxlength="72"
              required
            />
            <.button>Guardar contraseña</.button>
          </.form>
        <% else %>
          <p>
            El enlace es inválido, caducó, ya fue usado o no corresponde a tu sesión. Los enlaces duran 15 minutos.
          </p>
          <.link href={~p"/users/forgot-password"} class="text-link">Solicitar otro enlace</.link>
        <% end %>
      </PlayerPresentation.account>
    </Layouts.player>
    """
  end
end
