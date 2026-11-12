defmodule JuegamuchachonWeb.MatchResultLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Money, Rankings, RateLimit}
  alias Juegamuchachon.Settlements.Standings
  alias JuegamuchachonWeb.GameComponents

  def mount(%{"id" => id}, session, socket) do
    id =
      case Ecto.UUID.cast(id) do
        {:ok, canonical} -> canonical
        _ -> id
      end

    if connected?(socket), do: Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "match:#{id}")

    socket = %{
      socket
      | private:
          Map.merge(socket.private, %{
            result_token: session["user_token"],
            result_owner: socket.assigns.current_scope.user.id,
            result_match_id: id
          })
    }

    {:ok, socket |> assign(result: nil, read_state: :unavailable, match_id: id) |> load()}
  end

  def handle_info(:match_updated, socket), do: {:noreply, load(socket)}
  def handle_info(_, socket), do: {:noreply, socket}

  def handle_event("result_refresh", params, socket) do
    cond do
      params not in [%{}, %{"value" => ""}] ->
        {:noreply, put_flash(socket, :error, "Solicitud de consulta inválida.")}

      RateLimit.allow?({:result_read, socket.private.result_owner}, 60) ->
        {:noreply, load(socket)}

      true ->
        {:noreply, put_flash(socket, :error, "Demasiados intentos. Intenta más tarde.")}
    end
  end

  defp load(socket) do
    case Standings.read(socket.private.result_token, socket.private.result_match_id) do
      {:ok, %{owner_id: owner} = result} when owner == socket.private.result_owner ->
        assign(socket, result: result, read_state: :confirmed)

      {:error, :ineligible} ->
        socket
        |> assign(:result, nil)
        |> put_flash(:error, "Confirma tu acceso para continuar.")
        |> redirect(to: ~p"/users/log-in")

      {:error, :not_found} ->
        socket
        |> assign(:result, nil)
        |> put_flash(:error, "Resultado no disponible.")
        |> redirect(to: ~p"/")

      _ ->
        assign(socket, :read_state, if(socket.assigns.result, do: :stale, else: :unavailable))
    end
  end

  def render(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <JuegamuchachonDesign.Components.Utilities.receipt
        result={%{identity_label: "Condiciones guardadas de esta partida"}}
        id="match-result"
        data-match-id={@match_id}
        data-status={@result && @result.status}
        data-finality={@result && @result.finality}
        data-read-state={@read_state}
      >
        <:reading>
          <p :if={@read_state != :confirmed} id="result-read-error" role="status">
            {if @result,
              do: "Últimos datos confirmados; no pudimos actualizar esta partida.",
              else: "Sin confirmar. No pudimos consultar esta partida."}
          </p>
          <button
            id="result-refresh"
            type="button"
            phx-click="result_refresh"
            class="btn h-auto min-h-11 whitespace-normal"
          >
            {if @read_state == :confirmed, do: "Actualizar resultado", else: "Reintentar esta partida"}
          </button>
          <%= if @result do %>
            <p id="payout-rule">{GameComponents.payout_rule(@result.payout_version)}</p>
            <p id="result-status" role="status">{status(@result)}</p>
            <p id="result-points-status">
              {if @result.points_state == :saved,
                do: "Puntos y puestos guardados. Los puntos no son chapitas.",
                else: "Sin resultado final de puntos ni puestos disponible."}
            </p>
          <% end %>
        </:reading>
        <:participants>
          <%= if @result do %>
            <ul id="result-players" aria-label="Clasificación de participantes" class="utility-list">
              <li
                :for={player <- @result.players}
                data-result-row
                class="min-w-0 rounded-lg border border-base-300 p-4"
              >
                <p class="break-words font-semibold">
                  {player.username}{if player.own, do: " · Tú"}: puesto {player.rank}, puntos {player.score}
                  {if Enum.count(@result.players, &(&1.rank == player.rank)) > 1,
                    do: "· puesto compartido"}
                </p>
                <dl class="utility-facts">
                  <div>
                    <dt>Premio</dt><dd data-prize>{amount(player.prize_minor)}</dd>
                  </div>
                  <div>
                    <dt>Beneficio neto de una partida</dt><dd data-net>{net(player.net_minor)}</dd>
                  </div>
                </dl>
              </li>
            </ul>
          <% else %>
            <p>Clasificación sin confirmar.</p>
          <% end %>
        </:participants>
        <:settlement>
          <%= if @result do %>
            <dl class="utility-facts">
              <div>
                <dt>Entrada comprometida</dt><dd id="match-entry">
                  {Money.format(@result.entry_minor)}
                </dd>
              </div>
              <div>
                <dt>Premio</dt><dd id="match-prize">
                  {if @result.finality == :refunded,
                    do: "No corresponde",
                    else: amount(@result.own && @result.own.prize_minor)}
                </dd>
              </div>
              <div>
                <dt>Beneficio neto de una partida</dt><dd id="match-net">
                  {if @result.finality == :refunded,
                    do: Money.format(0),
                    else: amount(@result.own && @result.own.net_minor)}
                </dd>
              </div>
              <div :if={@result.finality == :refunded}>
                <dt>Reembolso de entrada</dt><dd id="match-refund">
                  {Money.format(@result.refund_minor)}
                </dd>
              </div>
              <div>
                <dt>Bote</dt><dd id="match-pot">{amount(@result.gross_minor)}</dd>
              </div>
              <div>
                <dt>Comisión de la casa sobre el Bote</dt><dd id="match-fee">
                  {fee(@result.fee_basis_points)}% · {amount(@result.fee_minor)}
                </dd>
              </div>
            </dl>
            <p :if={
              @result.finality != :refunded &&
                @result.payout_version not in [
                  "snake-adaptive-v1",
                  "rebulu-adaptive-v1",
                  "bolas-adaptive-v1"
                ]
            }>
              La comisión se calcula una vez sobre el Bote con redondeo hacia abajo a la centésima de chapita. El premio disponible se distribuye según el contrato indicado; las centésimas restantes siguen el orden ascendente del identificador de las cuentas elegibles para ese reparto.
            </p>
            <p
              :if={
                @result.finality != :refunded &&
                  @result.payout_version in [
                    "snake-adaptive-v1",
                    "rebulu-adaptive-v1",
                    "bolas-adaptive-v1"
                  ]
              }
              id="adaptive-result-explanation"
            >
              Las puntuaciones iguales comparten puesto y solo los premios de los puestos ocupados; el siguiente puesto salta ese bloque. Los premios ordinarios usan la precisión guardada: las unidades restantes se asignan por mayor resto y luego por mejor puesto. Las centésimas del empate siguen el orden guardado de participantes, por identificador ascendente, sin cambiar su puesto. La Comisión de la casa se calcula y cobra una sola vez sobre el Bote real; las plazas ausentes no aportan entradas.
            </p>
            <p :if={@result.finality != :refunded}>
              Premio no significa beneficio neto: se resta la Entrada ya comprometida. Un Premio menor que la Entrada es una recuperación parcial con pérdida neta. No se promete rentabilidad ni se vuelve a cobrar la Entrada al consultar este resultado.
            </p>
            <p :if={@result.finality == :refunded}>
              La Entrada se reintegró completa por una interrupción de la plataforma. No hay comisión ni Premio; el beneficio neto es cero. La partida parcial no se reanuda.
            </p>
            <p>
              Condiciones conservadas: {@result.fee_version} · {@result.rules_version} · {@result.payout_version}.
            </p>
            <p class="text-sm">
              Última lectura confirmada: {Calendar.strftime(@result.read_at, "%d/%m/%Y %H:%M:%S")} UTC. Solo participantes de esta partida.
            </p>
          <% else %>
            <p>Entrada y liquidación sin confirmar.</p>
          <% end %>
        </:settlement>
        <:commands>
          <div class="flex flex-wrap gap-4">
            <.link
              :if={@result && Rankings.game(@result.game_key)}
              id="result-ranking"
              href={~p"/ranking?#{%{game: @result.game_key}}"}
            >Ver ranking de ganancias de este juego</.link>
            <.link href={~p"/saldo"}>Ver saldo y movimientos</.link>
            <.link href={~p"/salas"}>Volver a las salas</.link>
          </div>
        </:commands>
      </JuegamuchachonDesign.Components.Utilities.receipt>
    </Layouts.player>
    """
  end

  defp amount(nil), do: "Sin confirmar"
  defp amount(value), do: Money.format(value)
  defp net(nil), do: "Sin confirmar"
  defp net(value) when value < 0, do: "Pérdida neta: #{Money.format(value)}"
  defp net(0), do: "Sin beneficio ni pérdida: #{Money.format(0)}"
  defp net(value), do: "Beneficio neto positivo: #{Money.format(value)}"

  defp status(%{finality: :settled}),
    do: "Partida liquidada una vez. Resultado reflejado en las chapitas de prueba."

  defp status(%{finality: :refunded}),
    do: "Anulada por interrupción de la plataforma. Reembolso completo acreditado una vez."

  defp status(%{finality: :review}),
    do: "Liquidación pendiente de revisión. No hay una liquidación confirmada."

  defp status(%{finality: :pending}), do: "Resultado guardado. Liquidación pendiente."
  defp status(%{finality: :running}), do: "Partida en curso. Todavía no hay liquidación."

  defp fee(bps),
    do: "#{div(bps, 100)},#{bps |> rem(100) |> Integer.to_string() |> String.pad_leading(2, "0")}"
end
