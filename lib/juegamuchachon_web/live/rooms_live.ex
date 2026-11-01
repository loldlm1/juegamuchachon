defmodule JuegamuchachonWeb.RoomsLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Rooms, Money}

  def mount(params, _session, socket) do
    if connected?(socket),
      do: Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "rooms:integration")

    {:ok,
     socket
     |> assign(:room_id, params["id"])
     |> assign(:operation_id, Ecto.UUID.generate())
     |> load()}
  end

  def handle_info(:rooms_updated, socket), do: {:noreply, load(socket)}

  def handle_event(_, _, socket),
    do:
      {:noreply,
       put_flash(
         socket,
         :error,
         "Solicitud inválida. El cliente no decide resultados ni premios."
       )}

  defp load(socket) do
    result =
      if socket.assigns.room_id,
        do: Rooms.quote(socket.assigns.current_scope, socket.assigns.room_id),
        else: Rooms.lobby(socket.assigns.current_scope)

    case result do
      {:ok, data} -> assign(socket, data)
      {:error, _} -> socket |> put_flash(:error, "Sala no disponible.") |> redirect(to: ~p"/")
    end
  end

  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section class="space-y-5">
        <h1 class="text-3xl font-bold">Salas de integración</h1>
        <p>
          Prueba interna de admisión. El Juego público continúa no disponible; aquí todavía no se inician partidas.
        </p>
        <p>
          Solo Saldo de prueba gratuito y sin valor monetario. Sin espectadores, cola automática ni bots de plataforma.
        </p>
        <dl class="grid grid-cols-2 gap-4">
          <div>
            <dt>Disponible</dt><dd id="room-available">{Money.format(@wallet.available_minor)}</dd>
          </div>
          <div>
            <dt>Reservado</dt><dd id="room-reserved">{Money.format(@wallet.reserved_minor)}</dd>
          </div>
        </dl>
        <.link navigate={~p"/saldo"}>Consultar saldo</.link>
        <p :if={@current_participation}>
          Ya tienes una participación competitiva activa.
          <.link navigate={~p"/salas/#{@current_participation.room_id}"}>Consultar tu participación</.link>
        </p>
        <div :if={!@room_id}>
          <p :if={@rooms == []}>
            No hay salas disponibles. Elige manualmente cuando se publique una oferta de prueba.
          </p>
          <article :for={item <- @rooms} id={"room-#{item.room.id}"} class="card bg-base-200 p-5 mb-4">
            <h2 class="font-bold">Sala · {item.room.id}</h2>
            <p>Ocupación: {item.occupancy}/{item.room.max_players} · {phase(item.room.status)}</p>
            <p :if={item.occupancy >= item.room.max_players}>Sala llena</p>
            <p>Entrada: {Money.format(item.room.entry_minor)}</p>
            <.link navigate={~p"/salas/#{item.room.id}"}>Ver condiciones antes de entrar</.link>
          </article>
        </div>
        <div :if={@room_id} class="space-y-4">
          <h2 class="text-xl font-bold">Condiciones de la sala</h2>
          <p>Ocupación: {@occupancy}/{@room.max_players} · {phase(@room.status)}</p>
          <p>
            Entrada: <strong>{Money.format(@room.entry_minor)}</strong>. Se reserva junto con tu plaza.
          </p>
          <p>Participantes: mínimo {@room.min_players}, máximo {@room.max_players}.</p>
          <p>
            Comisión de prueba: {fee(@room.fee_basis_points)}% del bote si se liquida; versión {@room.fee_version}. La reserva se libera sin comisión antes del inicio.
          </p>
          <p>Reglas: {@room.rules_version}. Oferta fija para esta sala.</p>
          <p>
            Inicio autorizado: 180 segundos desde al menos dos conectados; antes si todos están listos o se llena la sala. Nuevas entradas no extienden el plazo; bajar de dos lo reinicia. Estar listo no es necesario al vencer el plazo.
          </p>
          <p>
            Reservar autoriza el compromiso posterior de la entrada bajo estas condiciones. Esta prueba solo permite reservar y salir.
          </p>
          <.form
            :if={!@participation}
            for={%{}}
            as={:join}
            action={~p"/salas/#{@room.id}/entrar"}
            id="room-join-form"
          >
            <input type="hidden" name="join[operation_id]" value={@operation_id} />
            <input type="hidden" name="join[quote_id]" value={@quote_id} />
            <button
              class="btn btn-primary"
              disabled={
                @room.status != "waiting" or @occupancy >= @room.max_players or
                  @current_participation != nil
              }
            >Reservar entrada y plaza</button>
          </.form>
          <.form
            :if={@participation && @participation.status == "waiting"}
            for={%{}}
            as={:leave}
            action={~p"/salas/#{@room.id}/salir"}
            id="room-leave-form"
          >
            <input type="hidden" name="leave[operation_id]" value={@operation_id} />
            <button class="btn">Salir y liberar reserva</button>
          </.form>
          <.link navigate={~p"/salas"}>Volver al lobby</.link>
        </div>
      </section>
    </Layouts.app>
    """
  end

  defp phase("waiting"), do: "En espera"
  defp phase("running"), do: "En curso; no admite nuevas entradas"
  defp phase(_), do: "No disponible"

  defp fee(basis),
    do: "#{div(basis, 100)},#{String.pad_leading(Integer.to_string(rem(basis, 100)), 2, "0")}"
end
