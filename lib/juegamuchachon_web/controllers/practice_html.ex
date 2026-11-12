defmodule JuegamuchachonWeb.PracticeHTML do
  use JuegamuchachonWeb, :html

  def bolas(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <link rel="stylesheet" href="/games/que-bolas/0.2.0/runtime/bolas.css" />
      <div
        id="bolas-practice"
        class="bolas-runtime-host"
        data-game-key="que-bolas"
        data-game-release="0.1.0"
        data-client-version="0.2.0"
        data-status="loading"
      >
        <p role="status">Cargando ¡Qué Bolas! Sin entrada, premios ni clasificación.</p>
      </div>
      <a href="/" class="text-link">Volver al catálogo</a>
    </Layouts.player>
    """
  end

  def rebulu(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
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
      <a href="/" class="text-link">Volver al catálogo</a>
    </Layouts.player>
    """
  end

  def show(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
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
    </Layouts.player>
    """
  end
end
