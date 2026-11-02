defmodule JuegamuchachonWeb.GameChannel do
  @moduledoc false
  use Phoenix.Channel, log_join: false, log_handle_in: false
  alias Juegamuchachon.{Games, GameRuntime}
  @impl true
  def join("game:" <> id, payload, socket) when payload == %{} do
    identity = Map.take(socket.assigns, [:user_id, :session_id])

    with true <- GameRuntime.enabled?(),
         {:ok, state} <- GameRuntime.subscribe(identity, id, self()) do
      schedule(state)
      {:ok, state, assign(socket, match_id: id, identity: identity, window: now(), requests: 0)}
    else
      _ -> {:error, %{reason: "unauthorized"}}
    end
  end

  def join(_, _, _), do: {:error, %{reason: "unauthorized"}}
  @impl true
  def handle_in(event, payload, socket) do
    time = now()

    {window, requests} =
      if time - socket.assigns.window >= 1000,
        do: {time, 0},
        else: {socket.assigns.window, socket.assigns.requests}

    socket = assign(socket, window: window, requests: requests + 1)

    result =
      cond do
        requests >= 60 ->
          {:error, :rate_limited}

        not GameRuntime.enabled?() ->
          {:error, :unauthorized}

        event == "input" ->
          GameRuntime.input(socket.assigns.identity, socket.assigns.match_id, payload)

        event == "snapshot" and payload == %{} ->
          GameRuntime.view(socket.assigns.identity, socket.assigns.match_id)

        true ->
          {:error, :invalid_input}
      end

    case result do
      {:ok, response} ->
        if response["status"] in ["pending_settlement", "settled", "interrupted", "refunded"],
          do: Process.send_after(self(), :terminal_close, 0)

        {:reply, {:ok, response}, socket}

      {:error, :unauthorized} ->
        close_or_terminal(socket)

      {:error, reason} ->
        {:reply, {:error, %{reason: Atom.to_string(reason)}}, socket}
    end
  end

  @impl true
  def handle_info({:game_state, state, sent_at}, socket) when is_integer(sent_at) do
    started = System.monotonic_time()
    result = deliver(state, socket)

    :telemetry.execute(
      [:juegamuchachon, :game, :channel_delivery],
      %{duration: System.monotonic_time() - started, queue_delay: max(started - sent_at, 0)},
      %{match_id: socket.assigns.match_id}
    )

    result
  end

  def handle_info({:game_state, state}, socket), do: deliver(state, socket)

  def handle_info(:terminal_close, socket), do: {:stop, :normal, socket}

  def handle_info(:authorize, socket) do
    result =
      if GameRuntime.enabled?(),
        do: GameRuntime.view(socket.assigns.identity, socket.assigns.match_id),
        else: {:error, :unauthorized}

    case result do
      {:ok, %{"status" => "running"} = state} ->
        schedule(state)
        {:noreply, socket}

      {:ok, state} ->
        # A terminal snapshot may have been skipped for a slow mailbox. Durable
        # read-back also closes that channel instead of polling forever.
        push(socket, "state", state)
        {:stop, :normal, socket}

      _ ->
        {:stop, :normal, socket}
    end
  end

  defp deliver(state, socket) do
    with true <- GameRuntime.enabled?(),
         {:ok, match} <- Games.authorize(socket.assigns.identity, socket.assigns.match_id) do
      result =
        if state["status"] == "running" and match.status == "running",
          do: {:ok, state},
          else: GameRuntime.view(socket.assigns.identity, socket.assigns.match_id)

      case result do
        {:ok, current} ->
          push(socket, "state", current)

          if current["status"] == "running",
            do: {:noreply, socket},
            else: {:stop, :normal, socket}

        _ ->
          {:stop, :normal, socket}
      end
    else
      _ -> {:stop, :normal, socket}
    end
  end

  defp close_or_terminal(socket) do
    with true <- GameRuntime.enabled?(),
         {:ok, %{"status" => status} = state} <-
           GameRuntime.view(socket.assigns.identity, socket.assigns.match_id),
         true <- status in ["pending_settlement", "settled", "refunded", "interrupted"] do
      # Input and a finite ending can race. A still-authorized owner receives
      # the saved decision before closure; revoked or foreign sessions get none.
      push(socket, "state", state)
      {:stop, :normal, {:error, %{reason: "finished"}}, socket}
    else
      _ -> {:stop, :normal, {:error, %{reason: "unauthorized"}}, socket}
    end
  end

  defp schedule(%{"status" => "running"}), do: Process.send_after(self(), :authorize, 1000)
  defp schedule(_), do: Process.send_after(self(), :terminal_close, 0)

  defp now, do: System.monotonic_time(:millisecond)
end
