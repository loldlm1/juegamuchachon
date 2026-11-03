defmodule JuegamuchachonWeb.AdminRoomSettingsHTML do
  use JuegamuchachonWeb, :html
  alias Juegamuchachon.Catalog

  def edit(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <div class="space-y-6">
        <header>
          <h1 class="text-2xl font-bold">Juegos</h1>
          <p class="mt-2">Disponibilidad, capacidad y condiciones de las nuevas salas.</p>
          <JuegamuchachonWeb.AdminComponents.section_nav current={:games} />
        </header>

        <section aria-labelledby="catalog-heading" class="space-y-3">
          <h2 id="catalog-heading" class="text-xl font-semibold">Estado del catálogo</h2>
          <ul class="grid gap-3 sm:grid-cols-2">
            <li
              :for={game <- @games}
              id={"admin-game-#{game.slug}"}
              class="rounded-box border border-base-300 p-4 space-y-2"
            >
              <h3 class="font-semibold">{game.title}</h3>
              <%= if Catalog.staging_example?(game) do %>
                <p>
                  Prueba temporal de staging. Solo chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.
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
            La disponibilidad depende del juego y de los permisos de entrada. Guardar estos ajustes no publica juegos ni crea salas.
          </p>
        </section>

        <section
          class="space-y-4 rounded-box border border-base-300 p-4 sm:p-6"
          aria-labelledby="mode-heading"
        >
          <h2 id="mode-heading" class="text-xl font-semibold">Disponibilidad y mantenimiento</h2>
          <div id="admin-mode-status" role="status" class="space-y-2">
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
          <.form
            for={%{}}
            as={:modes}
            id="mode-settings"
            action={~p"/admin/salas/disponibilidad"}
            class="space-y-4"
          >
            <.input
              type="checkbox"
              id="competition-enabled"
              name="modes[competition_enabled]"
              checked={@availability.competition_enabled}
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
              checked={@availability.practice_enabled}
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
            <fieldset id="capacity-settings" class="space-y-3">
              <legend class="font-semibold">Capacidad y participantes</legend>
              <p id="validated-room-capacity" class="text-sm">
                Límite operativo autorizado: {@capacity_limit} salas. Un aumento requiere validación operativa previa; este límite no representa capacidad medida del Juego público.
              </p>
              <p id="capacity-help" class="text-sm">
                Reducir el número de salas cancela las salas en espera excedentes y libera sus reservas. Las partidas en curso continúan; no se crean nuevas salas hasta respetar el límite.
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
                  max="12"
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
                La mayor puntuación gana el bote tras la comisión. Si hay empate, se reparte entre quienes empatan en la mayor puntuación. Una partida anulada devuelve la entrada completa, sin comisión.
              </p>
              <p id="start-help" class="text-sm">
                La partida comienza a los 180 segundos desde que hay al menos 2 participantes conectados; antes si todos están listos o se llena la sala. Nuevas entradas no extienden el plazo; bajar del mínimo lo reinicia. Estar listo no es necesario al vencer el plazo.
              </p>
              <p class="text-sm">
                Estas reglas pertenecen al ejemplo temporal de staging; su ejecución permanece deshabilitada en producción.
              </p>
            </fieldset>
            <.button>Guardar para nuevas ofertas</.button>
          </.form>
        </section>
      </div>
    </Layouts.app>
    """
  end

  defp rule_label("fixture-rules-v1"), do: "Partida estándar · 90 segundos"
  defp rule_label("fixture-rules-short-v1"), do: "Partida breve · 10 segundos"
end
