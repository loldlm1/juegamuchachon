defmodule JuegamuchachonWeb.PageController do
  use JuegamuchachonWeb, :controller

  def home(conn, _params) do
    render(conn, :home, games: Juegamuchachon.Catalog.list_public_games())
  end

  def launch(conn, _params) do
    conn
    |> put_status(:forbidden)
    |> html("No disponible. Este juego todavía no permite iniciar esta modalidad.")
  end
end
