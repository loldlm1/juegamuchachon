defmodule JuegamuchachonWeb.AdminRoomSettingsHTML do
  use JuegamuchachonWeb, :html

  def edit(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Configuración de futuras salas</h1>
      <p>
        Solo Saldo de prueba gratuito, sin valor monetario. Los cambios se aplican a nuevas ofertas; las salas en espera y partidas iniciadas conservan su entrada, comisión y reglas.
      </p>
      <p>
        El Juego público sigue no disponible. Guardar esta configuración no publica un juego ni elige premios o ganadores.
      </p>
      <p id="validated-room-capacity">
        Límite operativo autorizado: {@capacity_limit} salas. Un aumento requiere validación operativa previa; este límite no representa capacidad medida del Juego público.
      </p>
      <.form
        for={%{}}
        as={:settings}
        id="future-room-settings"
        action={~p"/admin/salas/configuracion"}
      >
        <.input
          type="number"
          id="room-count"
          name="settings[max_active_rooms]"
          value={@values["max_active_rooms"]}
          label="Número de salas para nuevas ofertas"
          min="1"
          max={@capacity_limit}
          errors={Map.get(@errors, :max_active_rooms, [])}
          required
        />
        <.input
          type="number"
          id="minimum-players"
          name="settings[min_players]"
          value={@values["min_players"]}
          label="Participantes mínimos"
          readonly
          errors={Map.get(@errors, :min_players, [])}
        />
        <.input
          type="number"
          id="maximum-players"
          name="settings[max_players]"
          value={@values["max_players"]}
          label="Participantes máximos"
          min="2"
          max="12"
          errors={Map.get(@errors, :max_players, [])}
          required
        />
        <.input
          type="text"
          id="future-entry"
          name="settings[entry_amount]"
          value={@values["entry_amount"]}
          label="Entrada fija en Bs de prueba"
          inputmode="decimal"
          maxlength="16"
          errors={Map.get(@errors, :entry_amount, [])}
          required
        />
        <.input
          type="text"
          id="future-fee"
          name="settings[fee_percent]"
          value={@values["fee_percent"]}
          label="Comisión provisional de prueba (%)"
          inputmode="decimal"
          maxlength="8"
          errors={Map.get(@errors, :fee_percent, [])}
          required
        />
        <p>
          La comisión inicial es 15%. Son condiciones provisionales de prueba; no fijan la economía del Juego pendiente.
        </p>
        <.input
          type="text"
          id="fee-calculation-version"
          name="settings[fee_version]"
          value={@values["fee_version"]}
          label="Versión del cálculo de comisión"
          readonly
          errors={Map.get(@errors, :fee_version, [])}
        />
        <.input
          type="select"
          id="future-rules"
          name="settings[rules_version]"
          value={@values["rules_version"]}
          label="Reglas compatibles para nuevas ofertas"
          options={Enum.map(@rules, &{&1, &1})}
          errors={Map.get(@errors, :rules_version, [])}
          required
        />
        <p>
          Las reglas disponibles corresponden a una integración privada. Su ejecución permanece deshabilitada en producción.
        </p>
        <.button>Guardar para nuevas ofertas</.button>
      </.form>
      <.link href={~p"/admin"}>Volver a administración</.link>
    </Layouts.app>
    """
  end
end
