defmodule JuegamuchachonWeb.GameSocket do
  @moduledoc false
  use Phoenix.Socket, log: false, max_channels_per_transport: 1
  channel "game:*", JuegamuchachonWeb.GameChannel

  # Phoenix's endpoint accepts a frame cap but not Bandit's fragment-size key.
  # WebSock calls this after reassembly; enforce the gameplay payload cap before
  # JSON decoding/channel dispatch as well. Bandit bounds assembly separately.
  defoverridable handle_in: 2
  @impl true
  def handle_in({payload, _}, state) when is_binary(payload) and byte_size(payload) > 4096,
    do: {:stop, :normal, 1009, state}

  def handle_in(message, state), do: super(message, state)
  @impl true
  def connect(params, socket, %{session: session}) when is_map(session) and is_map(params) do
    diagnostic = Juegamuchachon.Diagnostics.socket_context(Juegamuchachon.Diagnostics.id())
    started = System.monotonic_time(:millisecond)
    Juegamuchachon.Diagnostics.record(diagnostic, "auth_start")

    with true <- Map.keys(params) -- ["_csrf_token", "vsn"] == [],
         true <- Juegamuchachon.GameRuntime.enabled?(),
         {:ok, identity} <- Juegamuchachon.Games.authenticate(session["user_token"]) do
      Juegamuchachon.Diagnostics.record(diagnostic, "auth_ok", %{
        duration_ms: max(System.monotonic_time(:millisecond) - started, 0)
      })

      {:ok, put_in(assign(socket, identity).private[:diagnostic_socket_id], diagnostic.socket_id)}
    else
      _ ->
        Juegamuchachon.Diagnostics.record(diagnostic, "auth_rejected", %{reason: "rejected"})
        :error
    end
  rescue
    _ -> :error
  end

  def connect(_, _, _), do: :error
  @impl true
  def id(socket), do: Juegamuchachon.Games.session_topic(socket.assigns.session_id)

  # Phoenix also verifies the signed session's CSRF token during the handshake.
  # Keep an exact origin policy even in the local fixture harness.
  def allowed_origin?(%URI{} = uri) do
    options = JuegamuchachonWeb.Endpoint.config(:check_origin)
    origins = if is_list(options), do: options, else: local_origins()

    uri.userinfo == nil and uri.query == nil and uri.fragment == nil and
      uri.path in [nil, "", "/"] and
      Enum.any?(origins, fn origin ->
        expected = URI.parse(origin)
        {uri.scheme, uri.host, uri.port} == {expected.scheme, expected.host, expected.port}
      end)
  end

  defp local_origins do
    port = JuegamuchachonWeb.Endpoint.config(:http)[:port]
    ["http://127.0.0.1:#{port}", "http://localhost:#{port}"]
  end
end
