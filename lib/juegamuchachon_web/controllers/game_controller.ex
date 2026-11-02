defmodule JuegamuchachonWeb.GameController do
  use JuegamuchachonWeb, :controller

  def show(conn, %{"id" => id}) do
    conn = put_resp_header(conn, "cache-control", "private, no-store")

    with {:ok, identity} <- Juegamuchachon.Games.authenticate(get_session(conn, :user_token)),
         {:ok, match} <- Juegamuchachon.Games.authorize(identity, id),
         true <- Juegamuchachon.GameRuntime.enabled?() do
      render(conn, :show,
        match_id: id,
        payout_version: match.contract["payout_version"],
        user_id: identity.user_id,
        player_names: Juegamuchachon.Games.public_roster(id)
      )
    else
      _ -> conn |> put_status(:not_found) |> html("No disponible.")
    end
  end
end
