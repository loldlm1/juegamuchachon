defmodule JuegamuchachonWeb.PracticeHTML do
  use JuegamuchachonWeb, :html

  def bolas(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope} immersive>
      <section
        id="bolas-practice"
        class="bolas-practice"
        data-game-key="que-bolas"
        data-game-release="0.1.0"
        data-status="loading"
      >
        <header class="bolas-header">
          <h1>¡Qué Bolas! <span>Práctica · 0.1.0</span></h1>
          <details id="bolas-menu">
            <summary>Menú</summary>
            <div class="bolas-help">
              <p>
                Práctica a solas en tu navegador. Sin entrada, premios ni cambios en tus chapitas o ranking.
              </p>
              <p>
                Apunta y dispara para unir tres o más bolas iguales. Al retirar un apoyo, los grupos que cuelgan se desprenden.
              </p>
              <p>
                Los poderes aparecen en el tablero: bomba, limpiafila y congelación del descenso de tu tablero. La congelación no añade tiempo.
              </p>
              <p>
                El reloj continúa al abrir este menú. La práctica dura tres minutos: el descenso ordinario pasa de 3 a 2,5 y 2 segundos por fila. Un tablero con pocas filas activa un relleno urgente separado.
              </p>
              <button id="bolas-resume" type="button">Volver al juego</button>
              <a href="/">Volver al catálogo</a>
            </div>
          </details>
        </header>
        <div class="bolas-hud">
          <p>Puntos <strong id="bolas-score">0</strong></p>
          <p>Tiempo <strong id="bolas-time">3:00</strong></p>
        </div>
        <p id="bolas-phase">Etapa 1 de 3 · descenso 3 s</p>
        <p id="bolas-pressure"></p>
        <p id="bolas-status" role="status" aria-live="polite">Preparando práctica…</p>
        <p id="bolas-freeze" aria-live="polite"></p>
        <div
          id="bolas-board"
          class="bolas-board"
          tabindex="0"
          role="application"
          aria-label="Campo de ¡Qué Bolas!: apunta y dispara"
          aria-describedby="bolas-controls bolas-danger bolas-preview"
        >
        </div>
        <p id="bolas-danger">
          Línea de peligro: la línea coral sobre el cañón marca el límite del tablero.
        </p>
        <p id="bolas-preview">Actual y dos bolas siguientes.</p>
        <div class="bolas-aim-controls" role="group" aria-label="Puntería y disparo">
          <button id="bolas-left" type="button" disabled aria-label="Apuntar a la izquierda">← Izquierda</button>
          <button id="bolas-fire" type="button" disabled>Disparar</button>
          <button id="bolas-right" type="button" disabled aria-label="Apuntar a la derecha">Derecha →</button>
        </div>
        <p id="bolas-controls">
          Mueve el puntero para apuntar y toca el campo para disparar. Con teclado: enfoca el campo, usa Izquierda o Derecha y Enter o Espacio. Un gesto de desplazamiento cancela el disparo.
        </p>
        <p class="bolas-legend">
          Poderes: explosión con mecha, Bomba · flecha doble horizontal, Limpiafila · copo de nieve, Congelación.
        </p>
        <div class="bolas-actions" role="group" aria-label="Acciones de práctica">
          <button id="bolas-start" type="button" disabled>Empezar práctica</button>
          <button id="bolas-restart" type="button" disabled>Volver a practicar</button>
          <a id="bolas-exit" href="/">Salir de práctica</a>
        </div>
        <p id="bolas-end" hidden>
          Tu puntuación permanece solo en esta práctica. Puedes volver a practicar gratis o salir.
        </p>
        <a class="bolas-notice" href="/licenses/que-bolas.txt">Código y licencias</a>
      </section>
    </Layouts.app>
    """
  end

  def rebulu(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope} immersive>
      <link rel="stylesheet" href="/games/rebulu/0.2.0/runtime/rebulu.css" />
      <div
        id="rebulu-practice"
        class="rebulu-runtime-host"
        data-game-key="rebulu"
        data-game-release="0.1.0"
        data-client-version="0.2.0"
        data-status="loading"
      >
        <p role="status">Cargando Rebulú. Sin entrada, premios ni clasificación.</p>
      </div>
      <a href="/">Volver al catálogo</a>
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
