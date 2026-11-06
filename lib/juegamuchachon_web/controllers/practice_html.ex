defmodule JuegamuchachonWeb.PracticeHTML do
  use JuegamuchachonWeb, :html

  def snake(assigns) do
    assigns = Map.put_new(assigns, :diagnostic, %{token: nil})

    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope} immersive>
      <section
        id="snake-practice"
        data-diagnostic-context={@diagnostic.token}
        data-game-release={@profile["game_release"]}
        class="snake-game snake-practice-game"
        data-worker-src={~p"/practica/serpientes/worker.js"}
        data-profile={Jason.encode!(@profile)}
        data-status="idle"
      >
        <canvas
          id="practice-canvas"
          width="880"
          height="880"
          data-viewport="immersive"
          data-camera-mode="own"
          data-camera-span={if @profile["camera"] == "own-follow-520", do: "520", else: "880"}
          aria-label="Arena de práctica con tu serpiente, un bot y comida"
          aria-describedby="snake-controls-help practice-state"
        />
        <header class="snake-hud">
          <h1>Serpientes · Práctica local · {@profile["game_release"]}</h1>
          <p id="practice-status" role="status" aria-live="polite">Práctica detenida.</p>
          <p id="practice-time">Tiempo de práctica: {div(@profile["duration_ms"], 1000)} segundos.</p>
          <p id="snake-score">Masa ganada: 0 puntos</p>
          <p
            :if={
              @profile["rules_version"] in [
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
            :if={@profile["feedback_version"] == "encounter-v1"}
            id="snake-encounter"
            aria-live="polite"
          >
          </p>
        </header>
        <output
          id="snake-performance"
          class={[
            "snake-performance",
            @profile["feedback_version"] == "encounter-v1" && "snake-performance-precise"
          ]}
          aria-label={
            if @profile["feedback_version"] == "encounter-v1",
              do: "Dibujos enviados por segundo en práctica local",
              else: "Rendimiento del juego"
          }
          aria-live="off"
        >{if @profile["feedback_version"] == "encounter-v1",
          do: "— dibujos/s · Local",
          else: "— FPS · Local"}</output>
        <details id="snake-game-menu" class="snake-game-menu" open>
          <summary class="btn btn-sm">Menú</summary>
          <div class="snake-game-panel">
            <p>
              Entrena con un bot local. Sin entrada, sin premios ni movimientos de saldo o ranking.
            </p>
            <p>
              Recoge comida para ganar masa; el impulso consume masa ganada. El borde y las otras serpientes provocan pérdida y reaparición protegida durante dos segundos. Tu propio cuerpo puede cruzarse.
            </p>
            <p>
              Usa la duración y las reglas actuales de Serpientes. La práctica funciona en tu dispositivo, sin reservar plazas competitivas.
            </p>
            <p id="practice-state" aria-live="off">Masa ganada: 0 puntos · Bot local: 0 puntos</p>
            <p id="snake-controls-help">
              Apunta con el ratón o usa las flechas; mantén Espacio para el impulso. En táctil, arrastra la palanca.
            </p>
            <p id="snake-controls-feedback">Impulso suelto. Conservas la última dirección.</p>
            <JuegamuchachonWeb.SnakeControls.settings />
            <.link href={~p"/"}>Volver al catálogo</.link>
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
            id="snake-boost"
            type="button"
            class="snake-touch-boost btn touch-none"
            aria-pressed="false"
            disabled
          >Mantener impulso</button>
        </div>
        <div class="snake-practice-actions" role="group" aria-label="Acciones de práctica">
          <button id="practice-start" class="btn btn-primary">Iniciar práctica</button>
          <button id="practice-reset" class="btn">Reiniciar</button>
          <button id="practice-exit" class="btn">Salir de práctica</button>
        </div>
      </section>
    </Layouts.app>
    """
  end

  def show(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section
        id="local-practice"
        class="space-y-5"
        data-worker-src={~p"/practica/integracion/worker.js"}
        data-status="idle"
      >
        <h1 class="text-3xl font-bold">Práctica local del ejemplo</h1>
        <p>
          Ejemplo temporal de staging: practica a solas con un bot, sin entrada, sin premios ni valor monetario.
        </p>
        <p>
          Pulsa Iniciar práctica y luego Mover para sumar pasos. El bot avanza solo. Al terminar puedes reiniciar y volver a intentarlo.
        </p>
        <p>
          La práctica funciona en tu dispositivo. No reserva plazas ni saldo, ni crea resultados competitivos.
        </p>
        <p id="practice-status" role="status" aria-live="polite">Práctica detenida.</p>
        <p id="practice-state">Pasos: 0 · Jugador: 0 · Bot local: 0</p>
        <div class="flex gap-3 flex-wrap">
          <button id="practice-start" class="btn btn-primary">Iniciar práctica</button>
          <button id="practice-input" class="btn" disabled>Mover</button>
          <button id="practice-reset" class="btn">Reiniciar</button>
          <button id="practice-fail" class="btn" disabled>Probar recuperación de error</button>
          <button id="practice-exit" class="btn">Salir de práctica</button>
        </div>
        <.link href={~p"/"}>Volver al catálogo</.link>
      </section>
    </Layouts.app>
    """
  end
end
