defmodule JuegamuchachonWeb.PageController do
  use JuegamuchachonWeb, :controller

  def home(conn, _params) do
    render(conn, :home, games: Juegamuchachon.Catalog.list_public_games())
  end

  def terms(conn, _params), do: render(conn, :terms)

  def launch(conn, _params) do
    message =
      case conn.assigns.current_scope do
        nil -> "No disponible. Inicia sesión para jugar."
        %{user: %{confirmed_at: nil}} -> "Confirma tu correo antes de jugar."
        _ -> "No disponible. Este juego todavía no permite iniciar esta modalidad."
      end

    conn |> put_status(:forbidden) |> html(message)
  end
end
