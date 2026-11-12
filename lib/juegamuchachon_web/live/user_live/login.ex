defmodule JuegamuchachonWeb.UserLive.Login do
  use JuegamuchachonWeb, :live_view

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <PlayerPresentation.account
        title="Iniciar sesión"
        intro={
          if @current_scope,
            do: "Confirma tu acceso para realizar acciones sensibles.",
            else: "Entra con tu usuario o correo y contraseña."
        }
      >
        <.form
          :let={f}
          for={@form}
          id="login_form_password"
          action={~p"/users/log-in"}
          phx-submit="submit_password"
          phx-trigger-action={@trigger_submit}
          class="account-form"
        >
          <PlayerPresentation.input
            readonly={!!@current_scope}
            field={f[:identifier]}
            type="text"
            label="Usuario o correo"
            autocomplete="username"
            spellcheck="false"
            required
          />
          <PlayerPresentation.input
            field={@form[:password]}
            type="password"
            label="Contraseña"
            autocomplete="current-password"
            spellcheck="false"
            required
          />
          <.button class="btn btn-primary w-full">
            Iniciar sesión
          </.button>
        </.form>
        <.link :if={!@current_scope} navigate={~p"/users/register"} class="text-link">Crear cuenta</.link>
        <.link href={~p"/users/forgot-password"} class="inline-flex min-h-11 items-center">Olvidé mi contraseña</.link>
      </PlayerPresentation.account>
    </Layouts.player>
    """
  end

  @impl true
  def mount(_params, _session, socket) do
    identifier =
      Phoenix.Flash.get(socket.assigns.flash, :identifier) ||
        Phoenix.Flash.get(socket.assigns.flash, :email) ||
        get_in(socket.assigns, [:current_scope, Access.key(:user), Access.key(:email)])

    form = to_form(%{"identifier" => identifier}, as: "user")

    {:ok, assign(socket, form: form, trigger_submit: false)}
  end

  @impl true
  def handle_event("submit_password", _params, socket) do
    {:noreply, assign(socket, :trigger_submit, true)}
  end
end
