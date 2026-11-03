defmodule JuegamuchachonWeb.AdminMovementComponents do
  use JuegamuchachonWeb, :html
  alias Juegamuchachon.Money

  @kinds [
    {"Recarga", "recharge"},
    {"Reserva para retiro", "withdrawal"},
    {"Retiro completado", "withdrawal_completion"},
    {"Liberación de retiro", "withdrawal_release"},
    {"Reserva de entrada", "room_reservation"},
    {"Entrada comprometida", "room_commit"},
    {"Liberación de entrada", "room_release"},
    {"Cancelación de sala", "room_cancellation"},
    {"Premio y comisión", "match_settlement"},
    {"Devolución de entrada", "match_refund"}
  ]
  def kinds, do: @kinds

  def kind(kind),
    do:
      Enum.find_value(@kinds, "Movimiento", fn {label, value} -> if kind == value, do: label end)

  def status("completed"), do: "Completada"
  def status("pending"), do: "Pendiente"
  def status("failed"), do: "Fallida"
  def status("settled"), do: "Liquidada"
  def status("refunded"), do: "Anulada · entrada devuelta"
  def status("pending_settlement"), do: "Liquidación pendiente"
  def status("running"), do: "En curso"
  def status("interrupted"), do: "Interrumpida"
  def status(_), do: "Sin confirmar"
  def timestamp(nil), do: "Pendiente"
  def timestamp(time), do: Calendar.strftime(time, "%d/%m/%Y %H:%M:%S UTC")
  def amount(nil), do: "Pendiente"
  def amount(value), do: Money.format(value)
  def fee(nil), do: nil
  def fee(%{"version" => 2} = receipt), do: receipt["house_fee_minor"]
  def fee(%{"version" => 1} = receipt), do: receipt["fee_share_minor"]
  def fee(_), do: nil
  defp delta(value) when value > 0, do: "+" <> Money.format(value)
  defp delta(value), do: Money.format(value)

  attr :movement, :map, required: true

  def effects(assigns) do
    ~H"""
    <dl class="text-sm space-y-1">
      <div>
        <dt class="inline">Cambio disponible:</dt><dd class="movement-available inline">
          {delta(@movement.available_minor)}
        </dd>
      </div>
      <div>
        <dt class="inline">Cambio reservado:</dt><dd class="movement-reserved inline">
          {delta(@movement.reserved_minor)}
        </dd>
      </div>
    </dl>
    """
  end

  attr :movement, :map, required: true

  def amounts(assigns) do
    ~H"""
    <p>
      {reference_label(@movement.operation.kind)} {Money.format(@movement.operation.amount_minor)}
    </p>
    <div :if={@movement.receipt} class="space-y-1">
      <p :if={@movement.receipt["decision"] == "refunded"}>
        Devolución {amount(@movement.receipt["refund_minor"])}
      </p>
      <p :if={@movement.receipt["decision"] == "settled"}>
        Premio {amount(@movement.receipt["prize_minor"])}
      </p>
      <p>Beneficio neto {amount(@movement.receipt["net_minor"])}</p>
      <p>Comisión asignada {amount(@movement.house_fee_minor)}</p>
    </div>
    """
  end

  defp reference_label(kind) when kind in ["match_settlement", "match_refund"],
    do: "Entrada de referencia"

  defp reference_label(kind)
       when kind in ["room_commit", "room_reservation", "room_release", "room_cancellation"],
       do: "Entrada"

  defp reference_label(_), do: "Importe de la solicitud"

  attr :page, :map, required: true
  attr :user_id, :integer, required: true
  attr :error, :boolean, default: false

  def history(assigns) do
    ~H"""
    <section aria-labelledby="movements-heading" class="space-y-4">
      <h2 id="movements-heading" class="text-xl font-semibold">Movimientos y procedencia</h2>
      <p>Hasta 20 movimientos por página, del más reciente al más antiguo.</p>
      <p class="text-sm">
        Las reservas, compromisos y liquidaciones son etapas de una misma operación; sus importes no se suman como gastos separados. Los cambios muestran los efectos registrados sobre el saldo, incluso las reservas pendientes y su liberación.
      </p>
      <.form
        for={%{}}
        id="movement-filters"
        phx-submit="filter"
        class="flex flex-wrap gap-3 items-end"
      >
        <.input
          type="select"
          name="kind"
          label="Tipo de movimiento"
          value={@page.kind}
          options={[{"Todos", ""} | kinds()]}
        />
        <.input
          type="select"
          name="status"
          label="Estado"
          value={@page.status}
          options={[
            {"Todos", ""},
            {"Pendiente", "pending"},
            {"Completada", "completed"},
            {"Fallida", "failed"}
          ]}
        />
        <.button>Filtrar movimientos</.button>
      </.form>
      <p :if={@error} id="movements-error" role="alert" class="text-error">
        Filtros o página inválidos.
      </p>
      <p :if={not @error and @page.movements == []} id="movements-empty">
        No hay movimientos para esta consulta.
      </p>
      <div :if={@page.movements != []} class="overflow-x-auto">
        <table id="admin-movements" class="table">
          <caption class="sr-only">Etapas y cambios de chapitas de prueba</caption>
          <thead>
            <tr>
              <th scope="col">Movimiento y estado</th><th scope="col">Importes</th><th scope="col">
                Efecto registrado
              </th><th scope="col">Procedencia</th>
            </tr>
          </thead>
          <tbody>
            <tr :for={movement <- @page.movements} id={"movement-#{movement.operation.id}"}>
              <td>
                <p class="font-semibold">{kind(movement.operation.kind)}</p><p>
                  {status(movement.operation.status)}
                </p><time datetime={DateTime.to_iso8601(movement.operation.inserted_at)}>{timestamp(
                  movement.operation.inserted_at
                )}</time>
              </td>
              <td><.amounts movement={movement} /></td>
              <td><.effects movement={movement} /></td>
              <td class="space-y-2">
                <.link
                  href={~p"/admin/usuarios/#{@user_id}/movimientos/#{movement.operation.id}"}
                  class="link block"
                >Ver movimiento</.link>
                <.link
                  :if={movement.source_id}
                  href={~p"/admin/usuarios/#{@user_id}/movimientos/#{movement.source_id}"}
                  class="link block"
                >Origen</.link>
                <.link
                  :if={movement.match_id}
                  href={~p"/admin/usuarios/#{@user_id}/partidas/#{movement.match_id}"}
                  class="link block"
                >Ver partida</.link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav aria-label="Páginas de movimientos" class="flex gap-4">
        <.link
          :if={@page.before}
          id="movements-first"
          patch={~p"/admin/usuarios/#{@user_id}?#{%{kind: @page.kind, status: @page.status}}"}
          class="btn btn-sm"
        >Volver al inicio</.link>
        <.link
          :if={@page.next}
          id="movements-next"
          patch={
            ~p"/admin/usuarios/#{@user_id}?#{%{kind: @page.kind, status: @page.status, before: @page.next}}"
          }
          class="btn btn-sm"
        >Siguiente</.link>
      </nav>
    </section>
    """
  end
end
