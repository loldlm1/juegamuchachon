defmodule JuegamuchachonWeb.PracticeHTML do
  use JuegamuchachonWeb, :html

  def show(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section
        id="local-practice"
        class="space-y-5"
        data-worker-src={~p"/practica/integracion/worker.js"}
        data-status="idle"
      >
        <h1 class="text-3xl font-bold">Práctica local de integración</h1>
        <p>
          Prueba privada del contrato de práctica, sin premios ni valor monetario. El juego público sigue no disponible.
        </p>
        <p>
          La simulación y su bot funcionan en tu dispositivo. No reservan plazas ni saldo, ni crean resultados competitivos.
        </p>
        <p>
          La página, el acceso y los archivos sí usan infraestructura. El aislamiento contiene errores ordinarios, sin garantizar inmunidad a fallos del navegador o dispositivo.
        </p>
        <p>Deshabilitar nuevos accesos no puede revocar una práctica ya descargada.</p>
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
