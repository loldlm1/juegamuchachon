defmodule JuegamuchachonWeb.RankingLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Money, Rankings}

  def handle_params(params, _uri, socket) do
    period = Rankings.period(params["period"])

    {:noreply,
     socket
     |> assign(:period, period)
     |> assign(Rankings.standings(period, socket.assigns.current_scope))}
  end

  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section id="ranking" data-period={@period} class="space-y-6">
        <h1 class="text-3xl font-bold">Ranking de ganancias</h1>
        <p>Beneficio neto acumulado: Premio menos Entrada de partidas liquidadas.</p>
        <p>Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.</p>
        <nav aria-label="Período del ranking" class="flex gap-3">
          <.link
            id="ranking-daily"
            patch={~p"/ranking"}
            class="btn"
            aria-current={if @period == :daily, do: "page"}
          >Hoy</.link>
          <.link
            id="ranking-weekly"
            patch={~p"/ranking?period=weekly"}
            class="btn"
            aria-current={if @period == :weekly, do: "page"}
          >Esta semana</.link>
        </nav>
        <p id="ranking-period">
          {date(@first_day)}<span :if={@period == :weekly}> al {date(@last_day)}</span>
          · Hora de Caracas (America/Caracas). La semana empieza el lunes.
        </p>
        <p>
          Las partidas cuentan por su fecha de finalización una vez liquidadas. Los empates comparten puesto.
        </p>
        <p :if={@top == []} id="ranking-empty" role="status">
          Todavía no hay partidas liquidadas en este período.
        </p>
        <div :if={@top != []} class="overflow-x-auto">
          <table id="ranking-top" class="table w-full">
            <caption class="text-left font-semibold">Los diez primeros</caption>
            <thead>
              <tr>
                <th scope="col">Puesto</th><th scope="col">Usuario</th><th scope="col">
                  Beneficio neto
                </th>
              </tr>
            </thead>
            <tbody>
              <tr :for={entry <- @top}>
                <td>{entry.position}</td><td>{entry.username}</td><td>
                  {Money.format(entry.net_minor)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <%= if @current_scope do %>
          <%= if Juegamuchachon.Accounts.User.username_complete?(@current_scope.user) do %>
            <section :if={@own} id="ranking-own" class="rounded-box bg-base-200 p-4">
              <h2 class="font-semibold">Tu posición</h2>
              <p>Puesto {@own.position} · {@own.username} · {Money.format(@own.net_minor)}</p>
            </section>
            <p :if={!@own} id="ranking-own-empty">
              Aún no tienes partidas liquidadas en este período.
            </p>
          <% else %>
            <p id="ranking-complete-username">
              Para aparecer en el ranking, <.link href={~p"/users/username"} class="link">elige tu nombre de usuario</.link>.
            </p>
          <% end %>
        <% end %>
      </section>
    </Layouts.app>
    """
  end

  defp date(date), do: Calendar.strftime(date, "%d/%m/%Y")
end
