defmodule JuegamuchachonWeb.SnakeControls do
  use JuegamuchachonWeb, :html

  # The same local editor can be mounted by Práctica; it never submits game conditions.
  def settings(assigns) do
    ~H"""
    <section
      id="snake-control-settings"
      phx-hook="SnakeControlSettings"
      phx-update="ignore"
      class="space-y-4 border rounded p-4"
      aria-labelledby="snake-controls-title"
    >
      <h2 id="snake-controls-title" class="text-xl font-bold">Tus controles</h2>
      <p id="snake-keys-help">
        Solo en este navegador. Para cambiar una tecla, enfoca su campo y pulsa una letra, número, flecha o Espacio. Cada acción necesita una tecla distinta.
      </p>
      <div class="grid gap-3 sm:grid-cols-3">
        <label for="snake-key-left">
          Girar a la izquierda
          <input
            id="snake-key-left"
            class="input w-full"
            data-control-key="left"
            readonly
            aria-describedby="snake-keys-help"
            value="Flecha izquierda"
          />
        </label>
        <label for="snake-key-right">
          Girar a la derecha
          <input
            id="snake-key-right"
            class="input w-full"
            data-control-key="right"
            readonly
            aria-describedby="snake-keys-help"
            value="Flecha derecha"
          />
        </label>
        <label for="snake-key-boost">
          Tecla de impulso
          <input
            id="snake-key-boost"
            class="input w-full"
            data-control-key="boost"
            readonly
            aria-describedby="snake-keys-help"
            value="Espacio"
          />
        </label>
        <label for="snake-mouse-boost">
          Botón de impulso sobre la arena
          <select id="snake-mouse-boost" class="select w-full" data-control-option="mouseBoost">
            <option value="0">Principal del ratón</option>
            <option value="1">Central del ratón</option>
            <option value="2">Secundario del ratón</option>
            <option value="-1">Solo teclado</option>
          </select>
        </label>
        <label for="snake-joystick-hand">
          Mano de la palanca táctil
          <select id="snake-joystick-hand" class="select w-full" data-control-option="joystick">
            <option value="left">Izquierda</option>
            <option value="right">Derecha</option>
          </select>
        </label>
        <label for="snake-boost-position">
          Impulso táctil, al lado opuesto
          <select id="snake-boost-position" class="select w-full" data-control-option="boostPosition">
            <option value="lower">Abajo</option>
            <option value="upper">Arriba</option>
          </select>
        </label>
      </div>
      <button type="button" class="btn" data-controls-reset>Restablecer controles</button>
      <p data-controls-status role="status">Cargando tus controles…</p>
      <noscript>Activa JavaScript para configurar y jugar.</noscript>
    </section>
    """
  end
end
