defmodule JuegamuchachonWeb.UserLive.Login do
  use JuegamuchachonWeb, :live_view

  alias Juegamuchachon.Accounts

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <div class="mx-auto max-w-sm space-y-4">
        <div class="text-center">
          <.header>
            <p>Iniciar sesión</p>
            <:subtitle>
              <%= if @current_scope do %>
                Confirma tu acceso para realizar acciones sensibles.
              <% else %>
                ¿No tienes cuenta? <.link
                  navigate={~p"/users/register"}
                  class="font-semibold text-brand hover:underline"
                  phx-no-format
                >Crear cuenta</.link> para comenzar.
              <% end %>
            </:subtitle>
          </.header>
        </div>

        <.form
          :let={f}
          for={@form}
          id="login_form_magic"
          action={~p"/users/log-in"}
          phx-submit="submit_magic"
        >
          <.input
            readonly={!!@current_scope}
            field={f[:email]}
            type="email"
            label="Correo electrónico"
            autocomplete="username"
            spellcheck="false"
            required
            phx-mounted={JS.focus()}
          />
          <.button class="btn btn-primary w-full">
            Recibir enlace de acceso <span aria-hidden="true">→</span>
          </.button>
        </.form>

        <div class="divider">o</div>

        <.form
          :let={f}
          for={@form}
          id="login_form_password"
          action={~p"/users/log-in"}
          phx-submit="submit_password"
          phx-trigger-action={@trigger_submit}
        >
          <.input
            readonly={!!@current_scope}
            field={f[:email]}
            type="email"
            label="Correo electrónico"
            autocomplete="username"
            spellcheck="false"
            required
          />
          <.input
            field={@form[:password]}
            type="password"
            label="Contraseña"
            autocomplete="current-password"
            spellcheck="false"
          />
          <.button class="btn btn-primary w-full" name={@form[:remember_me].name} value="true">
            Iniciar sesión y recordar este dispositivo <span aria-hidden="true">→</span>
          </.button>
          <.button class="btn btn-primary btn-soft w-full mt-2">
            Iniciar sesión solo esta vez
          </.button>
        </.form>
        <.link href={~p"/users/forgot-password"}>Olvidé mi contraseña</.link>
      </div>
    </Layouts.app>
    """
  end

  @impl true
  def mount(_params, _session, socket) do
    email =
      Phoenix.Flash.get(socket.assigns.flash, :email) ||
        get_in(socket.assigns, [:current_scope, Access.key(:user), Access.key(:email)])

    form = to_form(%{"email" => email}, as: "user")

    {:ok, assign(socket, form: form, trigger_submit: false)}
  end

  @impl true
  def handle_event("submit_password", _params, socket) do
    {:noreply, assign(socket, :trigger_submit, true)}
  end

  def handle_event("submit_magic", %{"user" => %{"email" => email}}, socket) do
    config = Application.get_env(:juegamuchachon, Juegamuchachon.Mailer, [])

    deadline =
      if config[:adapter] == Juegamuchachon.Mail.SMTP do
        window = min(config[:delivery_timeout] || 10_000, 10_000)
        System.monotonic_time(:millisecond) + window
      end

    if user = Accounts.get_user_by_email(email) do
      remaining = if deadline, do: max(deadline - System.monotonic_time(:millisecond), 0)

      unless remaining == 0 do
        options = if deadline, do: [delivery_deadline: deadline], else: []

        Accounts.deliver_login_instructions(
          user,
          &url(~p"/users/log-in/#{&1}"),
          options
        )
      end
    end

    if deadline do
      # Real SMTP must not expose account existence through provider latency.
      # Lookup, delivery and padding share one bounded public response window.
      Process.sleep(max(deadline - System.monotonic_time(:millisecond), 0))
    end

    info =
      "Si tu correo está registrado, puedes recibir un enlace para acceder o recuperar tu cuenta. " <>
        "Si no llega, vuelve a intentarlo más tarde. " <>
        "Espera al menos un minuto antes de solicitar otro enlace; también hay límites por hora y por día."

    {:noreply,
     socket
     |> put_flash(:info, info)
     |> push_navigate(to: ~p"/users/log-in")}
  end
end
