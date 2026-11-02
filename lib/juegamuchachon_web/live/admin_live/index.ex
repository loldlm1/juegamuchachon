defmodule JuegamuchachonWeb.AdminLive.Index do
  use JuegamuchachonWeb, :live_view
  on_mount {JuegamuchachonWeb.AdminAuth, :require_mfa}
  alias Juegamuchachon.Catalog

  @impl true
  def mount(_params, _session, socket),
    do: {:ok, assign(socket, :games, Catalog.list_public_games())}

  @impl true
  def handle_params(_params, _uri, socket), do: {:noreply, socket}

  @impl true
  def handle_event("refresh", params, socket) when map_size(params) == 0,
    do: {:noreply, assign(socket, :games, Catalog.list_public_games())}

  def handle_event(_event, _params, socket),
    do: {:noreply, put_flash(socket, :error, "Solicitud inválida.")}

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Administración</h1>
      <p>
        Acceso protegido con Authenticator. Esta plataforma solo usa chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.
      </p>
      <.link href={~p"/admin/salas/configuracion"}>Configurar futuras salas</.link>
      <h2 class="text-xl font-semibold mt-4">Estado del catálogo</h2>
      <ul>
        <li :for={game <- @games}>{game.title}: No disponible</li>
      </ul>
      <.button phx-click="refresh">Actualizar estado</.button>
    </Layouts.app>
    """
  end
end
