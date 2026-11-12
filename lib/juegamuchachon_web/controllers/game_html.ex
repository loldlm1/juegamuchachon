defmodule JuegamuchachonWeb.GameHTML do
  use JuegamuchachonWeb, :html
  alias JuegamuchachonWeb.GameComponents

  def show(assigns) do
    assigns = Map.put_new(assigns, :diagnostic, %{token: nil})
    assigns = Map.put(assigns, :playable?, playable?(assigns.contract))

    ~H"""
    <Layouts.app
      flash={@flash}
      current_scope={@current_scope}
      rebulu_competition={@playable? && @contract["adapter"] == "rebulu-authoritative-v1"}
    >
      <%= if @playable? do %>
        <%= if @contract["adapter"] == "bolas-authoritative-v1" do %>
          {bolas(assigns)}
        <% else %>
          <%= if @contract["adapter"] == "rebulu-authoritative-v1" do %>
            {rebulu(assigns)}
          <% else %>
            {fixture(assigns)}
          <% end %>
        <% end %>
      <% else %>
        <section id="game-unavailable" class="space-y-4">
          <h1 class="text-3xl font-bold">Juego no disponible</h1>
          <p>
            Esta presentación ya no está disponible. Puedes consultar el resultado conservado de tu partida.
          </p>
          <.link href={~p"/partidas/#{@match_id}/resultado"}>Consultar resultado de la partida</.link>
          <.link href={~p"/"}>Volver al catálogo</.link>
        </section>
      <% end %>
    </Layouts.app>
    """
  end

  # Keep the private fixture explicit: unknown and retired adapters never use it.
  def playable?(%{"adapter" => "finite-fixture-v1"} = contract),
    do: Map.get(contract, "game_key", "internal-integration") == "internal-integration"

  def playable?(%{"adapter" => "rebulu-authoritative-v1"} = contract),
    do: Juegamuchachon.Games.RebuluProfile.valid_contract?(contract)

  def playable?(%{"adapter" => "bolas-authoritative-v1"} = contract),
    do: Juegamuchachon.Games.BolasProfile.valid_contract?(contract)

  def playable?(_), do: false

  defp rebulu(assigns) do
    ~H"""
    <section
      id="authoritative-game"
      class="rebulu-practice rebulu-competition"
      data-client-version="0.2.0"
      data-rebulu-authoritative
      data-game-key="rebulu"
      data-game-adapter={@contract["adapter"]}
      data-game-release={@contract["game_release"]}
      data-match-id={@match_id}
      data-user-id={@user_id}
      data-status="connecting"
    >
      <header class="rebulu-header">
        <h1>Rebulú <span>Partida · {@contract["game_release"]}</span></h1>
        <details>
          <summary>Menú</summary><div class="rebulu-help">
            <GameComponents.instructions contract={@contract} roster_count={map_size(@player_names)} />
            <p>
              Desconectarte no pausa el reloj ni devuelve la Entrada. Vuelve a esta Partida para continuar.
            </p>
          </div>
        </details>
      </header>
      <div class="rebulu-play-column">
        <div class="rebulu-hud">
          <p>Puntos <strong id="rebulu-score">—</strong></p>
          <p>Tiempo <strong id="rebulu-time">—</strong></p><p>
            Etapa <strong id="rebulu-phase">—</strong>
          </p>
        </div>
        <p id="rebulu-status" role="status" aria-live="polite">Conectando con tu tablero…</p>
        <div id="rebulu-own-summary" class="rebulu-own-summary" hidden>
          <p>Si terminara ahora</p>
          <p id="rebulu-own-position"></p>
          <p id="rebulu-own-net"></p>
        </div>
        <a id="rebulu-see-standings" class="rebulu-section-link" href="#rebulu-standings-heading">Ver clasificación</a>
        <div
          id="rebulu-board"
          class="rebulu-board"
          tabindex="0"
          role="application"
          aria-label="Tu tablero privado de Rebulú: siete columnas y nueve filas"
          aria-describedby="rebulu-controls rebulu-cell"
        >
        </div>
        <p id="rebulu-cell" aria-live="polite">Fila 1, columna 1.</p>
        <p id="rebulu-controls">
          Toca dos piezas vecinas o desliza para intercambiarlas. Flechas para moverte, Enter o Espacio para elegir y Escape para cancelar. Toca un poder para activarlo.
        </p>
        <p>El servidor valida cada jugada y conserva el reloj común. Los puntos no son chapitas.</p>
        <div class="rebulu-actions">
          <button id="rebulu-audio" type="button" disabled aria-pressed="false">Activar sonido</button>
          <.link id="view-match-result" href={~p"/partidas/#{@match_id}/resultado"}>Ver puntos, Premio y Neto</.link>
          <.link href={~p"/salas/#{@room_id}"}>Salir a mi sala</.link>
        </div>
      </div>
      {standings(assigns)}
    </section>
    """
  end

  defp standings(assigns) do
    assigns = Map.put_new(assigns, :board_target, "#rebulu-board")

    ~H"""
    <section class="rebulu-standings" aria-labelledby="rebulu-standings-heading">
      <h2 id="rebulu-standings-heading" tabindex="-1">Clasificación de esta partida</h2>
      <p id="rebulu-standings-count"></p>
      <p>Si la partida terminara ahora. Puede cambiar hasta el final.</p>
      <p id="rebulu-standings-status" role="status" aria-live="polite">
        Conectando con la clasificación…
      </p>
      <p id="rebulu-standings-confirmed" class="rebulu-standings-note"></p>
      <table id="rebulu-standings-table" role="table" hidden>
        <caption>Puntos y puestos por puntuación · Importes en chapitas de prueba.</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th id="rebulu-heading-rank" scope="col" role="columnheader">Puesto</th>
            <th id="rebulu-heading-player" scope="col" role="columnheader">Jugador</th>
            <th id="rebulu-heading-score" scope="col" role="columnheader">Puntos</th>
            <th id="rebulu-heading-prize" scope="col" role="columnheader">Premio provisional</th>
            <th id="rebulu-heading-net" scope="col" role="columnheader">Neto provisional</th>
          </tr>
        </thead>
        <tbody id="rebulu-standings-body" role="rowgroup"></tbody>
      </table>
      <p id="rebulu-standings-entry"></p>
      <p class="rebulu-standings-note">
        Neto provisional = Premio provisional − Entrada. No es saldo acreditado ni ganancia acumulada.
      </p>
      <a id="rebulu-return-board" class="rebulu-section-link" href={@board_target}>Volver a mi tablero</a>
    </section>
    """
  end

  defp bolas(assigns) do
    assigns = Map.put(assigns, :board_target, "#bolas-board")

    ~H"""
    <link rel="stylesheet" href="/games/que-bolas/0.2.0/runtime/bolas.css" />
    <section
      id="authoritative-game"
      class="bolas-practice bolas-competition"
      data-bolas-authoritative
      data-game-key="que-bolas"
      data-client-version="0.2.0"
      data-game-adapter={@contract["adapter"]}
      data-game-release={@contract["game_release"]}
      data-match-id={@match_id}
      data-user-id={@user_id}
      data-status="connecting"
    >
      <header class="bolas-header">
        <h1>¡Qué Bolas! <span>Partida · {@contract["game_release"]}</span></h1>
        <details id="bolas-menu">
          <summary>Menú</summary><div class="bolas-help">
            <GameComponents.instructions contract={@contract} roster_count={map_size(@player_names)} />
            <p>El menú y la desconexión no pausan el reloj ni devuelven la Entrada.</p>
            <button id="bolas-resume" type="button">Volver al juego</button>
          </div>
        </details>
      </header>
      <div class="bolas-hud">
        <p>Puntos <strong id="bolas-score">—</strong></p><p>
          Tiempo <strong id="bolas-time">—</strong>
        </p>
      </div>
      <p id="bolas-phase">Etapa sin confirmar</p><p id="bolas-pressure"></p>
      <p id="bolas-status" role="status" aria-live="polite">Conectando con tu tablero…</p>
      <p id="bolas-freeze" aria-live="polite"></p>
      <div id="rebulu-own-summary" class="rebulu-own-summary" hidden>
        <p>Si terminara ahora</p><p id="rebulu-own-position"></p><p id="rebulu-own-net"></p>
      </div>
      <a id="rebulu-see-standings" class="rebulu-section-link" href="#rebulu-standings-heading">Ver clasificación</a>
      <div
        id="bolas-board"
        class="bolas-board"
        tabindex="0"
        role="application"
        aria-label="Tu campo privado de ¡Qué Bolas!: apunta y dispara"
        aria-describedby="bolas-controls bolas-danger bolas-preview"
      >
      </div>
      <p id="bolas-danger">
        Línea de peligro: la línea láser sobre el cañón marca el límite del tablero.
      </p>
      <p id="bolas-preview">Actual y dos bolas siguientes, sin confirmar.</p>
      <div class="bolas-aim-controls" role="group" aria-label="Puntería y disparo">
        <button id="bolas-left" type="button" disabled aria-label="Apuntar a la izquierda">← Izquierda</button>
        <button id="bolas-fire" type="button" disabled>Disparar</button>
        <button id="bolas-right" type="button" disabled aria-label="Apuntar a la derecha">Derecha →</button>
      </div>
      <p id="bolas-controls">
        Mueve el puntero para apuntar y toca el campo para disparar. Con teclado: enfoca el campo, usa Izquierda o Derecha y Enter o Espacio. Un gesto de desplazamiento cancela el disparo.
      </p>
      <p class="bolas-legend">
        Poderes: Bomba · Limpiafila · Congelación del descenso.
      </p>
      <p>El servidor conserva el reloj, los puntos y los disparos. Los puntos no son chapitas.</p>
      <div class="bolas-actions" role="group" aria-label="Acciones de partida">
        <button id="bolas-audio" type="button" disabled aria-pressed="false">Activar sonido</button>
        <.link id="view-match-result" href={~p"/partidas/#{@match_id}/resultado"}>Ver puntos, Premio y Neto</.link>
        <.link id="bolas-exit" href={~p"/salas/#{@room_id}"}>Salir a mi sala</.link>
      </div>
      {standings(assigns)}
      <a class="bolas-notice" href="/licenses/que-bolas.txt">Código y licencias</a>
    </section>
    """
  end

  defp fixture(assigns) do
    ~H"""
    <section
      id="authoritative-game"
      data-match-id={@match_id}
      data-diagnostic-context={@diagnostic.token}
      data-game-key="internal-integration"
      data-game-adapter={@contract["adapter"]}
      data-game-release={@contract["game_release"]}
      data-user-id={@user_id}
      data-player-names={Jason.encode!(@player_names)}
      data-status="connecting"
      class="space-y-5"
    >
      <h1 class="text-3xl font-bold">Partida de ejemplo</h1>
      <p>
        Ejemplo temporal de staging con chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.
      </p>
      <p>
        Desconectarte no pausa la partida ni devuelve la entrada. Vuelve para continuar. No hay reemplazos ni bots en competición.
      </p>
      <GameComponents.instructions contract={@contract} roster_count={map_size(@player_names)} />
      <p id="game-status" role="status" aria-live="polite">Conectando con la partida…</p>
      <p id="game-time"></p><p id="game-state" aria-live="polite"></p>
      <canvas
        id="game-canvas"
        width="1000"
        height="240"
        class="w-full border rounded"
        aria-label="Posiciones de los jugadores; tu marcador es verde"
      />
      <div class="flex flex-wrap gap-3">
        <button id="game-left" class="btn" disabled>Izquierda</button><button
          id="game-stop"
          class="btn"
          disabled
        >Detener</button><button id="game-right" class="btn" disabled>Derecha</button>
      </div>
      <ul id="game-roster" aria-label="Jugadores">
        <li :for={{_id, name} <- Enum.sort(@player_names)}>{name}</li>
      </ul>
      <.link id="view-match-result" href={~p"/partidas/#{@match_id}/resultado"}>Ver Premio, Entrada y beneficio neto</.link>
      <.link href={~p"/salas"}>Volver a las salas</.link>
    </section>
    """
  end
end
