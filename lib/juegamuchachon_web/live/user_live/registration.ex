defmodule JuegamuchachonWeb.UserLive.Registration do
  use JuegamuchachonWeb, :live_view

  alias Juegamuchachon.Accounts
  alias Juegamuchachon.Accounts.User

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <div class="mx-auto max-w-sm">
        <div class="text-center">
          <.header>
            Crear cuenta
            <:subtitle>
              ¿Ya tienes cuenta?
              <.link navigate={~p"/users/log-in"} class="font-semibold text-brand hover:underline">
                Iniciar sesión
              </.link>
              para entrar a tu cuenta.
            </:subtitle>
          </.header>
        </div>

        <.form for={@form} id="registration_form" phx-submit="save" phx-change="validate">
          <p>Solo Saldo de prueba gratuito, sin valor monetario ni canje.</p>
          <input type="hidden" name="user[terms_version]" value={User.terms_version()} />
          <ul :if={@form.source.action} role="alert">
            <li :for={{_field, error} <- @form.source.errors}>{translate_error(error)}</li>
          </ul>
          <.input
            field={@form[:username]}
            type="text"
            label="Nombre de usuario"
            autocomplete="username"
            minlength="3"
            maxlength="20"
            spellcheck="false"
            required
            phx-mounted={JS.focus()}
          />
          <p>
            Entre 3 y 20 letras de la A a la Z, números o guiones bajos. Será público y no se podrá cambiar.
          </p>
          <.input
            field={@form[:email]}
            type="email"
            label="Correo electrónico"
            autocomplete="email"
            spellcheck="false"
            required
          />

          <.input field={@form[:accept_terms]} type="checkbox" label="Acepto los términos" />
          <.link href="/terminos" target="_blank">Leer términos de uso</.link>
          <.input
            field={@form[:adult_declaration]}
            type="checkbox"
            label="Declaro que tengo 18 años o más"
          />
          <p>Estas declaraciones no verifican tu edad ni tu identidad.</p>

          <.button phx-disable-with="Creando cuenta…" class="btn btn-primary w-full">
            Crear cuenta
          </.button>
        </.form>
      </div>
    </Layouts.app>
    """
  end

  @impl true
  def mount(_params, _session, %{assigns: %{current_scope: %{user: user}}} = socket)
      when not is_nil(user) do
    {:ok, redirect(socket, to: JuegamuchachonWeb.UserAuth.signed_in_path(socket))}
  end

  def mount(_params, _session, socket) do
    changeset = User.registration_changeset(%User{}, %{}, validate_unique: false)

    {:ok, assign_form(socket, changeset), temporary_assigns: [form: nil]}
  end

  @impl true
  def handle_event("save", %{"user" => user_params}, socket) do
    case Accounts.register_user(user_params) do
      {:ok, user} ->
        delivery =
          Accounts.deliver_registration_instructions(
            user,
            &url(~p"/users/log-in/#{&1}"),
            &url(~p"/users/verify-email/#{&1}")
          )

        socket =
          case delivery do
            {:ok, _} ->
              put_flash(
                socket,
                :info,
                "Enviamos a #{user.email} un enlace para verificar tu correo y otro para acceder a tu cuenta."
              )

            {:error, _} ->
              put_flash(
                socket,
                :error,
                "Creamos tu cuenta, pero no pudimos confirmar el envío del correo. Espera al menos un minuto antes de solicitar un nuevo enlace de acceso."
              )
          end

        {:noreply,
         socket
         |> put_flash(:email, user.email)
         |> push_navigate(to: ~p"/users/log-in")}

      {:error, %Ecto.Changeset{} = changeset} ->
        {:noreply, assign_form(socket, changeset)}
    end
  end

  def handle_event("validate", %{"user" => user_params}, socket) do
    changeset = User.registration_changeset(%User{}, user_params, validate_unique: false)
    {:noreply, assign_form(socket, Map.put(changeset, :action, :validate))}
  end

  defp assign_form(socket, %Ecto.Changeset{} = changeset) do
    form = to_form(changeset, as: "user")
    assign(socket, form: form)
  end
end
