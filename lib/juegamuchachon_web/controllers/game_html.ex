defmodule JuegamuchachonWeb.GameHTML do
  use JuegamuchachonWeb, :html
  alias JuegamuchachonWeb.GameComponents

  def show(assigns) do
    assigns = Map.put(assigns, :snake?, assigns.contract["game_key"] == "snake-primitive")

    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section
        id="authoritative-game"
        data-match-id={@match_id}
        data-game-adapter={@contract["adapter"]}
        data-user-id={@user_id}
        data-player-names={Jason.encode!(@player_names)}
        data-status="connecting"
        class="space-y-5"
      >
        <h1 class="text-3xl font-bold">
          {if @snake?, do: "Serpientes · vista previa incompleta", else: "Partida de ejemplo"}
        </h1>
        <p>
          {if @snake?,
            do:
              "Candidata 0.1.0 en desarrollo aislado. Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.",
            else:
              "Ejemplo temporal de staging con chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje."}
        </p>
        <p>
          Desconectarte no pausa la partida ni devuelve la entrada. Vuelve para continuar. No hay reemplazos ni bots en competición.
        </p>
        <GameComponents.instructions contract={@contract} roster_count={map_size(@player_names)} />
        <p id="game-status" role="status" aria-live="polite">Conectando con la partida…</p>
        <p id="game-time"></p>
        <p id="game-state" aria-live="polite"></p>
        <p :if={@snake?} id="snake-controls-help">
          Apunta con el ratón o usa las flechas. Configura tus controles en el lobby.
        </p>
        <canvas
          id="game-canvas"
          width={if @snake?, do: "880", else: "1000"}
          height={if @snake?, do: "880", else: "240"}
          aria-label={
            if @snake?,
              do:
                "Arena circular con serpientes y comida; la lista muestra la masa ganada de cada jugador",
              else: "Posiciones de los jugadores; tu marcador es verde"
          }
          aria-describedby={if @snake?, do: "game-instructions game-roster", else: nil}
          class={
            if @snake?,
              do: "w-full max-w-3xl border rounded touch-none",
              else: "w-full border rounded"
          }
        />
        <div :if={@snake?} class="snake-touch-controls" role="group" aria-label="Controles táctiles">
          <button
            id="snake-joystick"
            type="button"
            class="snake-joystick btn touch-none"
            aria-label="Palanca de dirección: arrastra hacia donde quieres ir; también puedes usar las flechas"
            aria-describedby="snake-controls-help"
            disabled
          >
            <span aria-hidden="true">↑<br />← Dirigir →<br />↓</span>
          </button>
          <button
            :if={@contract["boost_quantum_ms"]}
            id="snake-boost"
            type="button"
            class="snake-touch-boost btn touch-none"
            aria-pressed="false"
            disabled
          >
            Mantener impulso
          </button>
        </div>
        <p :if={@snake?} id="snake-controls-feedback">
          Impulso suelto. Conservas la última dirección.
        </p>
        <div
          :if={@snake?}
          class="flex flex-wrap gap-3"
          role="group"
          aria-label="Dirección de la serpiente"
        >
          <button id="snake-north" data-snake-angle={-:math.pi() / 2} class="btn min-h-12" disabled>Arriba</button>
          <button id="snake-west" data-snake-angle={:math.pi()} class="btn min-h-12" disabled>Izquierda</button>
          <button id="snake-south" data-snake-angle={:math.pi() / 2} class="btn min-h-12" disabled>Abajo</button>
          <button id="snake-east" data-snake-angle="0" class="btn min-h-12" disabled>Derecha</button>
        </div>
        <div :if={!@snake?} class="flex flex-wrap gap-3">
          <button id="game-left" class="btn" disabled>Izquierda</button>
          <button id="game-stop" class="btn" disabled>Detener</button>
          <button id="game-right" class="btn" disabled>Derecha</button>
        </div>
        <ul id="game-roster" aria-label="Jugadores">
          <li :for={{_id, name} <- Enum.sort(@player_names)}>{name}</li>
        </ul>
        <.link id="view-match-result" href={~p"/partidas/#{@match_id}/resultado"}>Ver Premio, Entrada y beneficio neto</.link>
        <.link href={~p"/salas"}>Volver a las salas</.link>
      </section>
    </Layouts.app>
    """
  end
end
