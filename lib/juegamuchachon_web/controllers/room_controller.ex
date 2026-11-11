defmodule JuegamuchachonWeb.RoomController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.{Rooms, RateLimit}

  def join(conn, %{"id" => id, "join" => attrs}) do
    perform(conn, id, :join, attrs)
  end

  def join(conn, _), do: invalid(conn)

  def leave(conn, %{"id" => id, "leave" => attrs}) do
    perform(conn, id, :leave, attrs)
  end

  def leave(conn, _), do: invalid(conn)

  defp perform(conn, id, action, attrs) do
    if RateLimit.allow?({:room_command, conn.assigns.current_scope.user.id}, 60) do
      case command(conn, id, action, attrs) do
        {:ok, %{participation: participation}} ->
          message =
            cond do
              action == :leave ->
                "Reserva liberada sin comisión."

              participation.status == "waiting" ->
                "Entrada y plaza reservadas."

              participation.status == "running" ->
                "Partida iniciada. Tu entrada quedó comprometida una vez."

              true ->
                "Solicitud ya procesada; consulta tu participación. No se reservó una nueva plaza."
            end

          conn
          |> put_flash(:info, message)
          |> redirect(to: if(action == :join, do: ~p"/salas/#{id}", else: ~p"/salas"))

        {:error, :presentation_retired} ->
          conn
          |> put_status(:forbidden)
          |> text(
            "Culebreo no disponible. Puedes consultar tu historial o liberar una reserva anterior."
          )

        {:error, :username_required} ->
          conn
          |> put_flash(:error, "Elige tu nombre de usuario para competir.")
          |> redirect(to: ~p"/users/username")

        {:error, reason} ->
          conn |> put_flash(:error, error_message(reason)) |> redirect(to: ~p"/salas")
      end
    else
      conn |> put_status(:too_many_requests) |> text("Demasiados intentos. Intenta más tarde.")
    end
  end

  # Keep denied entries inside the existing budget. Reuse the bounded read's
  # session/UUID checks and database-unavailable handling without admitting or
  # acquiring a lease. Leave commands retain their ordinary domain path.
  defp command(conn, id, :join, attrs) do
    case Rooms.snapshot(get_session(conn, :user_token), id) do
      {:ok, %{room: %{game_key: "snake-primitive"}}} ->
        {:error, :presentation_retired}

      {:error, :temporarily_unavailable} ->
        {:error, :room_unavailable}

      {:ok, _} ->
        Rooms.join(conn.assigns.current_scope, id, attrs)

      {:error, reason} when reason in [:not_found, :invalid_state] ->
        {:error, :room_unavailable}

      {:error, reason} ->
        {:error, reason}
    end
  end

  defp command(conn, id, action, attrs),
    do: apply(Rooms, action, [conn.assigns.current_scope, id, attrs])

  defp invalid(conn), do: conn |> put_status(:unprocessable_entity) |> text("Solicitud inválida.")

  def error_message(:insufficient_funds),
    do: "Saldo disponible insuficiente para reservar la entrada."

  def error_message(:insufficient_capacity),
    do: "No hay capacidad de saldo suficiente para recibir el premio máximo de esta sala."

  def error_message(:room_full),
    do: "Sala llena. Permanece en el lobby y elige otra sala manualmente."

  def error_message(:already_participating), do: "Ya tienes una participación competitiva activa."

  def error_message(:quote_mismatch),
    do: "La oferta no corresponde a esta sala. Revisa sus condiciones."

  def error_message(:already_started),
    do: "La partida ya comenzó. La entrada no puede liberarse como reserva."

  def error_message(:already_left),
    do: "Esta participación ya terminó. No se liberó una segunda reserva."

  def error_message(:not_participant), do: "Solo puedes liberar tu propia participación."
  def error_message(:room_unavailable), do: "Sala no disponible. Elige otra sala manualmente."

  def error_message(:unsupported_contract),
    do: "Esta sala no permite iniciar el ejemplo. Elige otra sala."

  def error_message(:competition_disabled),
    do: "Competición deshabilitada para nuevas entradas. Las partidas en curso continúan."

  def error_message(_), do: "Solicitud inválida. Revisa la sala y vuelve a intentarlo."
end
