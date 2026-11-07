defmodule JuegamuchachonWeb.GameChannel do
  @moduledoc false
  use Phoenix.Channel, log_join: false, log_handle_in: false
  alias Juegamuchachon.{Diagnostics, Games, GameRuntime}
  alias Juegamuchachon.Benchmarks.ProducerCapture
  @impl true
  def join("game:" <> id, payload, socket) when is_map(payload) and map_size(payload) <= 1 do
    identity = Map.take(socket.assigns, [:user_id, :session_id])
    diagnostic = diagnostic_context(socket, payload, id)
    started = now()

    with true <- Map.keys(payload) -- ["diagnostic"] == [],
         true <- GameRuntime.enabled?(),
         {:ok, state} <- GameRuntime.subscribe(identity, id, self(), diagnostic) do
      diagnostic = response_context(state, diagnostic)
      schedule(state)
      Diagnostics.record(diagnostic, "reply_queued", %{duration_ms: max(now() - started, 0)})

      reply = Map.delete(state, "diagnostic")

      state =
        if diagnostic && Map.has_key?(diagnostic, :connection_id),
          do:
            Map.put(
              reply,
              "diagnostic",
              Map.take(diagnostic, [:run_id, :socket_id])
              |> Map.new(fn {k, v} -> {Atom.to_string(k), v} end)
            ),
          else: reply

      socket =
        assign(socket,
          match_id: id,
          identity: identity,
          diagnostic: diagnostic,
          window: now(),
          requests: 0
        )

      if capture = ProducerCapture.handle() do
        ProducerCapture.connection(capture, id, identity.user_id, self())
        ProducerCapture.reply(capture, socket, state, 4)
      end

      {:ok, state, socket}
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

        if capture = ProducerCapture.handle(),
          do: ProducerCapture.reply(capture, socket, response, 5)

        {:reply, {:ok, response}, socket}

      {:error, :unauthorized} ->
        close_or_terminal(socket)

      {:error, :unavailable} ->
        close_or_terminal(socket, :unavailable)

      {:error, reason} ->
        {:reply, {:error, %{reason: Atom.to_string(reason)}}, socket}
    end
  end

  @impl true
  def handle_info({:game_state, state, sent_at}, socket) when is_integer(sent_at) do
    started = System.monotonic_time()
    capture = ProducerCapture.handle()
    delivered = deliver(state, socket, capture)

    :telemetry.execute(
      [:juegamuchachon, :game, :channel_delivery],
      %{
        duration: (ended = System.monotonic_time()) - started,
        queue_delay: max(started - sent_at, 0)
      },
      %{match_id: socket.assigns.match_id}
    )

    if capture do
      {result, flags, payload} = delivered
      ProducerCapture.delivery(capture, socket, payload, started, ended, flags)
      result
    else
      delivered
    end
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

        if capture = ProducerCapture.handle(),
          do: ProducerCapture.reply(capture, socket, state, 6)

        {:stop, :normal, socket}

      _ ->
        {:stop, :normal, socket}
    end
  end

  defp deliver(state, socket, capture \\ nil) do
    with true <- GameRuntime.enabled?(),
         {:ok, match} <- Games.authorize(socket.assigns.identity, socket.assigns.match_id) do
      result =
        if state["status"] == "running" and match.status == "running",
          do: {:ok, state},
          else: GameRuntime.view(socket.assigns.identity, socket.assigns.match_id)

      case result do
        {:ok, current} ->
          push(socket, "state", current)

          result =
            if current["status"] == "running",
              do: {:noreply, socket},
              else: {:stop, :normal, socket}

          if capture,
            do: {result, if(current["status"] == "running", do: 1, else: 17), current},
            else: result

        _ ->
          if capture, do: {{:stop, :normal, socket}, 8, state}, else: {:stop, :normal, socket}
      end
    else
      _ -> if capture, do: {{:stop, :normal, socket}, 8, state}, else: {:stop, :normal, socket}
    end
  end

  defp close_or_terminal(socket, fallback \\ :unauthorized) do
    with true <- GameRuntime.enabled?(),
         true <- fallback != :unavailable or durable_terminal?(socket),
         {:ok, %{"status" => status} = state} <-
           GameRuntime.view(socket.assigns.identity, socket.assigns.match_id),
         true <- status in ["pending_settlement", "settled", "refunded", "interrupted"] do
      # Input and a finite ending can race. A still-authorized owner receives
      # the saved decision before closure; revoked or foreign sessions get none.
      push(socket, "state", state)
      if capture = ProducerCapture.handle(), do: ProducerCapture.reply(capture, socket, state, 7)
      {:stop, :normal, {:error, %{reason: "finished"}}, socket}
    else
      _ ->
        if fallback == :unavailable,
          do: {:reply, {:error, %{reason: "unavailable"}}, socket},
          else: {:stop, :normal, {:error, %{reason: "unauthorized"}}, socket}
    end
  end

  defp durable_terminal?(socket) do
    case Games.authorize(socket.assigns.identity, socket.assigns.match_id) do
      {:ok, %{status: status}}
      when status in ["pending_settlement", "settled", "refunded", "interrupted"] ->
        true

      _ ->
        false
    end
  end

  defp schedule(%{"status" => "running"}), do: Process.send_after(self(), :authorize, 1000)
  defp schedule(_), do: Process.send_after(self(), :terminal_close, 0)

  defp now, do: System.monotonic_time(:millisecond)

  @impl true
  def terminate(_reason, socket) do
    Diagnostics.record(socket.assigns[:diagnostic], "channel_closed")
    :ok
  end

  defp response_context(%{"diagnostic" => context}, _fallback) do
    Map.new(
      for key <- ~w(game game_release mode run_id match_id rules_version connection_id socket_id)a,
          Map.has_key?(context, Atom.to_string(key)),
          do: {key, context[Atom.to_string(key)]}
    )
  end

  defp response_context(_, fallback), do: fallback

  defp diagnostic_context(socket, payload, id) do
    with %{"context" => token, "connection_id" => connection} = metadata <- payload["diagnostic"],
         true <- Map.keys(metadata) -- ["context", "connection_id"] == [],
         true <- Juegamuchachon.Diagnostics.Envelope.id?(connection),
         {:ok, %{mode: "match"} = context} <-
           Diagnostics.verify_context(token, socket.assigns.user_id, id) do
      Map.merge(context, %{
        connection_id: connection,
        socket_id: socket.private[:diagnostic_socket_id]
      })
    else
      _ ->
        %{
          mode: "match",
          run_id: socket.private[:diagnostic_socket_id],
          socket_id: socket.private[:diagnostic_socket_id],
          match_id: id,
          game: "pending",
          game_release: "pending"
        }
    end
  end
end
