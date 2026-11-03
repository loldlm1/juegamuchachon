defmodule JuegamuchachonWeb.MatchResultLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Settlements, Money, Games}
  alias JuegamuchachonWeb.GameComponents

  def mount(%{"id" => id}, _session, socket) do
    case Settlements.result(socket.assigns.current_scope, id) do
      {:ok, data} ->
        if connected?(socket),
          do: Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "match:#{data.match.id}")

        {:ok,
         socket
         |> assign(:match_id, data.match.id)
         |> assign(data)
         |> assign(:player_names, Games.public_roster(data.match.id))}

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
        <p>Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.</p>
        <p id="payout-rule">
          {GameComponents.payout_rule(@match.contract["payout_version"])}
        </p>
        <ul id="result-players" aria-label="Jugadores">
          <li :for={player <- (@match.outcome || %{})["players"] || []}>
            {@player_names[player["user_id"]] || "Jugador"}: puesto {player["rank"]}, puntos {player[
              "score"
            ]} {if Enum.count(
                     (@match.outcome || %{})["players"] || [],
                     &(&1["rank"] == player["rank"])
                   ) > 1, do: "· puesto compartido", else: ""}
          </li>
        </ul>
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
          <div :if={@match.status == "refunded" && @receipt}>
            <dt>Reembolso de entrada</dt><dd id="match-refund">
              {Money.format(@receipt["refund_minor"])}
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
              {fee(if @match.status == "refunded", do: 0, else: @room.fee_basis_points)}% · {if @receipt,
                do: Money.format(@receipt["fee_minor"]),
                else: "Pendiente"}
            </dd>
          </div>
        </dl>
        <p :if={
          @match.status != "refunded" && @match.contract["payout_version"] != "snake-adaptive-v1"
        }>
          La comisión se calcula una vez sobre el Bote con redondeo hacia abajo a la centésima de chapita. El premio disponible se distribuye según el contrato indicado; las centésimas restantes siguen el orden ascendente del identificador de las cuentas elegibles para ese reparto.
        </p>
        <p
          :if={
            @match.status != "refunded" && @match.contract["payout_version"] == "snake-adaptive-v1"
          }
          id="adaptive-result-explanation"
        >
          Los puntos son masa ganada, no chapitas. Las puntuaciones iguales comparten puesto y solo los premios de los puestos ocupados; el siguiente puesto salta ese bloque. Los premios ordinarios usan la precisión guardada: las unidades restantes se asignan por mayor resto y luego por mejor puesto. Las centésimas del empate siguen el orden guardado de participantes, por identificador ascendente, sin cambiar su puesto. La Comisión de la casa se calcula y cobra una sola vez sobre el Bote real; las plazas ausentes no aportan entradas.
        </p>
        <p :if={@match.status != "refunded"}>
          Premio no significa beneficio neto: se resta la Entrada ya comprometida. No se promete rentabilidad ni se vuelve a cobrar la Entrada al consultar este resultado.
        </p>
        <p :if={@match.status == "refunded"}>
          La Entrada se reintegró completa por una interrupción de la plataforma. No hay comisión ni Premio; el beneficio neto es cero. La comisión cotizada de {fee(
            @room.fee_basis_points
          )}% no se aplica. La partida parcial no se reanuda.
        </p>
        <p :if={@receipt}>
          Condiciones conservadas: {@receipt["fee_version"]} · {@receipt["rules_version"]} · {@receipt[
            "payout_version"
          ]}.
        </p>
        <p :if={@receipt} id="settlement-operation">
          Movimiento de {if @match.status == "refunded", do: "reembolso", else: "liquidación"}: {@receipt[
            "operation_id"
          ]}
        </p>
        <.link href={~p"/saldo"}>Ver saldo y movimientos</.link>
        <.link href={~p"/salas"}>Volver a las salas</.link>
      </section>
    </Layouts.app>
    """
  end

  defp status(%{status: "settled"}),
    do: "Partida liquidada una vez. Resultado reflejado en las chapitas de prueba."

  defp status(%{status: "refunded"}),
    do: "Anulada por interrupción de la plataforma. Reembolso completo acreditado una vez."

  defp status(%{recovery_error: error}) when not is_nil(error),
    do: "Recuperación pendiente de revisión. No se modificó el saldo."

  defp status(%{settlement_error: error}) when not is_nil(error),
    do: "Liquidación pendiente de revisión. No se acreditó ningún premio."

  defp status(%{status: "pending_settlement"}), do: "Resultado guardado. Liquidación pendiente."
  defp status(%{status: "running"}), do: "Partida en curso. Todavía no hay liquidación."
  defp status(_), do: "Partida interrumpida. Resolución pendiente."

  defp fee(bps),
    do: "#{div(bps, 100)},#{bps |> rem(100) |> Integer.to_string() |> String.pad_leading(2, "0")}"
end
