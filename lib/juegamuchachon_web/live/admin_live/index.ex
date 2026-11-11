defmodule JuegamuchachonWeb.AdminLive.Index do
  use JuegamuchachonWeb, :live_view
  on_mount {JuegamuchachonWeb.AdminAuth, :require_mfa}
  alias Juegamuchachon.{Catalog, Money}
  alias Juegamuchachon.Admin.Inspection
  alias Juegamuchachon.Accounts.EmailProof
  alias JuegamuchachonWeb.AdminComponents

  @impl true
  def mount(_params, _session, socket), do: {:ok, socket}

  @impl true
  def handle_params(_params, _uri, socket), do: {:noreply, load(socket)}

  @impl true
  def handle_event("refresh", params, socket) when params == %{} or params == %{"value" => ""},
    do: {:noreply, load(socket)}

  def handle_event(_event, _params, socket),
    do: {:noreply, put_flash(socket, :error, "Solicitud inválida.")}

  defp load(socket) do
    case Inspection.summary(socket.assigns.admin_session_id) do
      {:ok, summary} ->
        games =
          for game <- Catalog.list_public_games() do
            {game, Catalog.available?(game, :competition), Catalog.available?(game, :practice)}
          end

        assign(socket, summary: summary, games: games)

      {:error, _} ->
        redirect(socket, to: ~p"/admin")
    end
  end

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Administración</h1>
      <AdminComponents.section_nav current={:summary} />
      <h2 class="text-xl font-semibold">Resumen</h2>
      <p class="my-3">
        Acceso protegido con Authenticator. Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.
      </p>
      <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 my-5">
        <div>
          <dt>Cuentas registradas</dt><dd id="summary-users" class="text-2xl font-semibold">
            {@summary.users}
          </dd>
        </div>
        <div>
          <dt>Correos verificados</dt><dd id="summary-verified" class="text-2xl font-semibold">
            {@summary.verified}
          </dd><p :if={EmailProof.isolated_recipient_pattern()} class="text-sm">
            Incluye la verificación de prueba habilitada en este entorno.
          </p>
        </div>
        <div>
          <dt>Saldo disponible total</dt><dd id="summary-available" class="text-2xl font-semibold">
            {Money.format(@summary.available_minor)}
          </dd>
        </div>
        <div>
          <dt>Saldo reservado total</dt><dd id="summary-reserved" class="text-2xl font-semibold">
            {Money.format(@summary.reserved_minor)}
          </dd>
        </div>
      </dl>
      <section class="my-5" aria-labelledby="activity-heading">
        <h2 id="activity-heading" class="text-xl font-semibold">Actividad acumulada</h2>
        <h3 class="font-semibold mt-3">Recargas y retiros simulados</h3>
        <dl class="grid grid-cols-1 sm:grid-cols-3 gap-3 my-3">
          <div :for={
            {status, label} <- [
              {"pending", "Pendientes"},
              {"completed", "Completados"},
              {"failed", "Fallidos"}
            ]
          }>
            <dt>{label}</dt><dd id={"summary-payments-#{status}"}>
              {Map.get(@summary.payments, status, 0)}
            </dd>
          </div>
        </dl>
        <p class="text-sm">
          Cada solicitud se cuenta una vez. Las solicitudes pendientes o fallidas no se suman al saldo disponible.
        </p>
        <h3 class="font-semibold mt-3">Partidas</h3>
        <dl class="grid grid-cols-1 sm:grid-cols-3 gap-3 my-3">
          <div :for={
            {status, label} <- [
              {"running", "En curso"},
              {"pending_settlement", "Liquidación pendiente"},
              {"settled", "Liquidadas"},
              {"interrupted", "Interrumpidas"},
              {"refunded", "Con entrada devuelta"}
            ]
          }>
            <dt>{label}</dt><dd id={"summary-matches-#{status}"}>
              {Map.get(@summary.matches, status, 0)}
            </dd>
          </div>
        </dl>
      </section>
      <.link href={~p"/admin/salas/configuracion"} class="link">Configurar futuras salas</.link>
      <h2 class="text-xl font-semibold mt-4">Estado del catálogo</h2>
      <ul>
        <li :for={{game, competition, practice} <- @games}>
          {game.title}: {cond do
            Catalog.staging_example?(game) ->
              "prueba temporal de staging"

            Catalog.snake_preview?(game) ->
              "En proyecto · no disponible"

            Catalog.rebulu?(game) or Catalog.que_bolas?(game) ->
              game.category

            true ->
              "No disponible"
          end}
          <span :if={
            Catalog.staging_example?(game) or Catalog.snake_preview?(game) or Catalog.rebulu?(game) or
              Catalog.que_bolas?(game)
          }>
            · Competición {if competition,
              do: "habilitada",
              else: "cerrada para nuevas entradas"} · Práctica {if practice,
              do: "habilitada",
              else: "cerrada para nuevos accesos"}
          </span>
        </li>
      </ul>
      <.button phx-click="refresh" class="mt-4">Actualizar estado</.button>
    </Layouts.app>
    """
  end
end
