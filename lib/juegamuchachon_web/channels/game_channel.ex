defmodule JuegamuchachonWeb.GameChannel do
  @moduledoc false
  use Phoenix.Channel, log_join: false, log_handle_in: false
  alias Juegamuchachon.{Games, GameRuntime}
  @impl true
  def join("game:" <> id, payload, socket) when payload == %{} do
    identity = Map.take(socket.assigns, [:user_id, :session_id])

    with true <- GameRuntime.enabled?(),
         {:ok, state} <- GameRuntime.subscribe(identity, id, self()) do
      Process.send_after(self(), :authorize, 1000)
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
      {:ok, response} -> {:reply, {:ok, response}, socket}
      {:error, :unauthorized} -> {:stop, :normal, {:error, %{reason: "unauthorized"}}, socket}
      {:error, reason} -> {:reply, {:error, %{reason: Atom.to_string(reason)}}, socket}
    end
  end

  @impl true
  def handle_info({:game_state, state}, socket) do
    if GameRuntime.enabled?() and
         match?({:ok, _}, Games.authorize(socket.assigns.identity, socket.assigns.match_id)) do
      push(socket, "state", state)
      {:noreply, socket}
    else
      {:stop, :normal, socket}
    end
  end

  def handle_info(:authorize, socket) do
    if GameRuntime.enabled?() and
         match?({:ok, _}, Games.authorize(socket.assigns.identity, socket.assigns.match_id)) do
      Process.send_after(self(), :authorize, 1000)
      {:noreply, socket}
    else
      {:stop, :normal, socket}
    end
  end

  defp now, do: System.monotonic_time(:millisecond)
end
