defmodule JuegamuchachonWeb.GameHTML do
  use JuegamuchachonWeb, :html
  alias JuegamuchachonWeb.GameComponents

  def show(assigns) do
    assigns = Map.put_new(assigns, :diagnostic, %{token: nil})
    assigns = Map.put(assigns, :snake?, assigns.contract["game_key"] == "snake-primitive")

    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope} immersive={@snake?}>
      {if @snake?, do: snake(assigns), else: fixture(assigns)}
    </Layouts.app>
    """
  end

  defp snake(assigns) do
    ~H"""
    <section
      id="authoritative-game"
      class="snake-game"
      data-match-id={@match_id}
      data-diagnostic-context={@diagnostic.token}
      data-game-adapter={@contract["adapter"]}
      data-game-release={@contract["game_release"]}
      data-user-id={@user_id}
      data-player-names={Jason.encode!(@player_names)}
      data-status="connecting"
    >
      <canvas
        id="game-canvas"
        width="880"
        height="880"
        data-viewport="immersive"
        data-camera-mode={if @contract["camera"] == "arena-fit", do: "arena", else: "own"}
        data-camera-span={if @contract["camera"] == "own-follow-520", do: "520", else: "880"}
        aria-label="Arena circular con serpientes y comida; la lista muestra la masa ganada de cada jugador"
        aria-describedby="game-instructions game-roster"
      />
      <header class="snake-hud">
        <h1>Serpientes · candidata {@contract["game_release"]}</h1>
        <p id="game-status" role="status" aria-live="polite">Conectando con la partida…</p>
        <p id="game-time"></p>
        <p id="snake-score">Masa ganada: 0 puntos</p>
        <p
          :if={
            @contract["rules_version"] in [
              "snake-configured-impulso-rules-v1",
              "snake-configured-coiling-rules-v1",
              "snake-configured-feedback-rules-v1"
            ]
          }
          id="snake-impulso"
          aria-live="off"
        >
          Impulso sin confirmar.
        </p>
        <p
          :if={@contract["feedback_version"] == "encounter-v1"}
          id="snake-encounter"
          aria-live="polite"
        >
        </p>
      </header>
      <output
        id="snake-performance"
        class={[
          "snake-performance",
          @contract["feedback_version"] == "encounter-v1" && "snake-performance-precise"
        ]}
        aria-label={
          if @contract["feedback_version"] == "encounter-v1",
            do: "Dibujos enviados por segundo y tiempo de ida y vuelta al servidor",
            else: "Rendimiento del juego"
        }
        aria-live="off"
      >{if @contract["feedback_version"] == "encounter-v1",
        do: "— dibujos/s · RTT — ms",
        else: "— FPS · — ms"}</output>
      <details id="snake-game-menu" class="snake-game-menu">
        <summary class="btn btn-sm">Menú</summary>
        <div class="snake-game-panel">
          <p>Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.</p>
          <p>
            Desconectarte no pausa la partida ni devuelve la entrada. Vuelve para continuar. No hay reemplazos ni bots en competición.
          </p>
          <GameComponents.instructions contract={@contract} roster_count={map_size(@player_names)} />
          <p id="game-state" aria-live="off"></p>
          <p id="snake-controls-help">
            Apunta con el ratón o usa las flechas. Configura tus controles en el lobby.
          </p>
          <p id="snake-controls-feedback">Impulso suelto. Conservas la última dirección.</p>
          <div class="flex flex-wrap gap-2" role="group" aria-label="Dirección de la serpiente">
            <button id="snake-north" data-snake-angle={-:math.pi() / 2} class="btn min-h-12" disabled>Arriba</button>
            <button id="snake-west" data-snake-angle={:math.pi()} class="btn min-h-12" disabled>Izquierda</button>
            <button id="snake-south" data-snake-angle={:math.pi() / 2} class="btn min-h-12" disabled>Abajo</button>
            <button id="snake-east" data-snake-angle="0" class="btn min-h-12" disabled>Derecha</button>
          </div>
          <ul id="game-roster" aria-label="Jugadores">
            <li :for={{_id, name} <- Enum.sort(@player_names)}>{name}</li>
          </ul>
          <.link id="view-match-result" href={~p"/partidas/#{@match_id}/resultado"}>Ver Premio, Entrada y beneficio neto</.link>
          <.link href={~p"/salas"}>Volver a las salas</.link>
        </div>
      </details>
      <div class="snake-touch-controls" role="group" aria-label="Controles táctiles">
        <button
          id="snake-joystick"
          type="button"
          class="snake-joystick btn touch-none"
          aria-label="Palanca de dirección: arrastra hacia donde quieres ir; también puedes usar las flechas"
          aria-describedby="snake-controls-help"
          disabled
        ><span aria-hidden="true">↑<br />← Dirigir →<br />↓</span></button>
        <button
          :if={@contract["boost_quantum_ms"]}
          id="snake-boost"
          type="button"
          class="snake-touch-boost btn touch-none"
          aria-pressed="false"
          disabled
        >Mantener impulso</button>
      </div>
    </section>
    """
  end

  defp fixture(assigns) do
    ~H"""
    <section
      id="authoritative-game"
      data-match-id={@match_id}
      data-diagnostic-context={@diagnostic.token}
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
