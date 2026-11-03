defmodule JuegamuchachonWeb.GameComponents do
  use JuegamuchachonWeb, :html

  attr :contract, :map, required: true

  def instructions(%{contract: %{"adapter" => "snake-preview-v1"}} = assigns) do
    ~H"""
    <div class="space-y-2" id="game-instructions" data-payout-version={@contract["payout_version"]}>
      <p>Serpientes · candidata 0.1.0 · vista previa incompleta.</p>
      <p>
        Duración: {div(@contract["duration_ms"], 1000)} segundos. Entrada: 100 chapitas. Comisión: 15%.
      </p>
      <p>
        Mueve el puntero sobre la Arena o toca una dirección para dirigir la cabeza; mantén las flechas izquierda o derecha para girar. La serpiente avanza sin detenerse. Dirige la cabeza para recoger comida de un punto. Todas las serpientes avanzan a la misma velocidad; la masa ganada alarga el cuerpo y determina tu puntuación final. El cuerpo inicial vale cero puntos.
      </p>
      <p>
        Premios: 120 y 50 chapitas; con puntuaciones iguales, incluidas dos puntuaciones cero, 85 chapitas para cada jugador. Comisión de la casa: 30 chapitas por partida.
      </p>
      <p>
        Faltan impulso, colisiones con cuerpos y borde, reaparición, controles avanzados, otros tamaños de sala y Práctica. Cruzar el borde aún no tiene consecuencia. Esta vista previa está confinada al desarrollo aislado.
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
      <p>{payout_rule(@contract["payout_version"])}</p>
    </div>
    """
  end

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
