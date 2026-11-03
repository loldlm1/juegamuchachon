defmodule JuegamuchachonWeb.AdminLive.MovementSource do
  use JuegamuchachonWeb, :live_view
  on_mount {JuegamuchachonWeb.AdminAuth, :require_mfa}
  alias Juegamuchachon.Admin.Movements
  alias JuegamuchachonWeb.{AdminComponents, AdminMovementComponents}

  @impl true
  def mount(_params, _session, socket), do: {:ok, socket}

  @impl true
  def handle_params(%{"id" => id} = params, _uri, socket),
    do: {:noreply, load(assign(socket, user_id: id, source_params: params))}

  @impl true
  def handle_event("refresh", params, socket) when params == %{} or params == %{"value" => ""},
    do: {:noreply, load(socket)}

  def handle_event(_, _, socket), do: {:noreply, put_flash(socket, :error, "Solicitud inválida.")}

  defp load(socket) do
    response =
      case socket.assigns.live_action do
        :operation ->
          Movements.operation(
            socket.assigns.admin_session_id,
            socket.assigns.user_id,
            socket.assigns.source_params["operation_id"]
          )

        :result ->
          Movements.result(
            socket.assigns.admin_session_id,
            socket.assigns.user_id,
            socket.assigns.source_params["match_id"]
          )
      end

    case response do
      {:ok, source} -> assign(socket, :source, source)
      {:error, :not_found} -> assign(socket, :source, nil)
      {:error, _} -> redirect(socket, to: ~p"/admin")
    end
  end

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">
        {if @live_action == :operation, do: "Detalle de movimiento", else: "Resultado de la partida"}
      </h1>
      <AdminComponents.section_nav current={:users} />
      <p class="my-4">
        Consulta privada de chapitas de prueba, gratuitas y simuladas, sin valor monetario ni canje.
      </p>
      <p :if={is_nil(@source)} id="source-not-found">No se encontró esta fuente para la cuenta.</p>
      <section :if={@source && @live_action == :operation} id="operation-detail" class="space-y-4">
        <h2 class="text-xl font-semibold">
          {AdminMovementComponents.kind(@source.movement.operation.kind)}
        </h2>
        <p class="break-all">Operación {@source.movement.operation.id}</p>
        <p>{AdminMovementComponents.status(@source.movement.operation.status)}</p>
        <dl class="space-y-1 text-sm">
          <div>
            <dt class="inline">Creada:</dt><dd class="inline">
              {AdminMovementComponents.timestamp(@source.movement.operation.inserted_at)}
            </dd>
          </div>
          <div>
            <dt class="inline">Último cambio:</dt><dd class="inline">
              {AdminMovementComponents.timestamp(@source.movement.operation.updated_at)}
            </dd>
          </div>
        </dl>
        <AdminMovementComponents.amounts movement={@source.movement} />
        <AdminMovementComponents.effects movement={@source.movement} />
        <p class="text-sm">
          Estos cambios corresponden solo a esta etapa. Una reserva aparta saldo; su liberación lo devuelve. El importe de referencia de una liquidación es la entrada ya comprometida.
        </p>
        <.link
          :if={@source.movement.match_id}
          href={~p"/admin/usuarios/#{@user_id}/partidas/#{@source.movement.match_id}"}
          class="link"
        >Ver partida</.link>
        <section :if={@source.related != []} id="related-operations">
          <h3 class="font-semibold">Etapas relacionadas</h3>
          <ul class="space-y-2">
            <li :for={operation <- @source.related}>
              <.link href={~p"/admin/usuarios/#{@user_id}/movimientos/#{operation.id}"} class="link">{AdminMovementComponents.kind(
                operation.kind
              )}</.link>
              · {AdminMovementComponents.status(operation.status)}
            </li>
          </ul>
        </section>
      </section>
      <section :if={@source && @live_action == :result} id="admin-result" class="space-y-4">
        <p class="break-all">Partida {@source.match.id}</p>
        <p id="result-status" class="font-semibold">
          {AdminMovementComponents.status(@source.match.status)}
        </p>
        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <dt>Entrada</dt><dd id="result-entry">
              {AdminMovementComponents.amount(entry(@source))}
            </dd>
          </div>
          <div>
            <dt>Premio</dt><dd id="result-prize">
              {AdminMovementComponents.amount(value(@source, "prize_minor"))}
            </dd>
          </div>
          <div>
            <dt>Beneficio neto</dt><dd id="result-net">
              {AdminMovementComponents.amount(value(@source, "net_minor"))}
            </dd>
          </div>
          <div :if={@source.match.status == "refunded"}>
            <dt>Devolución de entrada</dt><dd id="result-refund">
              {AdminMovementComponents.amount(value(@source, "refund_minor"))}
            </dd>
          </div>
          <div>
            <dt>Comisión de la casa asignada a esta participación</dt><dd id="result-house-fee">
              {AdminMovementComponents.amount(AdminMovementComponents.fee(@source.receipt))}
            </dd>
          </div>
          <div>
            <dt>Comisión total de la partida</dt><dd id="result-total-fee">
              {AdminMovementComponents.amount(value(@source, "fee_minor"))}
            </dd>
          </div>
          <div>
            <dt>Partida iniciada</dt><dd>
              {AdminMovementComponents.timestamp(@source.match.started_at)}
            </dd>
          </div>
          <div>
            <dt>Resultado guardado</dt><dd>
              {AdminMovementComponents.timestamp(@source.match.outcome_saved_at)}
            </dd>
          </div>
          <div>
            <dt>Liquidada</dt><dd>{AdminMovementComponents.timestamp(@source.match.settled_at)}</dd>
          </div>
          <div :if={@source.match.refunded_at}>
            <dt>Devuelta</dt><dd>{AdminMovementComponents.timestamp(@source.match.refunded_at)}</dd>
          </div>
        </dl>
        <p :if={@source.match.status == "refunded"}>
          La entrada fue devuelta por anulación; la devolución no es un premio ni una ganancia.
        </p>
        <p>
          La comisión asignada forma parte de la comisión total; no es un cargo adicional ni la diferencia entre entrada y premio.
        </p>
        <p :if={@source.receipt} id="receipt-version">
          Recibo conservado · versión {value(@source, "version")}
        </p>
        <p :if={@source.receipt}>
          Regla guardada: {value(@source, "payout_version") || "Devolución completa"}
        </p>
        <ul id="result-operations" class="space-y-2">
          <li :for={operation <- @source.operations}>
            <.link href={~p"/admin/usuarios/#{@user_id}/movimientos/#{operation.id}"} class="link">{AdminMovementComponents.kind(
              operation.kind
            )}</.link>
          </li>
        </ul>
      </section>
      <.button :if={@source} phx-click="refresh" class="mt-5">Actualizar estado</.button>
      <.link href={~p"/admin/usuarios/#{@user_id}"} class="link block mt-5">Volver a la cuenta</.link>
    </Layouts.app>
    """
  end

  defp value(%{receipt: nil}, _key), do: nil
  defp value(%{receipt: receipt}, key), do: receipt[key]
  defp entry(%{receipt: %{"entry_minor" => entry}}), do: entry

  defp entry(source),
    do:
      Enum.find_value(source.operations, fn op ->
        if op.id == source.participation.commit_operation_id, do: op.amount_minor
      end)
end
