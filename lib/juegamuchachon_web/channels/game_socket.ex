defmodule JuegamuchachonWeb.GameSocket do
  @moduledoc false
  use Phoenix.Socket, log: false, max_channels_per_transport: 1
  channel "game:*", JuegamuchachonWeb.GameChannel
  @impl true
  def connect(params, socket, %{session: session}) when is_map(session) and is_map(params) do
    with true <- Map.keys(params) -- ["_csrf_token", "vsn"] == [],
         true <- Juegamuchachon.GameRuntime.enabled?(),
         {:ok, identity} <- Juegamuchachon.Games.authenticate(session["user_token"]) do
      {:ok, assign(socket, identity)}
    else
      _ -> :error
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
