defmodule JuegamuchachonWeb.AdminRoomSettingsHTML do
  use JuegamuchachonWeb, :html

  def edit(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Configuración de futuras salas</h1>
      <JuegamuchachonWeb.AdminComponents.section_nav current={:games} />
      <p>
        Solo chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje. La entrada, comisión y reglas cambian solo para nuevas ofertas. Reducir el número de salas cancela las salas en espera excedentes y libera sus reservas; las partidas iniciadas conservan sus condiciones.
      </p>
      <p>
        El Juego público sigue no disponible. Guardar esta configuración no publica un juego ni elige premios o ganadores.
      </p>
      <p id="validated-room-capacity">
        Límite operativo autorizado: {@capacity_limit} salas. Un aumento requiere validación operativa previa; este límite no representa capacidad medida del Juego público.
      </p>
      <section class="space-y-3" aria-labelledby="mode-heading">
        <h2 id="mode-heading" class="text-xl font-bold">Disponibilidad y mantenimiento</h2>
        <div id="admin-mode-status" role="status">
          <p>
            {if @availability.competition_enabled,
              do: "Competición habilitada para nuevas entradas.",
              else: "Competición deshabilitada para nuevas entradas."}
          </p>
          <p :if={@availability.draining}>
            Las partidas en curso continúan hasta su liquidación; no se expulsa a sus participantes.
          </p>
          <p :if={@availability.running_count > @availability.max_active_rooms}>
            Reducción de capacidad en curso. No se crearán nuevas salas hasta respetar el límite.
          </p>
          <p>
            Partidas en curso: {@availability.running_count}. Salas en espera: {@availability.waiting_count}.
          </p>
          <p>
            {if @availability.practice_enabled,
              do: "Práctica habilitada para nuevas solicitudes.",
              else: "Práctica deshabilitada para nuevas solicitudes."}
          </p>
        </div>
        <.form for={%{}} as={:modes} id="mode-settings" action={~p"/admin/salas/disponibilidad"}>
          <.input
            type="checkbox"
            id="competition-enabled"
            name="modes[competition_enabled]"
            checked={@availability.competition_enabled}
            label="Permitir nuevas entradas competitivas"
          />
          <.input
            type="checkbox"
            id="practice-enabled"
            name="modes[practice_enabled]"
            checked={@availability.practice_enabled}
            label="Permitir nuevas solicitudes de Práctica"
          />
          <p>
            Deshabilitar la competición cancela las salas en espera y libera solo sus reservas de entrada. Las partidas en curso terminan bajo sus condiciones conservadas.
          </p>
          <p>
            La Práctica ya descargada puede continuar en el dispositivo; este control no puede detenerla a distancia.
          </p>
          <.button>Guardar disponibilidad</.button>
        </.form>
      </section>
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
          label="Entrada fija en chapitas de prueba"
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
