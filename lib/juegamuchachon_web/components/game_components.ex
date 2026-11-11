defmodule JuegamuchachonWeb.GameComponents do
  use JuegamuchachonWeb, :html

  attr :contract, :map, required: true

  attr :roster_count, :integer, default: nil

  def instructions(%{contract: %{"adapter" => adapter}} = assigns)
      when adapter in ["rebulu-authoritative-v1", "bolas-authoritative-v1"] do
    assigns = assign(assigns, :bolas?, adapter == "bolas-authoritative-v1")

    assigns =
      assign(
        assigns,
        :counts,
        if(assigns.roster_count in 2..6,
          do: [assigns.roster_count],
          else: Enum.to_list(2..assigns.contract["max_players"])
        )
      )

    ~H"""
    <div id="game-instructions" class="space-y-2" data-payout-version={@contract["payout_version"]}>
      <p>
        {if @bolas?, do: "¡Qué Bolas!", else: "Rebulú"} · condiciones guardadas {@contract[
          "game_release"
        ]}. Duración: 180 segundos. Entrada: {Juegamuchachon.Money.format(@contract["entry_minor"])} chapitas de prueba gratuitas, sin valor monetario ni canje.
      </p>
      <p>
        La cuenta regresiva común de 60 segundos empieza con la segunda cuenta conectada. Comienza antes si todas las reservas siguen conectadas y Listo, o hay seis cuentas conectadas. Al comenzar se liberan reservas sin conexión y se fija el plantel real de dos a seis.
      </p>
      <p :if={!@bolas?}>
        Intercambia piezas vecinas para formar líneas de tres. Cuatro en vertical crean un limpiafila; cuatro en horizontal, un limpiacolumna. Los cruces crean una explosión local; cinco o más en línea, un limpiacolor. Toca un poder para activarlo. Cada minuto las nuevas piezas pasan de cuatro a cinco y seis tipos.
      </p>
      <p :if={@bolas?}>
        Apunta y dispara para unir tres o más bolas del mismo color. Los grupos sin soporte caen y suman puntos una sola vez. Bomba, limpiafila y congelación conservan sus efectos; congelar detiene el descenso, no el reloj. Cada minuto el descenso ordinario pasa de 3 a 2,5 y 2 segundos; el relleno urgente es independiente. Cruzar la línea de peligro termina tu juego y fija tus puntos. La partida sigue hasta 0:00, sin reinicio ni otra Entrada.
      </p>
      <p>
        Tu tablero es privado. Compartes la apertura y el reloj con los participantes; las jugadas y los futuros rellenos pueden divergir. El menú y las animaciones no pausan ni amplían el tiempo.
      </p>
      <p>{payout_rule(@contract["payout_version"])}</p>
      <div id="adaptive-prize-schedules" class="max-w-full overflow-x-auto">
        <table class="table">
          <caption>
            Premios guardados según el plantel real al inicio; precisión {if @contract[
                                                                               "precision_minor"
                                                                             ] == 100,
                                                                             do:
                                                                               "en chapitas enteras",
                                                                             else: "en centésimas"}
          </caption>
          <thead>
            <tr>
              <th>Participantes</th><th>Premios del primero al último</th><th>Comisión única</th>
            </tr>
          </thead>
          <tbody>
            <tr :for={n <- @counts} id={"prize-schedule-#{n}"}>
              <th>{n} participantes</th><td>{rebulu_schedule_text(@contract, n)}</td><td>
                {Juegamuchachon.Money.format(
                  div(n * @contract["entry_minor"] * @contract["fee_basis_points"], 10_000)
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        En un empate se comparten solo los premios de los puestos ocupados; las centésimas restantes siguen el identificador de cuenta ascendente guardado. Si todos los participantes empatan, incluso con cero puntos, corresponden 85 chapitas por cuenta con la Entrada inicial de 100 chapitas y la comisión inicial de 15%. Neto = Premio menos Entrada; un Premio menor que la Entrada representa pérdida neta.
      </p>
    </div>
    """
  end

  def instructions(%{contract: %{"adapter" => "snake-preview-v1"}} = assigns) do
    ~H"""
    <div class="space-y-2" id="game-instructions" data-payout-version={@contract["payout_version"]}>
      <p>Culebreo · condiciones guardadas de la vista previa 0.1.0.</p>
      <p>
        Duración: {div(@contract["duration_ms"], 1000)} segundos. Entrada: 100 chapitas. Comisión: 15%.
      </p>
      <p>
        Mueve el puntero sobre la Arena o toca una dirección para dirigir la cabeza; mantén tus teclas de giro para cambiar de rumbo. La serpiente avanza sin detenerse. Dirige la cabeza para recoger comida de un punto. Todas las serpientes avanzan a la misma velocidad; la masa ganada alarga el cuerpo y determina tu puntuación final. El cuerpo inicial vale cero puntos.
      </p>
      <p>
        Premios: 120 y 50 chapitas; con puntuaciones iguales, incluidas dos puntuaciones cero, 85 chapitas para cada jugador. Comisión de la casa: 30 chapitas por partida.
      </p>
      <p>
        Estas condiciones guardadas no incluyen impulso, colisiones con cuerpos y borde, Reaparición ni otros tamaños de sala. Cruzar el borde no tiene consecuencia en esta partida. Práctica local permite aprender el juego actual contra bots, sin Entrada, premios ni cambios de saldo.
      </p>
    </div>
    """
  end

  def instructions(%{contract: %{"payout_version" => "snake-adaptive-v1"}} = assigns) do
    assigns =
      assign(
        assigns,
        :counts,
        if(assigns.roster_count in 2..12,
          do: [assigns.roster_count],
          else: Enum.to_list(2..assigns.contract["max_players"])
        )
      )

    ~H"""
    <div class="space-y-2" id="game-instructions" data-payout-version={@contract["payout_version"]}>
      <p>
        Culebreo · candidata {@contract["game_release"]} · {if @contract["rules_version"] in [
                                                                 "snake-configured-contact-rules-v1",
                                                                 "snake-configured-steering-rules-v1",
                                                                 "snake-configured-impulso-rules-v1",
                                                                 "snake-configured-coiling-rules-v1",
                                                                 "snake-configured-feedback-rules-v1"
                                                               ],
                                                               do: "juego completo",
                                                               else:
                                                                 "condiciones guardadas de una versión anterior"}.
      </p>
      <p>
        Duración: {div(@contract["duration_ms"], 1000)} segundos. Entrada: {Juegamuchachon.Money.format(
          @contract["entry_minor"]
        )}.
      </p>
      <p>
        Mueve el puntero o toca una dirección para dirigir la cabeza. Tus teclas de giro permiten cambiar de rumbo. Todas las serpientes avanzan a igual velocidad ordinaria; recoger comida de un punto alarga el cuerpo y suma masa ganada. El cuerpo inicial vale cero puntos.
      </p>
      <p :if={@contract["movement_version"] == "size-aware-radius-v1"} id="snake-steering-rules">
        Al crecer, giras en arcos más amplios, con un límite que conserva el control cerca del borde. Puedes cruzar tu propio cuerpo y dar vueltas amplias. Una serpiente muy larga todavía puede seguir su cuerpo en una vuelta amplia.
      </p>
      <p :if={@contract["movement_version"] == "coil-radius-v1"} id="snake-coiling-rules">
        Al crecer, el giro se amplía suavemente hasta un límite. Con suficiente cuerpo puedes mantener un Enroscamiento en ambos sentidos y cruzar tu propio cuerpo sin perder masa. Mantén una tecla de giro, apunta alrededor de tu cabeza o gira la palanca táctil; al soltar el giro conservas el rumbo. El Impulso consume masa y puede abrir la curva.
      </p>
      <p>
        La Arena conserva un área proporcional al plantel inicial. La cámara sigue tu cabeza y mantiene legibles la serpiente y la comida.
      </p>
      <p>
        Mantén tu tecla de impulso o el botón Impulso para acelerar de {@contract["speed_per_second"]} a {@contract[
          "boost_speed_per_second"
        ]} unidades por segundo. Cada {@contract["boost_quantum_ms"]} ms de impulso cuestan {@contract[
          "boost_cost_mass"
        ]} punto de masa ganada, pagado antes de acelerar. El tiempo pagado se conserva al soltar; un primer toque corto también paga un punto entero. Nunca gasta chapitas. Sin masa ni tiempo pagado, vuelves a la velocidad normal. La masa gastada desaparece y acorta el cuerpo.
      </p>
      <p :if={@contract["collision_version"]} id="snake-comeback-rules">
        Cruzar el borde causa pérdida de masa y Reaparición sin otra Entrada. Conservas 0% hasta el primer 20% del tiempo; después aumenta de forma lineal hasta 20%, 40%, 60% y 70% al 40%, 60%, 80% y 100% del tiempo. Se redondea hacia abajo sobre tu masa actual. La mitad entera de la pérdida queda como comida de colisión con su valor visible; el resto desaparece.
        Regresas con el cuerpo correspondiente a tu masa y dos segundos de protección: puedes dirigir, sin recoger comida, dañar ni bloquear. El reloj continúa.
      </p>
      <p :if={@contract["contact_version"]} id="snake-contact-rules">
        Puedes cruzar tu propio cuerpo. Tu cabeza contra otro cuerpo vulnerable causa pérdida y Reaparición; si dos cabezas se tocan, ambas pierden una sola vez, sin prioridad por tamaño. El movimiento normal y el impulso respetan estos contactos. Las serpientes protegidas no dañan ni bloquean. El servidor resuelve los contactos de cada actualización antes de recoger comida.
      </p>
      <p>{payout_rule(@contract["payout_version"])}</p>
      <div id="adaptive-prize-schedules" class="max-w-full overflow-x-auto">
        <p :if={is_nil(@roster_count)}>
          Antes de comprometer tu Entrada: se aplica únicamente la fila del número real de participantes al inicio. Las plazas vacías no financian premios.
        </p>
        <p :if={@roster_count}>
          Plantel fijado: {@roster_count} participantes. Premios ordinarios según sus puestos:
        </p>
        <table class="table">
          <caption>
            Premios según el plantel real; precisión ordinaria {if @contract["precision_minor"] == 100,
              do: "en chapitas enteras",
              else: "en centésimas"}
          </caption>
          <thead>
            <tr>
              <th>Participantes</th><th>Premios del primero al último</th><th>Comisión única</th>
            </tr>
          </thead>
          <tbody>
            <tr :for={n <- @counts} id={"prize-schedule-#{n}"}>
              <th>{n} participantes</th><td>{schedule_text(@contract, n)}</td>
              <td>
                {Juegamuchachon.Money.format(
                  div(n * @contract["entry_minor"] * @contract["fee_basis_points"], 10_000)
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        En un empate se comparten solo los premios de los puestos ocupados; el siguiente puesto salta ese bloque. Las centésimas del empate siguen el orden guardado de participantes. Recibir Premio no garantiza recuperar la Entrada ni obtener beneficio neto.
      </p>
      <p>
        Estas son las condiciones guardadas de esta Partida.
        <span :if={@contract["contact_version"]}>Incluye colisiones con cabezas, cuerpos y borde, pérdida de masa y Reaparición protegida.</span>
        <span :if={@contract["collision_version"] && !@contract["contact_version"]}>Incluye pérdida de masa y Reaparición protegida al cruzar el borde; los contactos con cuerpos y cabezas siguen pendientes en estas condiciones.</span>
        <span :if={!@contract["collision_version"]}>Los contactos con cuerpos y borde y la Reaparición siguen pendientes en estas condiciones.</span>
        Práctica local permite aprender el juego actual contra bots, sin Entrada, premios ni cambios de saldo.
      </p>
    </div>
    """
  end

  def instructions(assigns) do
    ~H"""
    <div class="space-y-2" id="game-instructions" data-payout-version={@contract["payout_version"]}>
      <p>Duración: {div(@contract["duration_ms"], 1000)} segundos.</p>
      <p>
        Usa Izquierda y Derecha, o las flechas del teclado, para moverte. Cada paso suma un punto; al llegar al borde, cambia de dirección para seguir sumando. Detener, o soltar una flecha, frena el movimiento.
      </p>
      <p>
        Tras {div(@contract["inactivity_ms"], 1000)} segundos sin pulsar un control, te detienes. Pulsa de nuevo para continuar.
      </p>
      <p :if={@contract["collision_version"]} id="snake-comeback-rules">
        Cruzar el borde causa pérdida de masa y Reaparición sin otra Entrada. Conservas 0% hasta el primer 20% del tiempo; después aumenta de forma lineal hasta 20%, 40%, 60% y 70% al 40%, 60%, 80% y 100% del tiempo. Se redondea hacia abajo sobre tu masa actual. La mitad entera de la pérdida queda como comida de colisión con su valor visible; el resto desaparece.
        Regresas con el cuerpo correspondiente a tu masa y dos segundos de protección: puedes dirigir, sin recoger comida, dañar ni bloquear. El reloj continúa.
      </p>
      <p>{payout_rule(@contract["payout_version"])}</p>
    </div>
    """
  end

  defp schedule_text(c, n),
    do:
      Juegamuchachon.Games.SnakeAdaptiveProfile.schedule(c, n)
      |> Enum.map(&Juegamuchachon.Money.format/1)
      |> Enum.join(" / ")

  defp rebulu_schedule_text(c, n),
    do:
      Juegamuchachon.Games.AdaptivePayout.schedule(c, n)
      |> Enum.map(&Juegamuchachon.Money.format/1)
      |> Enum.join(" / ")

  def payout_rule(version) when version in ["rebulu-adaptive-v1", "bolas-adaptive-v1"],
    do:
      "La Puntuación de partida decide el puesto. El Premio usa el reparto adaptativo guardado y el plantel real; los empates comparten los premios de los puestos ocupados. La Comisión de la casa se cobra una sola vez sobre el Bote: 15% en las condiciones iniciales."

  def payout_rule("snake-adaptive-v1"),
    do:
      "La masa ganada decide la clasificación. Cada participante recibe un Premio positivo según el plantel real y los puestos ocupados; los empates comparten solo sus premios. La comisión se cobra una sola vez sobre el Bote."

  def payout_rule("snake-duel-v1"),
    do:
      "La masa ganada decide el puesto: premios de 120 y 50 chapitas. Con masa igual, incluso cero, cada jugador recibe 85 chapitas. Comisión de la casa: 30 chapitas una sola vez."

  def payout_rule("fixture-highest-score-v1"),
    do:
      "La mayor puntuación gana el bote tras la comisión de la casa. Si hay empate en esa puntuación, se comparte el premio entre quienes la alcanzaron."

  def payout_rule("fixture-equal-v1"),
    do: "Esta partida conserva el reparto igualitario de prueba entre todos los participantes."

  def payout_rule(_), do: "Se conservan las condiciones originales de la partida."
end
