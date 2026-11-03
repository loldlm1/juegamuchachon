defmodule JuegamuchachonWeb.GameHTML do
  use JuegamuchachonWeb, :html
  alias JuegamuchachonWeb.GameComponents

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
        <h1 class="text-3xl font-bold">Partida de ejemplo</h1>
        <p>
          Ejemplo temporal de staging con chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.
        </p>
        <p>
          Desconectarte no pausa la partida ni devuelve la entrada. Vuelve para continuar. No hay reemplazos ni bots en competición.
        </p>
        <GameComponents.instructions contract={@contract} />
        <p id="game-status" role="status" aria-live="polite">Conectando con la partida…</p>
        <p id="game-time"></p>
        <canvas
          id="game-canvas"
          width="1000"
          height="240"
          aria-label="Posiciones de los jugadores; tu marcador es verde"
          class="w-full border rounded"
        />
        <ul id="game-roster" aria-label="Jugadores">
          <li :for={{_id, name} <- Enum.sort(@player_names)}>{name}</li>
        </ul>
        <p id="game-state" aria-live="polite"></p>
        <div class="flex flex-wrap gap-3">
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
