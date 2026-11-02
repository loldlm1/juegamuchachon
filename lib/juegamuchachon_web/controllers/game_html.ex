defmodule JuegamuchachonWeb.GameHTML do
  use JuegamuchachonWeb, :html

  def show(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section
        id="authoritative-game"
        data-match-id={@match_id}
        data-user-id={@user_id}
        data-player-names={Jason.encode!(@player_names)}
        data-status="connecting"
        class="space-y-5"
      >
        <h1 class="text-3xl font-bold">Partida de integración</h1>
        <p>
          Prueba competitiva privada con chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje. El juego público sigue no disponible.
        </p>
        <p>
          El servidor fija el tiempo, el plantel y el resultado. Desconectarte no pausa la Partida ni devuelve la entrada. No hay reemplazos ni bots de plataforma.
        </p>
        <p>
          Las reglas de prueba duran 90 segundos (10 segundos para la versión corta). Tras 5 segundos sin entrada, el movimiento se detiene. El reparto de prueba se identifica como {@payout_version}; la liquidación automática usa las condiciones conservadas de la Entrada.
        </p>
        <p id="game-status" role="status" aria-live="polite">Conectando con el servidor…</p>
        <p id="game-time"></p>
        <canvas
          id="game-canvas"
          width="1000"
          height="240"
          aria-label="Posiciones confirmadas por el servidor"
          class="w-full border rounded"
        />
        <ul id="game-roster" aria-label="Jugadores">
          <li :for={{_id, name} <- Enum.sort(@player_names)}>{name}</li>
        </ul>
        <p id="game-state" aria-live="polite"></p>
        <div class="flex gap-3">
          <button id="game-left" class="btn" disabled>Izquierda</button>
          <button id="game-stop" class="btn" disabled>Detener</button>
          <button id="game-right" class="btn" disabled>Derecha</button>
        </div>
        <.link id="view-match-result" href={~p"/partidas/#{@match_id}/resultado"}>Ver Premio, Entrada y beneficio neto</.link>
        <.link href={~p"/salas"}>Volver a las salas</.link>
      </section>
    </Layouts.app>
    """
  end
end
