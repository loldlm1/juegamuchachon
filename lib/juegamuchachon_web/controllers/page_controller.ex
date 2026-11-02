defmodule JuegamuchachonWeb.PageController do
  use JuegamuchachonWeb, :controller

  def home(conn, _params) do
    render(conn, :home, games: Juegamuchachon.Catalog.list_public_games())
  end

  def terms(conn, _params), do: render(conn, :terms)

  def launch(conn, _params) do
    scope = conn.assigns.current_scope

    message =
      cond do
        is_nil(scope) ->
          "No disponible. Inicia sesión para jugar."

        not Juegamuchachon.Accounts.User.email_verified?(scope.user) ->
          "Verifica tu correo antes de jugar."

        true ->
          "No disponible. Este juego todavía no permite iniciar esta modalidad."
      end

    conn |> put_status(:forbidden) |> html(message)
  end
end
