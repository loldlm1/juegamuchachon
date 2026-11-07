defmodule JuegamuchachonWeb.RankingLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Money, Rankings}

  def handle_params(params, _uri, socket) do
    period = Rankings.period(params["period"])
    day = if period != :historical, do: Rankings.anchor(params["day"])

    same_scope =
      socket.assigns[:period] == period and
        (period == :historical or (not is_nil(day) and socket.assigns[:selection_day] == day))

    {:noreply,
     socket
     |> assign(:period, period)
     |> assign(:selection_day, day)
     |> assign(:read_state, if(same_scope, do: socket.assigns[:read_state], else: nil))
     |> assign(:result, if(same_scope, do: socket.assigns[:result], else: nil))
     |> read()}
  end

  def handle_event("refresh", _, socket), do: {:noreply, read(socket)}

  defp read(socket) do
    case Rankings.read(
           socket.assigns.period,
           socket.assigns.current_scope,
           socket.assigns.selection_day
         ) do
      {:ok, result} ->
        recovered = socket.assigns[:read_state] in [:stale, :unavailable]

        assign(socket,
          result: result,
          selection_day: if(result.period != :historical, do: result.first_day),
          read_state: if(recovered, do: :recovered, else: :complete)
        )

      {:error, :unavailable} ->
        assign(socket, :read_state, if(socket.assigns.result, do: :stale, else: :unavailable))
    end
  end

  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section
        id="ranking"
        data-game="snake-primitive"
        data-period={@period}
        data-state={@read_state}
        class="space-y-6"
      >
        <h1 class="text-3xl font-bold">Ranking de Culebreo</h1>
        <p>Beneficio neto acumulado: Premio menos Entrada de partidas elegibles liquidadas.</p>
        <p id="ranking-provenance">
          Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje. No son Bs reales.
        </p>
        <nav aria-label="Período del ranking" class="flex flex-wrap gap-3">
          <.link
            id="ranking-daily"
            patch={~p"/ranking?period=daily"}
            class="btn"
            aria-current={if (@period == :daily and @result) && is_nil(@result.next_day), do: "page"}
          >Hoy</.link>
          <.link
            id="ranking-weekly"
            patch={~p"/ranking"}
            class="btn"
            aria-current={if (@period == :weekly and @result) && is_nil(@result.next_day), do: "page"}
          >Esta semana</.link>
          <.link
            id="ranking-historical"
            patch={~p"/ranking?period=historical"}
            class="btn"
            aria-current={if @period == :historical, do: "page"}
          >Histórico</.link>
        </nav>
        <button id="ranking-refresh" class="btn" phx-click="refresh" phx-disable-with="Consultando…">
          {if @read_state in [:stale, :unavailable],
            do: "Volver a intentar",
            else: "Actualizar ranking"}
        </button>
        <p :if={@read_state == :unavailable} id="ranking-unavailable" role="status">
          Resumen no disponible. Vuelve a intentarlo.
        </p>
        <p :if={@read_state == :stale} id="ranking-stale" role="status">
          No se pudo actualizar. Conservamos la última lectura completa de esta selección; puede haber cambiado.
        </p>
        <p :if={@read_state == :recovered} id="ranking-recovered" role="status">
          Ranking actualizado. La lectura vuelve a estar disponible.
        </p>
        <%= if @result do %>
          <p :if={@period != :historical} id="ranking-period">
            {date(@result.first_day)}<span :if={@period == :weekly}> al {date(@result.last_day)}</span>
            · Hora de Caracas (America/Caracas). La semana empieza el lunes.
          </p>
          <p id="ranking-history">
            <%= if @result.history_starts_at do %>
              Historial elegible disponible: {date(@result.history_first_day)} al {date(
                @result.history_last_day
              )},
              por fecha de finalización en Caracas. No acredita una historia completa anterior.
            <% else %>
              No hay historial elegible disponible en esta lectura.
            <% end %>
          </p>
          <nav
            :if={@period != :historical}
            aria-label="Recorrer períodos disponibles"
            class="flex flex-wrap gap-3"
          >
            <.link
              :if={@result.previous_day}
              id="ranking-previous"
              patch={~p"/ranking?#{%{period: @period, day: Date.to_iso8601(@result.previous_day)}}"}
              class="btn"
            >Período anterior</.link>
            <.link
              :if={@result.next_day}
              id="ranking-next"
              patch={~p"/ranking?#{%{period: @period, day: Date.to_iso8601(@result.next_day)}}"}
              class="btn"
            >Período siguiente</.link>
          </nav>
          <p id="ranking-freshness">
            Última lectura completa: {timestamp(@result.read_at)} UTC. Resultados liquidados hasta {timestamp(
              @result.cutoff
            )} UTC, visibles en esa lectura.
          </p>
          <p id="ranking-counts">
            {@result.positive_count} de {@result.eligible_count} · Cuentas con beneficio positivo. Son cuentas, no personas únicas ni probabilidades.
          </p>
          <p>
            Solo aparecen beneficios acumulados positivos tras sumar ganancias y pérdidas. Los empates comparten puesto. El premio ya refleja la comisión.
          </p>
          <p>
            Las partidas cuentan por su fecha de finalización. Una liquidación posterior o una corrección puede cambiar un período anterior.
          </p>
          <p :if={@result.top == []} id="ranking-empty" role="status">
            {if @result.eligible_count == 0,
              do: "No hay partidas elegibles liquidadas en este período.",
              else: "No hay cuentas con beneficio positivo en este período."}
          </p>
          <div :if={@result.top != []} class="overflow-x-auto">
            <table id="ranking-top" class="table w-full table-fixed">
              <caption class="text-left font-semibold">
                Los diez primeros con beneficio positivo
              </caption>
              <thead class="whitespace-normal">
                <tr>
                  <th scope="col" class="w-20">Puesto</th><th scope="col">Usuario</th><th scope="col">
                    Beneficio neto
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr :for={entry <- @result.top}>
                  <td>{entry.position}</td><td class="break-all">{entry.username}</td><td class="break-words">
                    {Money.format(entry.net_minor)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <%= if @current_scope do %>
            <%= if Juegamuchachon.Accounts.User.username_complete?(@current_scope.user) do %>
              <section :if={@result.own} id="ranking-own" class="rounded-box bg-base-200 p-4">
                <h2 class="font-semibold">Tu resultado</h2>
                <p :if={@result.own.state == :positive}>
                  Puesto {@result.own.position} · Beneficio neto positivo
                </p>
                <p :if={@result.own.outside_leaders}>Fuera de los diez primeros</p>
                <p :if={@result.own.state == :zero}>Sin beneficio ni pérdida</p>
                <p :if={@result.own.state == :loss}>Pérdida neta acumulada</p>
                <p>{@result.own.username} · {Money.format(@result.own.net_minor)}</p>
              </section>
              <p :if={!@result.own} id="ranking-own-empty">
                Aún no tienes partidas elegibles liquidadas en este período.
              </p>
            <% else %>
              <p id="ranking-complete-username">
                Para aparecer en el ranking, <.link href={~p"/users/username"} class="link">elige tu nombre de usuario</.link>.
              </p>
            <% end %>
          <% end %>
        <% end %>
      </section>
    </Layouts.app>
    """
  end

  defp date(date), do: Calendar.strftime(date, "%d/%m/%Y")
  defp timestamp(time), do: Calendar.strftime(time, "%d/%m/%Y %H:%M:%S")
end
