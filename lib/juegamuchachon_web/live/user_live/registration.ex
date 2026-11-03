defmodule JuegamuchachonWeb.UserLive.Registration do
  use JuegamuchachonWeb, :live_view

  alias Juegamuchachon.Accounts
  alias Juegamuchachon.Accounts.User

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <div class="mx-auto max-w-md space-y-5">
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

        <p class="rounded-lg bg-base-200 p-4 text-sm leading-6">
          Solo chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.
        </p>
        <.form
          for={@form}
          id="registration_form"
          phx-submit="save"
          phx-change="validate"
          class="space-y-5"
        >
          <input type="hidden" name="user[terms_version]" value={User.terms_version()} />
          <p
            :if={@form.source.action == :insert && @form.source.errors != []}
            role="alert"
            class="text-sm text-error"
          >
            Revisa los campos indicados para continuar.
          </p>
          <p
            :for={{field, error} <- @form.source.errors}
            :if={@form.source.action == :insert && field in [:base, :terms_version]}
            role="alert"
            class="text-sm text-error"
          >
            {translate_error(error)}
          </p>
          <div>
            <.input
              field={@form[:username]}
              type="text"
              label="Nombre de usuario"
              aria-describedby="username-help"
              autocomplete="username"
              minlength="3"
              maxlength="20"
              spellcheck="false"
              required
              phx-mounted={JS.focus()}
            />
            <p id="username-help" class="text-sm leading-6 text-base-content/80">
              Entre 3 y 20 letras de la A a la Z, números o guiones bajos. Será público y no se podrá cambiar.
            </p>
          </div>
          <.input
            field={@form[:email]}
            type="email"
            label="Correo electrónico"
            autocomplete="email"
            spellcheck="false"
            required
          />

          <div>
            <.input
              field={@form[:password]}
              type="password"
              label="Contraseña"
              aria-describedby="password-help"
              autocomplete="new-password"
              minlength="12"
              maxlength="72"
              required
            />
            <p id="password-help" class="text-sm text-base-content/80">
              Usa entre 12 y 72 caracteres.
            </p>
          </div>

          <div class="rounded-lg border border-base-300 p-4">
            <.input field={@form[:accept_terms]} type="checkbox" label="Acepto los términos" />
            <.link href="/terminos" target="_blank" class="inline-flex min-h-11 items-center text-sm">Leer términos de uso</.link>
          </div>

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
    changeset =
      User.registration_changeset(%User{}, %{}, validate_unique: false, hash_password: false)

    {:ok, assign_form(socket, changeset), temporary_assigns: [form: nil]}
  end

  @impl true
  def handle_event("save", %{"user" => user_params}, socket) do
    case Accounts.register_user(user_params) do
      {:ok, user} ->
        delivery =
          Accounts.deliver_verification_instructions(
            user,
            &url(~p"/users/verify-email/#{&1}")
          )

        socket =
          case delivery do
            {:ok, _} ->
              put_flash(
                socket,
                :info,
                "Enviamos a #{user.email} un enlace para verificar tu correo. Inicia sesión con tu contraseña para confirmarlo."
              )

            {:error, _} ->
              put_flash(
                socket,
                :error,
                "Creamos tu cuenta, pero no pudimos confirmar el envío del correo. Espera al menos un minuto antes de solicitar una nueva verificación. Puedes iniciar sesión con tu contraseña."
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
    changeset =
      User.registration_changeset(%User{}, user_params,
        validate_unique: false,
        hash_password: false
      )

    {:noreply, assign_form(socket, Map.put(changeset, :action, :validate))}
  end

  defp assign_form(socket, %Ecto.Changeset{} = changeset) do
    form = to_form(changeset, as: "user")
    assign(socket, form: form)
  end
end
