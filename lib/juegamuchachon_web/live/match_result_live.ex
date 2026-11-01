defmodule JuegamuchachonWeb.MatchResultLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Settlements, Money}

  def mount(%{"id" => id}, _session, socket) do
    case Settlements.result(socket.assigns.current_scope, id) do
      {:ok, data} ->
        if connected?(socket),
          do: Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "match:#{data.match.id}")

        {:ok, socket |> assign(:match_id, data.match.id) |> assign(data)}

      _ ->
        {:ok, socket |> put_flash(:error, "Resultado no disponible.") |> redirect(to: ~p"/")}
    end
  end

  def handle_info(:match_updated, socket) do
    case Settlements.result(socket.assigns.current_scope, socket.assigns.match_id) do
      {:ok, data} ->
        {:noreply, assign(socket, data)}

      _ ->
        {:noreply, socket |> put_flash(:error, "Resultado no disponible.") |> redirect(to: ~p"/")}
    end
  end

  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section id="match-result" data-status={@match.status} class="space-y-5">
        <h1 class="text-3xl font-bold">Resultado de la partida</h1>
        <p>
          Simulación privada sin valor monetario. El reparto fixture-equal-v1 es una prueba de integración; no selecciona los premios del Juego público.
        </p>
        <p id="result-status" role="status">{status(@match)}</p>
        <dl class="grid grid-cols-2 gap-4">
          <div>
            <dt>Entrada comprometida</dt><dd id="match-entry">{Money.format(@room.entry_minor)}</dd>
          </div>
          <div>
            <dt>Premio</dt><dd id="match-prize">
              {if @receipt, do: Money.format(@receipt["prize_minor"]), else: "Pendiente"}
            </dd>
          </div>
          <div>
            <dt>Beneficio neto de una partida</dt><dd id="match-net">
              {if @receipt, do: Money.format(@receipt["net_minor"]), else: "Pendiente"}
            </dd>
          </div>
          <div>
            <dt>Bote</dt><dd id="match-pot">
              {if @receipt,
                do: Money.format(@receipt["gross_minor"]),
                else: "Pendiente de liquidación"}
            </dd>
          </div>
          <div>
            <dt>Comisión de la casa sobre el Bote</dt><dd id="match-fee">
              {fee(@room.fee_basis_points)}% · {if @receipt,
                do: Money.format(@receipt["fee_minor"]),
                else: "Pendiente"}
            </dd>
          </div>
        </dl>
        <p>
          La comisión se calcula una vez sobre el Bote con redondeo hacia abajo al céntimo. El resto se reparte por igual en esta prueba; los céntimos restantes siguen el orden estable de las cuentas del plantel.
        </p>
        <p>
          Premio no significa beneficio neto: se resta la Entrada ya comprometida. No se promete rentabilidad ni se vuelve a cobrar la Entrada al consultar este resultado.
        </p>
        <p :if={@receipt}>
          Condiciones conservadas: {@receipt["fee_version"]} · {@receipt["rules_version"]} · {@receipt[
            "payout_version"
          ]}.
        </p>
        <p :if={@receipt} id="settlement-operation">
          Movimiento de liquidación: {@receipt["operation_id"]}
        </p>
        <.link href={~p"/saldo"}>Ver saldo y movimientos</.link>
        <.link href={~p"/salas"}>Volver a las salas</.link>
      </section>
    </Layouts.app>
    """
  end

  defp status(%{status: "settled"}),
    do: "Partida liquidada una vez. Premio acreditado al saldo de prueba."

  defp status(%{settlement_error: error}) when not is_nil(error),
    do: "Liquidación pendiente de revisión. No se acreditó ningún premio."

  defp status(%{status: "pending_settlement"}), do: "Resultado guardado. Liquidación pendiente."
  defp status(%{status: "running"}), do: "Partida en curso. Todavía no hay liquidación."
  defp status(_), do: "Partida interrumpida. Resolución pendiente."

  defp fee(bps),
    do: "#{div(bps, 100)},#{bps |> rem(100) |> Integer.to_string() |> String.pad_leading(2, "0")}"
end
