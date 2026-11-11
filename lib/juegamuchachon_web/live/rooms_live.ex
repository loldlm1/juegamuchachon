defmodule JuegamuchachonWeb.RoomsLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Rooms, Money, Accounts}
  alias Juegamuchachon.Games.Contracts
  alias JuegamuchachonWeb.GameComponents

  def mount(params, session, socket) do
    socket = %{
      socket
      | private:
          Map.merge(socket.private, %{
            room_session_token: session["user_token"],
            room_connection_id: nil,
            room_participation_id: nil,
            room_mount_participation_id: :unloaded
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
     |> assign(:room_read_state, :loading)
     |> load(true)}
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
            clear_connection(socket) |> load(true)
        end
      else
        socket
      end

    Process.send_after(self(), :room_clock, 1000)
    {:noreply, socket |> assign(:clock_ticks, ticks) |> update_clock()}
  end

  def handle_event("refresh_roster", params, socket)
      when params == %{} or params == %{"value" => ""} do
    if Juegamuchachon.RateLimit.allow?({:room_read, socket.assigns.current_scope.user.id}, 60),
      do: {:noreply, load(socket)},
      else: {:noreply, put_flash(socket, :error, "Demasiados intentos. Intenta más tarde.")}
  end

  def handle_event("ready", _params, %{assigns: %{room: %{game_key: "snake-primitive"}}} = socket) do
    {:noreply, put_flash(socket, :error, "Culebreo no disponible. No se inició una partida.")}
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

  defp load(socket, connect? \\ false) do
    result =
      if socket.assigns.room_id,
        do:
          Rooms.snapshot(
            socket.private.room_session_token,
            socket.assigns.room_id,
            if(socket.private.room_mount_participation_id == :unloaded,
              do: :any,
              else: socket.private.room_mount_participation_id
            )
          ),
        else: Rooms.lobby(socket.assigns.current_scope)

    case result do
      {:ok, data} ->
        # A reservation POST broadcasts before redirecting the browser. Its old
        # preview must not acquire a lease that its imminent unload will release.
        # Only a view mounted with this server-read participation may connect.
        socket =
          if socket.private.room_mount_participation_id == :unloaded,
            do:
              put_in(
                socket.private.room_mount_participation_id,
                case Map.get(data, :participation) do
                  %{id: id} -> id
                  _ -> nil
                end
              ),
            else: socket

        preview_view =
          case Map.get(data, :room) do
            %{game_key: "snake-primitive"} ->
              true

            nil ->
              Juegamuchachon.Games.SnakePreview.enabled?() and
                not Juegamuchachon.Games.InternalFixture.enabled?() and
                not Juegamuchachon.Games.Rebulu.enabled?() and
                not Juegamuchachon.Games.Bolas.enabled?()

            _ ->
              false
          end

        socket
        |> assign(data)
        |> assign(
          :room_read_state,
          if(socket.assigns.room_read_state in [:stale, :unavailable],
            do: :recovered,
            else: :fresh
          )
        )
        |> assign(:snake_preview_view, preview_view)
        |> then(fn current -> if connect?, do: attach_connection(current), else: current end)
        |> assign_contract()
        |> update_clock()

      {:error, :ineligible} ->
        redirect_for_account(socket)

      {:error, reason} when reason in [:temporarily_unavailable, :invalid_state] ->
        assign(
          socket,
          :room_read_state,
          if(Map.has_key?(socket.assigns, :room), do: :stale, else: :unavailable)
        )

      {:error, _} ->
        socket |> put_flash(:error, "Sala no disponible.") |> redirect(to: ~p"/")
    end
  end

  defp assign_contract(%{assigns: %{room_id: nil}} = socket), do: socket

  defp assign_contract(socket) do
    contract =
      case socket.assigns.match do
        %{contract: contract} when is_map(contract) ->
          if Contracts.valid?(contract, socket.assigns.room), do: contract

        _ ->
          case Contracts.freeze(socket.assigns.room) do
            {:ok, contract} -> contract
            _ -> nil
          end
      end

    assign(socket, :game_contract, contract)
  end

  defp attach_connection(socket) do
    p = socket.assigns.participation

    cond do
      match?(%{game_key: "snake-primitive"}, socket.assigns[:room]) ->
        clear_connection(socket)

      is_nil(socket.assigns.room_id) or not connected?(socket) ->
        socket

      is_nil(p) ->
        clear_connection(socket)

      p.id != socket.private.room_mount_participation_id ->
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

            socket |> assign(:room_connected, true) |> load()

          {:error, :ineligible} ->
            redirect_for_account(socket)

          {:error, :not_participant} ->
            clear_connection(socket) |> load()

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
    deadline =
      socket.assigns.room_id && socket.assigns[:room] && socket.assigns.room.countdown_deadline

    assign(
      socket,
      :seconds_remaining,
      if(deadline, do: max(DateTime.diff(deadline, Juegamuchachon.Clock.utc_now()), 0), else: 0)
    )
  end

  def render(assigns) do
    release =
      case assigns[:room] do
        %{game_key: key, game_release: value}
        when key in ["snake-primitive", "rebulu", "que-bolas"] ->
          value

        _ ->
          nil
      end

    assigns =
      assigns
      |> assign(:bolas_view, match?(%{game_key: "que-bolas"}, assigns[:room]))
      |> assign(:display_release, release)
      |> assign(
        :rebulu_view,
        match?(%{game_key: "rebulu"}, assigns[:room]) or
          (is_nil(assigns[:room]) and Juegamuchachon.Games.Rebulu.enabled?() and
             not Juegamuchachon.Games.Bolas.enabled?())
      )

    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section :if={@room_read_state == :unavailable} class="space-y-4">
        <h1 class="text-3xl font-bold">Sala sin confirmar</h1>
        <p role="status">
          No pudimos consultar la sala. No podemos confirmar nombres, plazas ni importes. El error no libera ni compromete una entrada.
        </p>
        <button class="btn min-h-11" phx-click="refresh_roster">Reintentar consulta</button>
        <.link navigate={~p"/salas"}>Volver a las salas</.link>
      </section>
      <section :if={@room_read_state != :unavailable} class="space-y-5">
        <h1 class="text-3xl font-bold">
          {if @snake_preview_view,
            do: "Culebreo · En proyecto",
            else:
              if(@bolas_view,
                do: "Salas de ¡Qué Bolas!",
                else: if(@rebulu_view, do: "Salas de Rebulú", else: "Salas de juegos")
              )}
        </h1>
        <p>
          {if @snake_preview_view,
            do:
              "Culebreo no está disponible. Las condiciones y los resultados anteriores se conservan.",
            else:
              if(@rebulu_view,
                do:
                  "Rebulú: partidas de tres minutos con tableros privados. Revisa las condiciones antes de reservar tu Entrada.",
                else:
                  "Partidas de tres minutos con tableros privados. Elige una sala y revisa sus condiciones antes de entrar."
              )}
        </p>
        <p>
          Solo chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje. Compites con otros jugadores, sin bots.
        </p>
        <p id="competition-status" role="status">
          {cond do
            @snake_preview_view ->
              "Competición no disponible. Culebreo está en proyecto."

            !@availability.competition_enabled ->
              "Competición deshabilitada para nuevas entradas."

            true ->
              "Competición habilitada para nuevas entradas."
          end}
        </p>
        <p :if={@availability.draining} id="room-draining">
          Mantenimiento: las partidas en curso continúan hasta su liquidación bajo sus condiciones conservadas.
        </p>
        <p :if={@availability.running_count > @availability.max_active_rooms}>
          Reducción de capacidad en curso; no se crearán nuevas salas hasta respetar el límite.
        </p>
        <p id="practice-status" role="status">
          {cond do
            @snake_preview_view -> "Práctica no disponible. Culebreo está en proyecto."
            @availability.practice_enabled -> "Práctica habilitada para nuevas solicitudes."
            true -> "Práctica deshabilitada para nuevas solicitudes."
          end}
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
            No hay salas disponibles ahora. Vuelve al catálogo o consulta más tarde.
          </p>
          <article :for={item <- @rooms} id={"room-#{item.room.id}"} class="card bg-base-200 p-5 mb-4">
            <h2 class="font-bold">{game_title(item.room.game_key)} · {item.room.game_release}</h2>
            <p>Sala · {item.room.id}</p>
            <p>Ocupación: {item.occupancy}/{item.room.max_players} · {phase(item.room.status)}</p>
            <p :if={item.occupancy >= item.room.max_players}>Sala llena</p>
            <p>Entrada: {Money.format(item.room.entry_minor)}</p>
            <.link navigate={~p"/salas/#{item.room.id}"}>Ver condiciones antes de entrar</.link>
          </article>
        </div>
        <div :if={@room_id} class="space-y-4">
          <p id="room-roster-read" role="status">
            {cond do
              @room_read_state == :stale ->
                "No pudimos actualizar tu sala. Última vista confirmada; nombres y conteos pueden haber cambiado. El error no libera ni compromete una entrada."

              @roster_access == :obsolete ->
                "Tu participación cambió. Esta vista no confirma una plaza; vuelve a abrir tu participación actual."

              @roster_access == :expired ->
                "La reserva ya no tiene una conexión vigente. Consulta tu participación antes de continuar."

              @room_read_state == :recovered ->
                "Sala actualizada. Consulta recuperada."

              true ->
                "Sala actualizada."
            end}
          </p>
          <p
            id="room-roster-offline"
            role="status"
            hidden
            phx-disconnected={
              JS.show(to: "#room-roster-offline")
              |> JS.remove_attribute("hidden", to: "#room-roster-offline")
              |> JS.hide(to: "#room-roster-read")
            }
            phx-connected={
              JS.hide(to: "#room-roster-offline")
              |> JS.set_attribute({"hidden", ""}, to: "#room-roster-offline")
              |> JS.show(to: "#room-roster-read")
            }
          >
            Conexión interrumpida. Última vista confirmada; nombres y conteos pueden haber cambiado. Intentando reconectar.
          </p>
          <button id="room-refresh" class="btn min-h-11" phx-click="refresh_roster">Actualizar sala</button>
          <div id="room-conditions" class="space-y-3">
            <h2 class="text-xl font-bold">Condiciones de la sala</h2>
            <p>{game_title(@room.game_key)} · {@display_release}</p>
            <p>Ocupación: {@occupancy}/{@room.max_players} · {phase(@room.status)}</p>
            <p>
              Entrada: <strong>{Money.format(@room.entry_minor)}</strong>. Se reserva junto con tu plaza.
            </p>
            <p>Participantes: mínimo {@room.min_players}, máximo {@room.max_players}.</p>
            <p>
              Comisión de prueba: {fee(@room.fee_basis_points)}% del bote al repartir los premios. La reserva se libera sin comisión antes del inicio. Una partida anulada devuelve la entrada completa, sin comisión.
            </p>
            <GameComponents.instructions
              :if={@game_contract}
              contract={@game_contract}
              roster_count={if @room.status == "running", do: @roster_size, else: nil}
            />
            <p :if={!@game_contract}>
              Estas condiciones no permiten iniciar el ejemplo. No se admiten nuevas entradas.
            </p>
            <p :if={
              @game_contract &&
                @game_contract["payout_version"] not in [
                  "snake-adaptive-v1",
                  "rebulu-adaptive-v1",
                  "bolas-adaptive-v1"
                ]
            }>
              La comisión se calcula una vez sobre el bote, redondeada hacia abajo a la centésima de chapita. Las centésimas restantes del premio se asignan entre quienes reciben el reparto por número de cuenta, de menor a mayor.
            </p>
            <p>
              La primera conexión debe llegar en 30 segundos; si no llega, se liberan plaza y saldo. Antes del inicio, perder la última conexión de tu cuenta libera la reserva. Cerrar una pestaña no la libera si otra sigue conectada.
            </p>
            <p>
              Después del inicio, desconectarte no libera una entrada ya comprometida ni abre una plaza de reemplazo.
            </p>
            <p>
              La partida comienza en {@room.start_after_seconds} segundos desde que hay al menos {@room.min_players} participantes conectados; antes si todos están listos o se llena la sala. Nuevas entradas no extienden el plazo; bajar del mínimo lo reinicia. Estar listo no es necesario al vencer el plazo.
            </p>
            <p>
              Reservar autoriza el cobro de la entrada al comenzar bajo estas condiciones. Se cobran chapitas de prueba una sola vez; recibir un premio no significa obtener beneficio neto.
            </p>
          </div>
          <section
            :if={@roster}
            id="room-roster"
            data-phase={@roster.phase}
            data-scope={@roster.scope}
            data-revision={@roster.revision}
            class="space-y-3"
          >
            <h2 class="text-xl font-bold">
              {if @roster.phase == "waiting",
                do: "Quiénes están en la sala",
                else: "Plantel cerrado de la partida"}
            </h2>
            <p :if={@room_read_state == :stale}>Nombres de la última vista confirmada.</p>
            <ul class="space-y-2">
              <li :for={row <- @roster.rows} id={"room-member-#{row.row_key}"} class="break-words">
                {row.name}{if row.is_self, do: " · Tú"} · {if row.connected,
                  do: "Conectado",
                  else: if(@roster.phase == "waiting", do: "Esperando conexión", else: "Desconectado")}{if @roster.phase ==
                                                                                                             "waiting",
                                                                                                           do:
                                                                                                             if(
                                                                                                               row.ready,
                                                                                                               do:
                                                                                                                 " · Listo",
                                                                                                               else:
                                                                                                                 " · Sin marcar Listo"
                                                                                                             )}
              </li>
            </ul>
          </section>
          <p>
            Participantes conectados: {@connected_count}.
            <span :if={@room.status == "waiting"}>Listos: {@ready_count}.</span>
          </p>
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
          <div :if={
            @participation && @participation.status == "waiting" && @roster_access == :admitted
          }>
            <p id="room-ready-status">
              {if @participation.ready, do: "Listo", else: "Sin marcar Listo"}
            </p>
            <button
              id="room-ready"
              class="btn min-h-11"
              phx-click="ready"
              phx-value-ready={if @participation.ready, do: "false", else: "true"}
              disabled={@snake_preview_view or !@room_connected or @room_read_state == :stale}
            >{if @participation.ready, do: "Quitar Listo", else: "Marcar Listo"}</button>
            <.link
              :if={!@room_connected}
              class="inline-flex min-h-11 items-center underline"
              href={~p"/salas/#{@room.id}"}
            >Conectar mi participación</.link>
          </div>
          <div :if={@room.status == "running"} id="match-started" role="status">
            <h3 class="font-bold">Partida iniciada</h3>
            <p>
              Entradas comprometidas una vez. El plantel está cerrado, sin nuevas entradas ni reemplazos.
            </p>
            <p id="match-roster-size">Participantes fijados: {@roster_size}</p>
            <.link
              :if={!@snake_preview_view && @participation && @participation.match_id}
              id="open-game"
              href={~p"/partidas/#{@participation.match_id}"}
            >Abrir partida</.link>
            <.link
              :if={@snake_preview_view && @participation && @participation.match_id}
              id="retired-match-result"
              href={~p"/partidas/#{@participation.match_id}/resultado"}
            >Consultar resultado de la partida</.link>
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
                @snake_preview_view or is_nil(@game_contract) or
                  @room_read_state == :stale or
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
            <button
              class="btn min-h-11"
              disabled={@room_read_state == :stale or @roster_access != :admitted}
            >Salir y liberar reserva</button>
          </.form>
          <.link navigate={~p"/salas"}>Volver a las salas</.link>
        </div>
        <.link href={~p"/"}>Volver al catálogo</.link>
      </section>
    </Layouts.app>
    """
  end

  defp game_title(key) do
    if Juegamuchachon.Rooms.GameSettings.supported?(key),
      do: Juegamuchachon.Rooms.GameSettings.title(key),
      else: "Juego"
  end

  defp phase("waiting"), do: "En espera"
  defp phase("cancelled"), do: "Cancelada"
  defp phase("finished"), do: "Finalizada"
  defp phase("running"), do: "En curso; no admite nuevas entradas"
  defp phase(_), do: "No disponible"

  defp fee(basis),
    do: "#{div(basis, 100)},#{String.pad_leading(Integer.to_string(rem(basis, 100)), 2, "0")}"
end
