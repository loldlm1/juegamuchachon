defmodule JuegamuchachonWeb.GameController do
  use JuegamuchachonWeb, :controller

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
