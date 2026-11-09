defmodule JuegamuchachonWeb.PracticeHTML do
  use JuegamuchachonWeb, :html

  def rebulu(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope} immersive>
      <section
        id="rebulu-practice"
        class="rebulu-practice"
        data-game-key="rebulu"
        data-game-release="0.1.0"
        data-status="loading"
      >
        <header class="rebulu-header">
          <h1>Rebulú <span>Práctica · 0.1.0</span></h1>
          <details id="rebulu-menu">
            <summary>Menú</summary>
            <div class="rebulu-help">
              <p>
                Práctica a solas en tu navegador. Sin entrada, premios ni cambios en tus chapitas o ranking.
              </p>
              <p>
                Ronda de tres minutos. Cada minuto empieza una etapa: las nuevas piezas pasan de cuatro a cinco y seis tipos. Conservas el tablero, los puntos y los poderes.
              </p>
              <p>
                Forma líneas de tres piezas iguales. Cuatro en vertical crean un limpiafila; cuatro en horizontal, un limpiacolumna. Los cruces crean una explosión local y cinco en línea un limpiacolor. Toca un poder para activarlo.
              </p>
              <p>El reloj local continúa al abrir este menú.</p>
              <a href="/">Volver al catálogo</a>
            </div>
          </details>
        </header>
        <div class="rebulu-hud">
          <p>Puntos <strong id="rebulu-score">0</strong></p>
          <p>Tiempo <strong id="rebulu-time">3:00</strong></p>
          <p aria-live="polite" aria-atomic="true">
            Etapa de dificultad <strong id="rebulu-phase">1 de 3</strong>
          </p>
        </div>
        <p id="rebulu-status" role="status" aria-live="polite">Preparando práctica…</p>
        <div
          id="rebulu-board"
          class="rebulu-board"
          role="application"
          tabindex="0"
          aria-label="Tablero de Rebulú: siete columnas y nueve filas"
          aria-describedby="rebulu-controls rebulu-cell"
        >
        </div>
        <p id="rebulu-cell" aria-live="polite">Fila 1, columna 1.</p>
        <p id="rebulu-controls">
          Toca dos piezas vecinas o desliza para intercambiarlas. Con teclado: flechas para moverte, Enter o Espacio para elegir, Escape para cancelar.
        </p>
        <div class="rebulu-actions" role="group" aria-label="Acciones de práctica">
          <button id="rebulu-start" type="button" disabled>Empezar práctica</button>
          <button id="rebulu-restart" type="button" disabled>Volver a practicar</button>
          <a id="rebulu-exit" href="/">Salir de práctica</a>
        </div>
        <p id="rebulu-end" hidden>
          Práctica terminada. Tu puntuación permanece solo en este navegador.
        </p>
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
