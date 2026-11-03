defmodule JuegamuchachonWeb.UserLive.Settings do
  use JuegamuchachonWeb, :live_view

  on_mount {JuegamuchachonWeb.UserAuth, :require_sudo_mode}

  alias Juegamuchachon.Accounts

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <div class="mx-auto max-w-md space-y-6">
        <div class="text-center">
          <.header>
            Configuración de cuenta
            <:subtitle>Gestiona tu correo y contraseña</:subtitle>
          </.header>
        </div>

        <.form
          :if={@email_change_token}
          for={%{}}
          id="email_change_confirmation"
          phx-submit="confirm_email"
          class="space-y-4 rounded-lg border border-base-300 p-4 sm:p-6"
        >
          <p>Confirma el cambio a la nueva dirección. Abrir este enlace no cambia tu correo.</p>
          <input type="hidden" name="user[token]" value={@email_change_token} />
          <.button>Confirmar nuevo correo</.button>
        </.form>

        <.form
          for={@email_form}
          id="email_form"
          phx-submit="update_email"
          phx-change="validate_email"
          aria-labelledby="email-heading"
          class="space-y-4 rounded-lg border border-base-300 p-4 sm:p-6"
        >
          <h2 id="email-heading" class="text-lg font-semibold">Correo electrónico</h2>
          <.input
            field={@email_form[:email]}
            type="email"
            label="Correo electrónico"
            autocomplete="username"
            spellcheck="false"
            required
          />
          <.button variant="primary" phx-disable-with="Cambiando…">Cambiar correo</.button>
        </.form>

        <.form
          for={@password_form}
          id="password_form"
          action={~p"/users/update-password"}
          method="post"
          phx-change="validate_password"
          phx-submit="update_password"
          phx-trigger-action={@trigger_submit}
          aria-labelledby="password-heading"
          class="space-y-4 rounded-lg border border-base-300 p-4 sm:p-6"
        >
          <h2 id="password-heading" class="text-lg font-semibold">Contraseña</h2>
          <input
            name={@password_form[:email].name}
            type="hidden"
            id="hidden_user_email"
            spellcheck="false"
            value={@current_email}
          />
          <.input
            field={@password_form[:password]}
            type="password"
            label="Nueva contraseña"
            autocomplete="new-password"
            spellcheck="false"
            required
          />
          <.input
            field={@password_form[:password_confirmation]}
            type="password"
            label="Confirmar nueva contraseña"
            autocomplete="new-password"
            spellcheck="false"
          />
          <.button variant="primary" phx-disable-with="Guardando…">
            Guardar contraseña
          </.button>
        </.form>
      </div>
    </Layouts.app>
    """
  end

  @impl true
  def mount(params, session, socket) do
    user = socket.assigns.current_scope.user
    email_changeset = Accounts.change_user_email(user, %{}, validate_unique: false)
    password_changeset = Accounts.change_user_password(user, %{}, hash_password: false)

    socket =
      socket
      |> assign(:current_email, user.email)
      |> assign(:account_session, session["user_token"])
      |> assign(:email_change_token, params["token"])
      |> assign(:email_form, to_form(email_changeset))
      |> assign(:password_form, to_form(password_changeset))
      |> assign(:trigger_submit, false)

    {:ok, socket}
  end

  @impl true
  def handle_event("confirm_email", %{"user" => %{"token" => token}}, socket) do
    case Accounts.get_user_by_session_token(socket.assigns.account_session) do
      {user, _} ->
        if Accounts.sudo_mode?(user) do
          socket =
            case Accounts.update_user_email(user, token) do
              {:ok, _} ->
                put_flash(socket, :info, "Correo actualizado.")

              {:error, _} ->
                put_flash(
                  socket,
                  :error,
                  "El enlace de cambio de correo es inválido o ha caducado."
                )
            end

          {:noreply, push_navigate(socket, to: ~p"/users/settings")}
        else
          reauthenticate(socket)
        end

      _ ->
        reauthenticate(socket)
    end
  end

  @impl true
  def handle_event("validate_email", params, socket) do
    %{"user" => user_params} = params

    email_form =
      socket.assigns.current_scope.user
      |> Accounts.change_user_email(user_params, validate_unique: false)
      |> Map.put(:action, :validate)
      |> to_form()

    {:noreply, assign(socket, email_form: email_form)}
  end

  def handle_event("update_email", params, socket) do
    %{"user" => user_params} = params

    user =
      case Accounts.get_user_by_session_token(socket.assigns.account_session) do
        {user, _} -> user
        _ -> nil
      end

    if user && Accounts.sudo_mode?(user) do
      case Accounts.change_user_email(user, user_params) do
        %{valid?: true} = changeset ->
          case Accounts.deliver_user_update_email_instructions(
                 Ecto.Changeset.apply_action!(changeset, :insert),
                 user.email,
                 &url(~p"/users/settings/confirm-email/#{&1}")
               ) do
            {:ok, _} ->
              {:noreply,
               socket
               |> clear_flash(:error)
               |> put_flash(:info, "Enviamos un enlace de confirmación al nuevo correo.")}

            {:error, _} ->
              {:noreply,
               socket
               |> clear_flash(:info)
               |> put_flash(
                 :error,
                 "No pudimos confirmar el envío del correo. Vuelve a intentarlo más tarde. Espera al menos un minuto antes de solicitar otro enlace."
               )}
          end

        changeset ->
          {:noreply, assign(socket, :email_form, to_form(changeset, action: :insert))}
      end
    else
      reauthenticate(socket)
    end
  end

  def handle_event("validate_password", params, socket) do
    %{"user" => user_params} = params

    password_form =
      socket.assigns.current_scope.user
      |> Accounts.change_user_password(user_params, hash_password: false)
      |> Map.put(:action, :validate)
      |> to_form()

    {:noreply, assign(socket, password_form: password_form)}
  end

  def handle_event("update_password", params, socket) do
    %{"user" => user_params} = params

    user =
      case Accounts.get_user_by_session_token(socket.assigns.account_session) do
        {user, _} -> user
        _ -> nil
      end

    if user && Accounts.sudo_mode?(user) do
      case Accounts.change_user_password(user, user_params) do
        %{valid?: true} = changeset ->
          {:noreply, assign(socket, trigger_submit: true, password_form: to_form(changeset))}

        changeset ->
          {:noreply, assign(socket, password_form: to_form(changeset, action: :insert))}
      end
    else
      reauthenticate(socket)
    end
  end

  defp reauthenticate(socket) do
    {:noreply,
     socket
     |> put_flash(:error, "Confirma tu acceso para continuar.")
     |> push_navigate(to: ~p"/users/log-in")}
  end
end
