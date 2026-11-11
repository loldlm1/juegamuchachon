defmodule JuegamuchachonWeb.AdminRoomSettingsHTML do
  use JuegamuchachonWeb, :html
  alias Juegamuchachon.Catalog
  alias Juegamuchachon.Games.Integration

  def edit(assigns) do
    selected_game =
      Enum.find(assigns.games, &(Integration.catalog_key(&1) == {:ok, assigns.selected_game}))

    assigns = Map.put(assigns, :selected_catalog_game, selected_game)

    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <div class="space-y-6">
        <header>
          <h1 class="text-2xl font-bold">Juegos</h1>
          <p class="mt-2">Disponibilidad, capacidad y condiciones de las nuevas salas.</p>
          <JuegamuchachonWeb.AdminComponents.section_nav current={:games} />
        </header>

        <.form
          for={%{}}
          action={~p"/admin/salas/configuracion"}
          method="get"
          id="game-selector"
          class="space-y-3"
        >
          <.input
            type="select"
            name="game"
            id="selected-game"
            label="Juego a configurar"
            value={@selected_game}
            options={@configured_games}
          />
          <.button>Seleccionar juego</.button>
        </.form>
        <h2 class="text-xl font-semibold" id="selected-game-title">{@selected_title}</h2>
        <section aria-labelledby="catalog-heading" class="space-y-3">
          <h2 id="catalog-heading" class="text-xl font-semibold">Estado del catálogo</h2>
          <ul class="grid gap-3 sm:grid-cols-2">
            <li
              :for={game <- @games}
              id={"admin-game-#{game.slug}"}
              class="rounded-box border border-base-300 p-4 space-y-2"
            >
              <h3 class="font-semibold">{game.title}</h3>
              <%= if Catalog.staging_example?(game) or Catalog.snake_preview?(game) or Catalog.rebulu?(game) or Catalog.que_bolas?(game) do %>
                <p>
                  {cond do
                    Catalog.snake_preview?(game) -> "En proyecto. Culebreo no está disponible."
                    Catalog.staging_example?(game) -> "Prueba temporal de staging."
                    true -> game.category
                  end} Solo chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.
                </p>
                <p>
                  {if Catalog.available?(game, :competition),
                    do: "Competición disponible",
                    else: "Competición no disponible"}
                </p>
                <p>
                  {if Catalog.available?(game, :practice),
                    do: "Práctica disponible",
                    else: "Práctica no disponible"}
                </p>
              <% else %>
                <p>No disponible</p>
              <% end %>
            </li>
          </ul>
          <p class="text-sm">
            La disponibilidad depende del juego y de los permisos de entrada. Los ajustes no publican juegos; las ofertas de Rebulú y ¡Qué Bolas! se reponen automáticamente cuando sus integraciones y modos competitivos están habilitados y hay capacidad.
          </p>
        </section>

        <section
          aria-labelledby="admission-heading"
          class="space-y-4 rounded-box border border-base-300 p-4 sm:p-6"
        >
          <h2 id="admission-heading" class="text-xl font-semibold">
            Puerta de acceso de la plataforma
          </h2>
          <p>
            Control global de mantenimiento. Cerrar la puerta impide nuevas entradas de todos los juegos; las partidas en curso terminan y las salas en espera se cancelan con devolución de sus reservas.
          </p>
          <p>
            Abrirla permite únicamente los modos habilitados de cada juego con integración disponible. No modifica los ajustes de ningún juego.
          </p>
          <p :if={@capacity_status.conflict} id="capacity-conflict" role="alert" class="text-error">
            Configuración en conflicto: {@capacity_status.allocated} salas asignadas a juegos públicos,
            total guardado de {@capacity_status.aggregate} y techo del operador de {@capacity_status.operator}.
            Se conservan los valores guardados; ajusta las asignaciones y el total, o solicita al operador revisar el techo.
          </p>
          <.form
            for={%{}}
            as={:admission}
            id="platform-admission"
            action={~p"/admin/salas/mantenimiento"}
            class="space-y-3"
          >
            <input type="hidden" name="game" value={@selected_game} />
            <.input
              type="checkbox"
              id="platform-competition-enabled"
              name="admission[competition_enabled]"
              checked={@admission.competition_enabled}
              label="Abrir puerta competitiva de la plataforma"
            />
            <.input
              type="checkbox"
              id="platform-practice-enabled"
              name="admission[practice_enabled]"
              checked={@admission.practice_enabled}
              label="Abrir puerta de Práctica de la plataforma"
            />
            <.input
              type="number"
              id="aggregate-room-count"
              name="admission[max_active_rooms]"
              value={@admission.max_active_rooms}
              label="Total de salas de la plataforma"
              min="1"
              max={@capacity_limit}
              errors={Map.get(@errors, :max_active_rooms, [])}
              aria-describedby="aggregate-capacity-help"
              required
            />
            <p id="aggregate-capacity-help" class="text-sm">
              Asignación inicial: dos salas por juego y cuatro en total para Rebulú y ¡Qué Bolas!, hasta 24 plazas competitivas cuando ambos juegos estén disponibles. No limita cuentas registradas, visitas ni Práctica. El techo del operador es de {@capacity_limit} salas; un ajuste existente que lo supere requiere revisión del operador.
            </p>
            <.button>Guardar puerta de la plataforma</.button>
          </.form>
        </section>

        <section
          class="space-y-4 rounded-box border border-base-300 p-4 sm:p-6"
          aria-labelledby="mode-heading"
        >
          <h2 id="mode-heading" class="text-xl font-semibold">
            Disponibilidad y mantenimiento del juego
          </h2>
          <p>
            Los permisos de este juego se conservan aunque la puerta de la plataforma esté cerrada.
          </p>
          <div id="admin-mode-status" role="status" class="space-y-2">
            <p>
              {if Catalog.available?(@selected_catalog_game, :competition),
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
              {if Catalog.available?(@selected_catalog_game, :practice),
                do: "Práctica habilitada para nuevas solicitudes.",
                else: "Práctica deshabilitada para nuevas solicitudes."}
            </p>
          </div>
          <.form
            for={%{}}
            as={:modes}
            id="mode-settings"
            action={~p"/admin/salas/disponibilidad"}
            class="space-y-4"
          >
            <input type="hidden" name="game" value={@selected_game} />
            <.input
              type="checkbox"
              id="competition-enabled"
              name="modes[competition_enabled]"
              checked={@game_modes.competition_enabled}
              label="Permitir nuevas entradas competitivas"
              aria-describedby="competition-help"
            />
            <p id="competition-help" class="text-sm">
              Deshabilitar la competición cancela las salas en espera y libera solo sus reservas de entrada. Las partidas en curso terminan bajo sus condiciones conservadas.
            </p>
            <.input
              type="checkbox"
              id="practice-enabled"
              name="modes[practice_enabled]"
              checked={@game_modes.practice_enabled}
              label="Permitir nuevas solicitudes de Práctica"
              aria-describedby="practice-help"
            />
            <p id="practice-help" class="text-sm">
              La Práctica ya descargada puede continuar en el dispositivo; este control no puede detenerla a distancia.
            </p>
            <.button>Guardar disponibilidad</.button>
          </.form>
        </section>

        <section
          aria-labelledby="future-heading"
          class="space-y-4 rounded-box border border-base-300 p-4 sm:p-6"
        >
          <h2 id="future-heading" class="text-xl font-semibold">Condiciones de futuras salas</h2>
          <p>
            La entrada, comisión, participantes y reglas cambian solo para nuevas ofertas. Las salas en espera y las partidas iniciadas conservan las condiciones de su oferta.
          </p>
          <.form
            for={%{}}
            as={:settings}
            id="future-room-settings"
            action={~p"/admin/salas/configuracion"}
            class="space-y-6"
          >
            <input type="hidden" name="game" value={@selected_game} />
            <fieldset id="capacity-settings" class="space-y-3">
              <legend class="font-semibold">Capacidad y participantes</legend>
              <p id="validated-room-capacity" class="text-sm">
                Límite operativo autorizado: {@capacity_limit} salas. Un aumento requiere validación operativa previa; este límite no representa capacidad medida del Juego público.
              </p>
              <p id="capacity-help" class="text-sm">
                La suma de las asignaciones de los juegos públicos debe caber en el total de la plataforma. Para ampliarla, aumenta primero el total dentro del techo del operador. Reducir el número de salas cancela las salas en espera excedentes y libera sus reservas. Las partidas en curso continúan; no se crean nuevas salas hasta respetar el límite.
              </p>
              <.input
                type="number"
                id="room-count"
                name="settings[max_active_rooms]"
                value={@values["max_active_rooms"]}
                label="Número de salas para nuevas ofertas"
                min="1"
                max={@capacity_limit}
                errors={Map.get(@errors, :max_active_rooms, [])}
                aria-describedby="validated-room-capacity capacity-help"
                required
              />
              <div class="grid gap-4 sm:grid-cols-2">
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
                  max="6"
                  errors={Map.get(@errors, :max_players, [])}
                  required
                />
              </div>
            </fieldset>

            <fieldset id="amount-settings" class="space-y-3">
              <legend class="font-semibold">Entrada y comisión</legend>
              <p class="text-sm">
                Solo chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje. La comisión se descuenta del bote antes de repartir el premio.
              </p>
              <p class="text-sm">
                La nueva entrada debe ser un importe positivo de chapitas enteras, sin fracciones.
              </p>
              <div class="grid gap-4 sm:grid-cols-2">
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
              </div>
              <input
                type="hidden"
                id="fee-calculation-version"
                name="settings[fee_version]"
                value={@values["fee_version"]}
              />
              <p :for={error <- Map.get(@errors, :fee_version, [])} class="text-error">
                Comisión: {error}
              </p>
            </fieldset>

            <.input
              :if={@selected_game == "snake-primitive"}
              type="number"
              id="future-duration"
              name="settings[duration_seconds]"
              value={@values["duration_seconds"]}
              label="Duración de futuras partidas (segundos)"
              min="30"
              max="300"
              errors={Map.get(@errors, :duration_seconds, [])}
              required
            />
            <p :if={@selected_game == "snake-primitive"} class="text-sm">
              De 30 a 300 segundos; por defecto cinco minutos. Cambia solo nuevas ofertas.
            </p>
            <fieldset id="rules-settings" class="space-y-3">
              <legend class="font-semibold">Reglas e inicio</legend>
              <.input
                type="select"
                id="future-rules"
                name="settings[rules_version]"
                value={@values["rules_version"]}
                label="Reglas compatibles para nuevas ofertas"
                options={Enum.map(@rules, &{rule_label(&1), &1})}
                errors={Map.get(@errors, :rules_version, [])}
                aria-describedby="rules-help start-help"
                required
              />
              <p id="rules-help" class="text-sm">
                {if @selected_game == "snake-primitive",
                  do:
                    "Premios adaptativos para el plantel real de 2 a 12. Todos reciben un premio positivo; eso no garantiza beneficio neto. Los empates comparten solo los puestos ocupados. Se comprueba la viabilidad de todos los planteles antes de guardar.",
                  else:
                    "La mayor puntuación gana el bote tras la comisión. Si hay empate, se reparte entre quienes empatan en la mayor puntuación."} Una partida anulada devuelve la entrada completa, sin comisión.
              </p>
              <p id="start-help" class="text-sm">
                La partida comienza a los 180 segundos desde que hay al menos 2 participantes conectados; antes si todos están listos o se llena la sala. Nuevas entradas no extienden el plazo; bajar del mínimo lo reinicia. Estar listo no es necesario al vencer el plazo.
              </p>
              <p class="text-sm">
                Las condiciones pertenecen al juego seleccionado. Este formulario no publica juegos ni habilita producción.
              </p>
            </fieldset>
            <.button>Guardar para nuevas ofertas</.button>
          </.form>
        </section>
        <section aria-labelledby="game-statistics-heading" id="game-statistics" class="space-y-3">
          <h2 id="game-statistics-heading" class="text-xl font-semibold">Actividad de este juego</h2>
          <p>
            Solo actividad real guardada de {@selected_title}. Práctica no crea partidas ni movimientos financieros.
          </p>
          <dl class="grid gap-3 sm:grid-cols-2">
            <div :for={
              {field, label} <- [
                rooms: "Salas",
                participations: "Participaciones",
                results: "Resultados guardados",
                settled: "Partidas liquidadas",
                voided: "Partidas anuladas"
              ]
            }>
              <dt>{label}</dt><dd id={"game-stat-#{field}"}>{Map.fetch!(@statistics, field)}</dd>
            </div>
            <div :for={
              {field, label} <- [
                committed_minor: "Entradas comprometidas",
                fee_minor: "Comisiones cobradas",
                prize_minor: "Premios pagados",
                refund_minor: "Entradas devueltas"
              ]
            }>
              <dt>{label}</dt><dd id={"game-stat-#{field}"}>
                {Juegamuchachon.Money.format(Map.fetch!(@statistics, field))}
              </dd>
            </div>
          </dl>
          <p class="text-sm">
            Importes originales de liquidaciones y anulaciones, incluida su comisión histórica. La configuración actual no recalcula estos totales. Chapitas gratuitas y simuladas, sin valor monetario ni canje.
          </p>
        </section>
      </div>
    </Layouts.app>
    """
  end

  defp rule_label("snake-configured-feedback-rules-v1"),
    do:
      "Culebreo · retorno explicado · Enroscamiento controlado · Impulso 1 punto/500 ms · giro según tamaño · duración configurable"

  defp rule_label("snake-configured-coiling-rules-v1"),
    do:
      "Culebreo · Enroscamiento controlado · Impulso 1 punto/500 ms · giro según tamaño · duración configurable"

  defp rule_label("snake-configured-impulso-rules-v1"),
    do:
      "Culebreo · experimento Impulso 1 punto/500 ms · giro según tamaño · duración configurable"

  defp rule_label("snake-configured-steering-rules-v1"),
    do:
      "Culebreo · premios adaptativos, impulso, colisiones y reaparición · giro según tamaño · duración configurable"

  defp rule_label("snake-configured-contact-rules-v1"),
    do:
      "Culebreo · premios adaptativos, impulso, colisiones y reaparición · duración configurable"

  defp rule_label("snake-configured-comeback-rules-v1"),
    do: "Culebreo · premios adaptativos, impulso y reaparición · duración configurable"

  defp rule_label("snake-configured-rules-v1"),
    do: "Culebreo · premios adaptativos e impulso · duración configurable"

  defp rule_label("rebulu-source-batches-fifo-v1"),
    do: "Rebulú · combinaciones, cascadas y premios adaptativos · 180 segundos"

  defp rule_label("bolas-source-logical-drop-groups-finite-pressure-v1"),
    do: "¡Qué Bolas! · puntería, grupos y premios adaptativos · 180 segundos"

  defp rule_label("fixture-rules-v1"), do: "Partida estándar · 90 segundos"
  defp rule_label("fixture-rules-short-v1"), do: "Partida breve · 10 segundos"
end
