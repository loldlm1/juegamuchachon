defmodule JuegamuchachonWeb.AdminLive.UserDetail do
  use JuegamuchachonWeb, :live_view
  on_mount {JuegamuchachonWeb.AdminAuth, :require_mfa}
  alias Juegamuchachon.Admin.Inspection
  alias Juegamuchachon.Admin.Movements
  alias Juegamuchachon.{Accounts.User, Money}
  alias JuegamuchachonWeb.AdminComponents
  alias JuegamuchachonWeb.AdminMovementComponents

  @impl true
  def mount(_params, _session, socket), do: {:ok, socket}

  @impl true
  def handle_params(%{"id" => id} = params, _uri, socket),
    do: {:noreply, load(assign(socket, user_id: id, movement_params: params))}

  @impl true
  def handle_event("refresh", params, socket) when params == %{} or params == %{"value" => ""},
    do: {:noreply, load(socket)}

  def handle_event("filter", params, socket) do
    case Movements.list(socket.assigns.admin_session_id, socket.assigns.user_id, params) do
      {:ok, page} ->
        {:noreply,
         push_patch(socket,
           to:
             ~p"/admin/usuarios/#{socket.assigns.user_id}?#{%{kind: page.kind, status: page.status}}"
         )}

      {:error, :invalid_filters} ->
        {:noreply, assign(socket, movement_page: empty_page(), movement_error: true)}

      {:error, _} ->
        {:noreply, redirect(socket, to: ~p"/admin")}
    end
  end

  def handle_event(_event, _params, socket),
    do: {:noreply, put_flash(socket, :error, "Solicitud inválida.")}

  defp load(socket) do
    case Inspection.user(socket.assigns.admin_session_id, socket.assigns.user_id) do
      {:ok, account} -> load_movements(assign(socket, :account, account))
      {:error, :not_found} -> assign(socket, :account, nil)
      {:error, _} -> redirect(socket, to: ~p"/admin")
    end
  end

  defp load_movements(socket) do
    case Movements.list(
           socket.assigns.admin_session_id,
           socket.assigns.user_id,
           socket.assigns.movement_params
         ) do
      {:ok, page} ->
        assign(socket, movement_page: page, movement_error: false)

      {:error, :invalid_filters} ->
        assign(socket, movement_page: empty_page(), movement_error: true)

      {:error, _} ->
        redirect(socket, to: ~p"/admin")
    end
  end

  defp empty_page, do: %{movements: [], kind: "", status: "", before: nil, next: nil}

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Detalle de usuario</h1>
      <AdminComponents.section_nav current={:users} />
      <p :if={is_nil(@account)} id="user-not-found">Usuario no encontrado.</p>
      <section :if={@account} id="admin-user-detail" class="space-y-6">
        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <dt class="font-semibold">Nombre de usuario</dt><dd>
              {@account.user.username || "Usuario pendiente"}
            </dd>
          </div>
          <div>
            <dt class="font-semibold">ID de cuenta</dt><dd>{@account.user.id}</dd>
          </div>
          <div>
            <dt class="font-semibold">Correo electrónico privado</dt><dd class="break-all">
              {@account.user.email}
            </dd>
          </div>
          <div>
            <dt class="font-semibold">Verificación del correo</dt><dd id="user-verification">
              {AdminComponents.verification_label(@account.user)}
            </dd>
          </div>
          <div>
            <dt class="font-semibold">Rol</dt><dd>
              {if @account.user.role == :admin, do: "Administrador", else: "Jugador"}
            </dd>
          </div>
          <div>
            <dt class="font-semibold">Cuenta creada</dt><dd>
              {timestamp(@account.user.inserted_at)}
            </dd>
          </div>
          <div>
            <dt class="font-semibold">Términos aceptados</dt><dd>
              {if User.declarations_complete?(@account.user),
                do: "#{@account.user.terms_version} · #{timestamp(@account.user.terms_accepted_at)}",
                else: "Pendientes"}
            </dd>
          </div>
        </dl>
        <section aria-labelledby="user-balance-heading">
          <h2 id="user-balance-heading" class="text-xl font-semibold">Chapitas de prueba</h2>
          <p id="user-wallet">
            {if @account.wallet?, do: "Saldo registrado", else: "Sin saldo creado"}
          </p>
          <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 my-3">
            <div>
              <dt>Disponible</dt><dd id="user-available" class="text-xl font-semibold">
                {Money.format(@account.available_minor)}
              </dd>
            </div>
            <div>
              <dt>Reservado</dt><dd id="user-reserved" class="text-xl font-semibold">
                {Money.format(@account.reserved_minor)}
              </dd>
            </div>
          </dl>
          <p class="text-sm">
            Créditos gratuitos y simulados, sin valor monetario ni canje. Consultar esta cuenta no cambia su saldo.
          </p>
        </section>
        <AdminMovementComponents.history
          user_id={@account.user.id}
          page={@movement_page}
          error={@movement_error}
        />
        <.button phx-click="refresh">Actualizar estado</.button>
      </section>
      <.link href={~p"/admin/usuarios"} class="link inline-block mt-5">Volver a Usuarios</.link>
    </Layouts.app>
    """
  end

  defp timestamp(nil), do: "Pendiente"
  defp timestamp(time), do: Calendar.strftime(time, "%d/%m/%Y %H:%M UTC")
end
