defmodule JuegamuchachonWeb.GameDiagnosticController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.{Diagnostics, Games, RateLimit, Practice}
  alias Juegamuchachon.Diagnostics.Envelope

  def create(conn, params) do
    conn = put_resp_header(conn, "cache-control", "private, no-store")
    user = conn.assigns[:current_scope] && conn.assigns.current_scope.user

    cond do
      is_nil(user) ->
        send_resp(conn, 401, "")

      not same_origin?(conn) ->
        send_resp(conn, 403, "")

      not schema?(params) ->
        send_resp(conn, 400, "")

      not RateLimit.allow?({:game_incident_global}, 100, 1000) or
          not RateLimit.allow?({:game_incident_user, user.id}, 30, 60_000) ->
        send_resp(conn, 429, "")

      true ->
        accept(conn, params, user)
    end
  rescue
    _ -> send_resp(conn, 202, "")
  end

  defp accept(conn, params, user) do
    with {:ok, context} <- Diagnostics.verify_context(params["context"], user.id),
         {:ok, context} <- authorize_context(conn, context),
         attrs = %{connection_id: params["connection_id"], duration_ms: params["duration_ms"]},
         attrs =
           if(params["socket_id"],
             do: Map.put(attrs, :socket_id, params["socket_id"]),
             else: attrs
           ),
         _ <- Diagnostics.browser_record(context, params["phase"], attrs) do
      send_resp(conn, 202, "")
    else
      _ -> send_resp(conn, 404, "")
    end
  end

  defp authorize_context(conn, %{mode: "match", match_id: id, run_id: run_id}) do
    with {:ok, identity} <- Games.authenticate(get_session(conn, :user_token)),
         {:ok, match} <- Games.authorize(identity, id) do
      {:ok, Diagnostics.match_context(match, run_id)}
    end
  end

  defp authorize_context(conn, %{mode: "practice", game: "snake-primitive"} = context) do
    if Practice.available?(conn.assigns.current_scope, "snake-primitive"),
      do: {:ok, context},
      else: :error
  end

  defp authorize_context(_, _), do: :error

  defp schema?(params) do
    is_map(params) and
      Map.keys(params) -- ~w(context phase connection_id duration_ms socket_id) == [] and
      is_binary(params["context"]) and byte_size(params["context"]) <= 2048 and
      Envelope.browser_phase?(params["phase"]) and Envelope.id?(params["connection_id"]) and
      is_integer(params["duration_ms"]) and params["duration_ms"] in 0..3_600_000 and
      (not Map.has_key?(params, "socket_id") or Envelope.id?(params["socket_id"]))
  end

  defp same_origin?(conn) do
    case get_req_header(conn, "origin") do
      [origin] ->
        uri = URI.parse(origin)
        JuegamuchachonWeb.GameSocket.allowed_origin?(uri)

      _ ->
        false
    end
  end
end
