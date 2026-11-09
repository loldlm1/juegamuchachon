defmodule JuegamuchachonWeb.GameHTML do
  use JuegamuchachonWeb, :html
  alias JuegamuchachonWeb.GameComponents

  def show(assigns) do
    assigns = Map.put_new(assigns, :diagnostic, %{token: nil})
    assigns = Map.put(assigns, :playable?, playable?(assigns.contract))

    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <%= if @playable? do %>
        {fixture(assigns)}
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

  def playable?(_), do: false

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
