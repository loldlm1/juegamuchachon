defmodule JuegamuchachonWeb.GameController do
  use JuegamuchachonWeb, :controller

  # No standings or account data: a failed socket handshake cannot report a
  # Channel denial. Keep the view bound to its original user after cookie changes.
  def access(conn, params) do
    conn = put_resp_header(conn, "cache-control", "private, no-store")

    with ["id", "user"] <- Enum.sort(Map.keys(params)),
         {:ok, _} <- Ecto.UUID.cast(params["id"]),
         {:ok, identity} <- Juegamuchachon.Games.authenticate(get_session(conn, :user_token)),
         true <- Integer.to_string(identity.user_id) == params["user"],
         {:ok, _} <- Juegamuchachon.Games.authorize(identity, params["id"]),
         true <- Juegamuchachon.GameRuntime.enabled?() do
      send_resp(conn, :no_content, "")
    else
      _ -> send_resp(conn, :not_found, "")
    end
  end

  def show(conn, %{"id" => id}) do
    conn = put_resp_header(conn, "cache-control", "private, no-store")

    with {:ok, identity} <- Juegamuchachon.Games.authenticate(get_session(conn, :user_token)),
         {:ok, match} <- Juegamuchachon.Games.authorize(identity, id),
         true <- Juegamuchachon.GameRuntime.enabled?() do
      conn =
        if JuegamuchachonWeb.GameHTML.playable?(match.contract),
          do: conn,
          else: put_status(conn, :gone)

      render(conn, :show,
        match_id: id,
        room_id: match.room_id,
        contract: match.contract,
        user_id: identity.user_id,
        diagnostic: Juegamuchachon.Diagnostics.browser_context(identity.user_id, match),
        player_names: Juegamuchachon.Games.public_roster(id)
      )
    else
      _ -> conn |> put_status(:not_found) |> html("No disponible.")
    end
  end
end
