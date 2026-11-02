defmodule JuegamuchachonWeb.RoomsLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Rooms, Money, Accounts}

  def mount(params, session, socket) do
    socket = %{
      socket
      | private:
          Map.merge(socket.private, %{
            room_session_token: session["user_token"],
            room_connection_id: nil,
            room_participation_id: nil
          })
    }

    if connected?(socket) do
      Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "rooms:integration")
      Process.send_after(self(), :room_clock, 1000)
    end

    {:ok,
     socket
     |> assign(:room_id, params["id"])
     |> assign(:operation_id, Ecto.UUID.generate())
     |> assign(:clock_ticks, 0)
     |> assign(:room_connected, false)
     |> load()}
  end

  def handle_info(:rooms_updated, socket), do: {:noreply, load(socket)}

  def handle_info(:room_clock, socket) do
    ticks = socket.assigns.clock_ticks + 1

    socket =
      if rem(ticks, 10) == 0 and socket.private.room_connection_id do
        case Rooms.heartbeat(socket.private.room_session_token, socket.private.room_connection_id) do
          {:ok, _} ->
            socket

          {:error, :ineligible} ->
            redirect_for_account(socket)

          _ ->
            clear_connection(socket) |> load()
        end
      else
        socket
      end

    Process.send_after(self(), :room_clock, 1000)
    {:noreply, socket |> assign(:clock_ticks, ticks) |> update_clock()}
  end

  def handle_event("ready", params, socket) do
    # Phoenix includes an empty native button value in ordinary click metadata.
    params =
      case params do
        %{"ready" => _, "value" => ""} when map_size(params) == 2 -> Map.delete(params, "value")
        other -> other
      end

    result =
      if socket.private.room_connection_id,
        do:
          Rooms.ready(
            socket.private.room_session_token,
            socket.private.room_connection_id,
            params
          ),
        else: {:error, :not_connected}

    case result do
      {:ok, _} ->
        {:noreply, load(socket)}

      {:error, :ineligible} ->
        {:noreply, redirect_for_account(socket)}

      {:error, :rate_limited} ->
        {:noreply, put_flash(socket, :error, "Demasiados intentos. Intenta más tarde.")}

      {:error, _} ->
        {:noreply,
         socket |> put_flash(:error, "Solicitud inválida o participación ya iniciada.") |> load()}
    end
  end

  def handle_event(_, _, socket),
    do:
      {:noreply,
       put_flash(
         socket,
         :error,
         "Solicitud inválida. El cliente no decide resultados ni premios."
       )}

  defp clear_connection(socket) do
    %{
      socket
      | private: Map.merge(socket.private, %{room_connection_id: nil, room_participation_id: nil})
    }
    |> assign(:room_connected, false)
  end

  defp load(socket) do
    result =
      if socket.assigns.room_id,
        do: Rooms.quote(socket.assigns.current_scope, socket.assigns.room_id),
        else: Rooms.lobby(socket.assigns.current_scope)

    case result do
      {:ok, data} -> socket |> assign(data) |> attach_connection() |> update_clock()
      {:error, _} -> socket |> put_flash(:error, "Sala no disponible.") |> redirect(to: ~p"/")
    end
  end

  defp attach_connection(socket) do
    p = socket.assigns.participation

    cond do
      is_nil(socket.assigns.room_id) or not connected?(socket) ->
        socket

      is_nil(p) ->
        clear_connection(socket)

      p.status not in ["waiting", "running"] ->
        clear_connection(socket)

      socket.private.room_participation_id == p.id and socket.private.room_connection_id != nil ->
        socket

      true ->
        case Rooms.connect(socket.private.room_session_token, socket.assigns.room_id) do
          {:ok, %{connection: connection, participation: current}} ->
            socket = %{
              socket
              | private:
                  Map.merge(socket.private, %{
                    room_connection_id: connection.id,
                    room_participation_id: current.id
                  })
            }

            {:ok, data} = Rooms.quote(socket.assigns.current_scope, socket.assigns.room_id)
            socket |> assign(data) |> assign(:room_connected, true)

          {:error, :ineligible} ->
            redirect_for_account(socket)

          _ ->
            clear_connection(socket)
        end
    end
  end

  defp redirect_for_account(socket) do
    case Accounts.get_user_by_session_token(socket.private.room_session_token) do
      {%Accounts.User{username: nil}, _} ->
        socket
        |> put_flash(:error, "Elige tu nombre de usuario para competir.")
        |> redirect(to: ~p"/users/username")

      _ ->
        socket
        |> put_flash(:error, "Confirma tu acceso para continuar.")
        |> redirect(to: ~p"/users/log-in")
    end
  end

  defp update_clock(socket) do
    deadline = socket.assigns.room_id && socket.assigns.room.countdown_deadline

    assign(
      socket,
      :seconds_remaining,
      if(deadline, do: max(DateTime.diff(deadline, Juegamuchachon.Clock.utc_now()), 0), else: 0)
    )
  end

  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section class="space-y-5">
        <h1 class="text-3xl font-bold">Salas de integración</h1>
        <p>
          Prueba interna de admisión e inicio. El Juego público continúa no disponible.
        </p>
        <p>
          Solo chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje. Sin espectadores, cola automática ni bots de plataforma.
        </p>
        <p id="competition-status" role="status">
          {if @availability.competition_enabled,
            do: "Competición habilitada para nuevas entradas.",
            else: "Competición deshabilitada para nuevas entradas."}
        </p>
        <p :if={@availability.draining} id="room-draining">
          Mantenimiento: las partidas en curso continúan hasta su liquidación bajo sus condiciones conservadas.
        </p>
        <p :if={@availability.running_count > @availability.max_active_rooms}>
          Reducción de capacidad en curso; no se crearán nuevas salas hasta respetar el límite.
        </p>
        <p>
          {if @availability.practice_enabled,
            do: "Práctica habilitada para nuevas solicitudes.",
            else: "Práctica deshabilitada para nuevas solicitudes."}
        </p>
        <p :if={@room_id && @room.status == "cancelled"} id="room-cancelled">
          Sala cancelada. Las reservas de entrada de esta sala se liberaron sin comisión; otras operaciones reservadas conservan su estado.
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
            La primera conexión debe llegar en 30 segundos; si no llega, se liberan plaza y saldo. Antes del inicio, perder la última conexión de tu cuenta libera la reserva. Cerrar una pestaña no la libera si otra sigue conectada.
          </p>
          <p>
            Después del inicio, desconectarte no libera una entrada ya comprometida ni abre una plaza de reemplazo.
          </p>
          <p>
            Inicio autorizado: 180 segundos desde al menos dos conectados; antes si todos están listos o se llena la sala. Nuevas entradas no extienden el plazo; bajar de dos lo reinicia. Estar listo no es necesario al vencer el plazo.
          </p>
          <p>
            Reservar autoriza el compromiso posterior de la entrada bajo estas condiciones. Esta prueba permite reservar, marcar Listo e iniciar la Partida; el juego público sigue no disponible.
          </p>
          <p>Participantes conectados: {@connected_count}. Listos: {@ready_count}.</p>
          <p
            :if={@room.status == "waiting" and @room.countdown_deadline}
            id="room-countdown"
            role="status"
          >
            Comienzo en {@seconds_remaining} segundos. Listo adelanta el inicio; no es un nuevo consentimiento de pago.
          </p>
          <p :if={@room.status == "waiting" and !@room.countdown_deadline}>
            Esperando al menos dos participantes conectados.
          </p>
          <div :if={@participation && @participation.status == "waiting"}>
            <p id="room-ready-status">
              {if @participation.ready, do: "Listo", else: "Sin marcar Listo"}
            </p>
            <button
              id="room-ready"
              class="btn"
              phx-click="ready"
              phx-value-ready={if @participation.ready, do: "false", else: "true"}
              disabled={!@room_connected}
            >{if @participation.ready, do: "Quitar Listo", else: "Marcar Listo"}</button>
          </div>
          <div :if={@room.status == "running"} id="match-started" role="status">
            <h3 class="font-bold">Partida iniciada</h3>
            <p>
              Entradas comprometidas una vez. El plantel está cerrado, sin nuevas entradas ni reemplazos.
            </p>
            <p id="match-roster-size">Participantes fijados: {@roster_size}</p>
            <.link
              :if={@participation && @participation.match_id}
              id="open-game"
              href={~p"/partidas/#{@participation.match_id}"}
            >Abrir Partida de integración</.link>
          </div>
          <div
            :if={@room.status == "finished" && @participation && @participation.match_id}
            id="match-finished"
          >
            <h3>
              {if @participation.status == "refunded",
                do: "Partida anulada. Reembolso completado.",
                else: "Partida liquidada"}
            </h3>
            <.link href={~p"/partidas/#{@participation.match_id}/resultado"}>Ver Premio y beneficio neto</.link>
          </div>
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
  defp phase("cancelled"), do: "Cancelada"
  defp phase("finished"), do: "Finalizada"
  defp phase("running"), do: "En curso; no admite nuevas entradas"
  defp phase(_), do: "No disponible"

  defp fee(basis),
    do: "#{div(basis, 100)},#{String.pad_leading(Integer.to_string(rem(basis, 100)), 2, "0")}"
end
