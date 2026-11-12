defmodule JuegamuchachonWeb.RoomPresentation do
  @moduledoc "Read-only formatting of authorized Phoenix room snapshots for the pinned design."
  alias Juegamuchachon.{Money, Rooms.GameSettings}

  def title(key), do: if(GameSettings.supported?(key), do: GameSettings.title(key), else: "Juego")
  def phase("waiting"), do: "En espera"
  def phase("cancelled"), do: "Cancelada"
  def phase("finished"), do: "Finalizada"
  def phase("running"), do: "En curso; no admite nuevas entradas"
  def phase(_), do: "No disponible"

  def selection_title(rows) do
    case rows |> Enum.map(& &1.room.game_key) |> Enum.uniq() do
      ["internal-integration"] -> "Salas del ejemplo de staging"
      [key] -> "Salas de #{title(key)}"
      _ -> "Salas de juegos"
    end
  end

  def offers(rows) do
    Enum.map(rows, fn %{room: room, occupancy: occupancy} ->
      %{
        id: "room-#{room.id}",
        name: "Sala · #{room.id}",
        game_title: title(room.game_key),
        release: room.game_release,
        status: status(room, occupancy),
        occupancy: "#{occupancy}/#{room.max_players}",
        entry: Money.format(room.entry_minor),
        inspect_action: %{
          label: "Ver condiciones antes de entrar",
          href: "/salas/#{room.id}",
          disabled: false
        }
      }
    end)
  end

  def conditions(assigns) do
    room = assigns.room

    %{
      name: "Sala · #{room.id}",
      game_title: title(room.game_key),
      release: room.game_release,
      status:
        "#{status(room, assigns.occupancy)} · Ocupación: #{assigns.occupancy}/#{room.max_players}",
      facts: [
        %{label: "Entrada", value: Money.format(room.entry_minor)},
        %{label: "Comisión de prueba", value: "#{fee(room.fee_basis_points)}% del bote"},
        %{
          label: "Participantes",
          value: "mínimo #{room.min_players}, máximo #{room.max_players}"
        },
        %{label: "Duración de partida", value: "#{room.duration_seconds} segundos"}
      ],
      sections: [
        %{
          title: "Entrada y reserva",
          paragraphs: [
            "La Entrada se reserva junto con tu plaza. Reservar autoriza el cobro de la entrada al comenzar bajo estas condiciones. Se cobran chapitas de prueba una sola vez; recibir un premio no significa obtener beneficio neto.",
            "La comisión se aplica al repartir los premios. La reserva se libera sin comisión antes del inicio. Una partida anulada devuelve la entrada completa, sin comisión."
          ]
        },
        %{
          title: "Cuenta regresiva de sala",
          paragraphs: [
            "La cuenta regresiva es de #{room.start_after_seconds} segundos desde que hay al menos #{room.min_players} participantes conectados. Nuevas entradas no extienden el plazo; bajar del mínimo lo reinicia. Estar Listo no es necesario al vencer el plazo. La duración de partida es independiente de esta cuenta regresiva."
          ]
        },
        %{
          title: "Conexión y participación",
          paragraphs: [
            "La primera conexión debe llegar en 30 segundos; si no llega, se liberan plaza y saldo. Antes del inicio, perder la última conexión de tu cuenta libera la reserva. Cerrar una pestaña no la libera si otra sigue conectada.",
            "Después del inicio, desconectarte no libera una entrada ya comprometida ni abre una plaza de reemplazo. Retomar tu participación no reserva otra Entrada. Una cuenta mantiene como máximo una participación competitiva activa."
          ]
        }
      ]
    }
  end

  # Only called with the server-authorized roster. Outside/expired/obsolete
  # snapshots carry no rows and never instantiate the named lobby component.
  def lobby(assigns) do
    roster = assigns.roster
    waiting? = roster.phase == "waiting"

    %{
      title: "#{if(waiting?, do: "Lobby", else: "Partida")} de #{title(assigns.room.game_key)}",
      name: "Sala · #{assigns.room.id}",
      phase_label: phase(assigns.room.status),
      roster_title:
        if(waiting?, do: "Quiénes están en la sala", else: "Plantel cerrado de la partida"),
      roster_note:
        if(assigns.room_read_state == :stale, do: "Nombres de la última vista confirmada."),
      rows: Enum.map(roster.rows, &row(&1, waiting?)),
      counts:
        [
          %{label: "Participantes conectados", value: Integer.to_string(assigns.connected_count)}
        ] ++
          if(waiting?,
            do: [%{label: "Listos", value: Integer.to_string(assigns.ready_count)}],
            else: []
          ),
      countdown_id: "room-countdown",
      countdown:
        if(waiting? && assigns.room.countdown_deadline,
          do:
            "Comienzo en #{assigns.seconds_remaining} segundos. Listo adelanta el inicio; no es un nuevo consentimiento de pago."
        ),
      participation_note:
        if(waiting?,
          do:
            "Conexión y Listo son estados distintos. Listo puede adelantar el inicio; no es necesario al vencer el plazo.",
          else:
            "Plantel fijado al inicio, sin nuevas entradas ni reemplazos. Desconectarte no libera una entrada comprometida."
        ),
      entry_state: entry_state(assigns.participation),
      balance_facts: [%{label: "Entrada guardada", value: Money.format(assigns.room.entry_minor)}],
      conditions_href: "#room-conditions"
    }
  end

  defp row(row, waiting?) do
    %{
      row_key: "room-member-#{row.row_key}",
      name: row.name,
      is_self: row.is_self,
      connection_label:
        if(row.connected,
          do: "Conectado",
          else: if(waiting?, do: "Esperando conexión", else: "Desconectado")
        ),
      ready_label: if(waiting?, do: if(row.ready, do: "Listo", else: "Sin marcar Listo"))
    }
  end

  defp status(%{game_key: "snake-primitive"}, _), do: "Culebreo no disponible"
  defp status(%{status: "waiting", max_players: max}, count) when count >= max, do: "Sala llena"
  defp status(room, _), do: phase(room.status)
  defp entry_state(%{status: "waiting"}), do: "Entrada reservada"
  defp entry_state(%{status: "running"}), do: "Entrada comprometida una vez"
  defp entry_state(%{status: "refunded"}), do: "Devolución de entrada completada"
  defp entry_state(_), do: "Consulta el estado de tu participación"

  defp fee(basis),
    do: "#{div(basis, 100)},#{String.pad_leading(Integer.to_string(rem(basis, 100)), 2, "0")}"
end
