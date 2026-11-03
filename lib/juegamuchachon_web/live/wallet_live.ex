defmodule JuegamuchachonWeb.WalletLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Wallets, Money}

  def mount(_params, _session, socket) do
    if connected?(socket),
      do:
        Phoenix.PubSub.subscribe(
          Juegamuchachon.PubSub,
          "wallet:#{socket.assigns.current_scope.user.id}"
        )

    {:ok,
     load(socket)
     |> assign(:operation_id, Ecto.UUID.generate())
     |> assign(:withdrawal_id, Ecto.UUID.generate())}
  end

  def handle_info(:wallet_updated, socket), do: {:noreply, load(socket)}

  defp load(socket) do
    case Wallets.overview(socket.assigns.current_scope) do
      {:ok, overview} ->
        assign(socket, overview)

      {:error, _} ->
        socket
        |> put_flash(:error, "Confirma tu acceso para continuar.")
        |> redirect(to: ~p"/users/log-in")
    end
  end

  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section class="space-y-6">
        <h1 class="text-3xl font-bold">Chapitas de prueba</h1>
        <p>
          Son gratuitas, simuladas y sin valor monetario. No se compran, canjean, retiran como dinero real ni se convierten posteriormente en chapitas con valor monetario o bolívares reales.
        </p>
        <p>Referencia simulada: 1 chapita = Bs 1. No se transfiere dinero real.</p>
        <dl class="grid gap-4 rounded-lg bg-base-200 p-4 sm:grid-cols-2 sm:p-6">
          <div>
            <dt>Disponible</dt><dd id="available-balance" class="text-xl font-bold">
              {Money.format(@wallet.available_minor)}
            </dd>
          </div>
          <div>
            <dt>Reservado</dt><dd id="reserved-balance" class="text-xl font-bold">
              {Money.format(@wallet.reserved_minor)}
            </dd>
          </div>
        </dl>
        <.form
          for={%{}}
          as={:recharge}
          action={~p"/saldo/recargas"}
          id="recharge-form"
          aria-labelledby="recharge-heading"
          class="space-y-4 rounded-lg border border-base-300 p-4 sm:p-6"
        >
          <h2 id="recharge-heading" class="text-xl font-semibold">Recarga simulada</h2>
          <input type="hidden" name="recharge[operation_id]" value={@operation_id} />
          <.input
            id="recharge-amount"
            name="recharge[amount]"
            value=""
            label="Importe en chapitas"
            inputmode="decimal"
            maxlength="16"
            placeholder="0,00"
            required
          />
          <button class="btn btn-primary mt-3">Recarga simulada gratuita</button>
        </.form>
        <.form
          for={%{}}
          as={:withdrawal}
          action={~p"/saldo/retiros"}
          id="withdrawal-form"
          aria-labelledby="withdrawal-heading"
          class="space-y-4 rounded-lg border border-base-300 p-4 sm:p-6"
        >
          <h2 id="withdrawal-heading" class="text-xl font-semibold">Retiro simulado</h2>
          <p>No se transfiere dinero real. El importe queda reservado mientras se procesa.</p>
          <input type="hidden" name="withdrawal[operation_id]" value={@withdrawal_id} />
          <.input
            id="withdrawal-amount"
            name="withdrawal[amount]"
            value=""
            label="Importe en chapitas"
            inputmode="decimal"
            maxlength="16"
            placeholder="0,00"
            required
          />
          <button class="btn mt-3">Solicitar retiro simulado</button>
        </.form>
        <section aria-label="Movimientos de saldo">
          <h2 class="text-xl font-semibold">Movimientos</h2>
          <p>Últimos 100 movimientos. Nueva cuenta: {Money.format(0)} disponibles y reservadas.</p>
          <p :if={@operations == []}>Todavía no hay movimientos.</p>
          <ul class="space-y-3">
            <li :for={operation <- @operations}>
              <span>{kind_label(operation.kind)}</span>
              <span :if={operation.kind not in ["match_settlement", "match_refund"]}> · {Money.format(
                operation.amount_minor
              )} · {status_label(operation)}</span>
              <span :if={operation.kind == "match_settlement" && @settlements[operation.id]}>
                · Entrada ya comprometida {Money.format(operation.amount_minor)} · Premio {Money.format(
                  @settlements[operation.id]["prize_minor"]
                )} · Beneficio neto de una partida {Money.format(
                  @settlements[operation.id]["net_minor"]
                )}
                <.link href={~p"/partidas/#{@settlements[operation.id]["match_id"]}/resultado"}>Ver resultado y comisión</.link>
              </span>
              <small class="block break-all text-base-content/80">{operation.id}</small>
              <span :if={operation.kind == "match_refund" && @settlements[operation.id]}>
                · Entrada ya comprometida {Money.format(operation.amount_minor)} · Reembolso {Money.format(
                  @settlements[operation.id]["refund_minor"]
                )} · Beneficio neto de una partida {Money.format(
                  @settlements[operation.id]["net_minor"]
                )} ·
                <.link href={~p"/partidas/#{@settlements[operation.id]["match_id"]}/resultado"}>Ver resultado</.link>
              </span>
            </li>
          </ul>
        </section>
      </section>
    </Layouts.app>
    """
  end

  defp kind_label("match_settlement"), do: "Liquidación de entrada"
  defp kind_label("match_refund"), do: "Reembolso de entrada"
  defp kind_label("recharge"), do: "Recarga simulada"
  defp kind_label("withdrawal"), do: "Retiro simulado"
  defp kind_label("withdrawal_completion"), do: "Retiro simulado completado"
  defp kind_label("withdrawal_release"), do: "Liberación de retiro simulado"
  defp kind_label("room_reservation"), do: "Reserva de entrada"
  defp kind_label("room_commit"), do: "Entrada comprometida"
  defp kind_label("room_release"), do: "Liberación de reserva de entrada"
  defp kind_label("room_cancellation"), do: "Cancelación de sala"
  defp kind_label(_), do: "Movimiento de chapitas de prueba"
  defp status_label(%{status: "pending"}), do: "Pendiente"
  defp status_label(%{status: "completed"}), do: "Completada"
  defp status_label(%{status: "failed", kind: "recharge"}), do: "Fallida: sin acreditar saldo"
  defp status_label(%{status: "failed"}), do: "Fallida: reserva liberada"
  defp status_label(_), do: "Pendiente de confirmación"
end
