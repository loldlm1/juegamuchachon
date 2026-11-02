defmodule JuegamuchachonWeb.AdminLive.Users do
  use JuegamuchachonWeb, :live_view
  on_mount {JuegamuchachonWeb.AdminAuth, :require_mfa}
  alias Juegamuchachon.Admin.Inspection
  alias Juegamuchachon.Money
  alias JuegamuchachonWeb.AdminComponents

  @impl true
  def mount(_params, _session, socket), do: {:ok, socket}

  @impl true
  def handle_params(params, _uri, socket) do
    case Inspection.users(socket.assigns.admin_session_id, params) do
      {:ok, page} ->
        {:noreply, assign(socket, page: page, search_error: false)}

      {:error, :invalid_search} ->
        {:noreply,
         assign(socket, page: %{users: [], q: "", after: 0, next: nil}, search_error: true)}

      {:error, _} ->
        {:noreply, redirect(socket, to: ~p"/admin")}
    end
  end

  @impl true
  def handle_event("search", %{"q" => q}, socket) when is_binary(q) and byte_size(q) <= 640 do
    if String.valid?(q) and String.length(q) <= 160 do
      {:noreply, push_patch(socket, to: ~p"/admin/usuarios?#{%{q: String.trim(q)}}")}
    else
      {:noreply, assign(socket, :search_error, true)}
    end
  end

  def handle_event("search", _params, socket), do: {:noreply, assign(socket, :search_error, true)}

  def handle_event(_event, _params, socket),
    do: {:noreply, put_flash(socket, :error, "Solicitud inválida.")}

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Usuarios</h1>
      <AdminComponents.section_nav current={:users} />
      <p class="mb-4">
        Consulta privada de cuentas. Hasta 20 usuarios por página, ordenados por ID de cuenta.
      </p>
      <.form
        for={%{}}
        id="admin-user-search"
        phx-submit="search"
        class="flex flex-wrap items-end gap-3"
      >
        <.input
          name="q"
          value={@page.q}
          label="Buscar por usuario, correo o ID de cuenta"
          maxlength="160"
        />
        <.button>Buscar</.button>
      </.form>
      <p :if={@search_error} id="users-error" role="alert" class="text-error">
        Búsqueda inválida. Usa hasta 160 caracteres y una página válida.
      </p>
      <p :if={@page.users == [] and not @search_error} id="users-empty" class="py-6">
        No se encontraron usuarios.
      </p>
      <div :if={@page.users != []} class="overflow-x-auto my-5">
        <table id="admin-users" class="table">
          <caption class="sr-only">Cuentas y saldos de prueba</caption>
          <thead>
            <tr>
              <th scope="col">Cuenta</th><th scope="col">Correo privado</th><th scope="col">
                Verificación
              </th><th scope="col">Disponible</th><th scope="col">Reservado</th><th scope="col">
                Detalle
              </th>
            </tr>
          </thead>
          <tbody>
            <tr :for={account <- @page.users} id={"user-#{account.user.id}"}>
              <td>
                <p class="font-semibold">{account.user.username || "Usuario pendiente"}</p><span>ID {account.user.id}</span>
              </td>
              <td>{account.user.email}</td>
              <td>{AdminComponents.verification_label(account.user)}</td>
              <td class="whitespace-nowrap">{Money.format(account.available_minor)}</td>
              <td class="whitespace-nowrap">{Money.format(account.reserved_minor)}</td>
              <td>
                <.link href={~p"/admin/usuarios/#{account.user.id}"} class="link">Ver cuenta</.link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav aria-label="Páginas de usuarios" class="flex gap-4 my-4">
        <.link
          :if={@page.after > 0}
          id="users-first"
          patch={~p"/admin/usuarios?#{%{q: @page.q}}"}
          class="btn btn-sm"
        >Volver al inicio</.link>
        <.link
          :if={@page.next}
          id="users-next"
          patch={~p"/admin/usuarios?#{%{q: @page.q, after: @page.next}}"}
          class="btn btn-sm"
        >Siguiente</.link>
      </nav>
      <p class="text-sm">Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.</p>
    </Layouts.app>
    """
  end
end
