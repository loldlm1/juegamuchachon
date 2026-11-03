defmodule JuegamuchachonWeb.GameComponents do
  use JuegamuchachonWeb, :html

  attr :contract, :map, required: true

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

  def payout_rule("fixture-highest-score-v1"),
    do:
      "La mayor puntuación gana el bote tras la comisión de la casa. Si hay empate en esa puntuación, se comparte el premio entre quienes la alcanzaron."

  def payout_rule("fixture-equal-v1"),
    do: "Esta partida conserva el reparto igualitario de prueba entre todos los participantes."

  def payout_rule(_), do: "Se conservan las condiciones originales de la partida."
end
