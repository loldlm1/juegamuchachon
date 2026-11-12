defmodule JuegamuchachonWeb.PageController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.{Accounts.User, Catalog, Rooms}

  def home(conn, _params) do
    render(conn, :home,
      games: Catalog.list_public_games(),
      participation: Rooms.current_participation(conn.assigns.current_scope)
    )
  end

  def information(conn, %{"slug" => slug}) do
    case Enum.find(Catalog.list_public_games(), &(&1.slug == slug)) do
      nil -> send_resp(conn, :not_found, "No disponible.")
      game -> render(conn, :information, game: game)
    end
  end

  def terms(conn, _params), do: render(conn, :terms)

  def launch(conn, %{"slug" => "que-bolas", "mode" => "practica"}) do
    cond do
      not Catalog.available?(Catalog.que_bolas(), :practice) ->
        conn |> put_status(:forbidden) |> html("No disponible para nuevos accesos.")

      is_nil(conn.assigns.current_scope) ->
        redirect(conn, to: ~p"/users/log-in")

      true ->
        redirect(conn, to: ~p"/practica/que-bolas")
    end
  end

  def launch(conn, %{"slug" => "rebulu", "mode" => "practica"}) do
    cond do
      not Catalog.available?(Catalog.rebulu(), :practice) ->
        conn |> put_status(:forbidden) |> html("No disponible para nuevos accesos.")

      is_nil(conn.assigns.current_scope) ->
        redirect(conn, to: ~p"/users/log-in")

      true ->
        redirect(conn, to: ~p"/practica/rebulu")
    end
  end

  def launch(conn, %{"slug" => slug, "mode" => "competicion"})
      when slug in ["rebulu", "que-bolas"] do
    scope = conn.assigns.current_scope

    cond do
      not Catalog.available?(
        if(slug == "que-bolas", do: Catalog.que_bolas(), else: Catalog.rebulu()),
        :competition
      ) ->
        conn |> put_status(:forbidden) |> html("No disponible para nuevos accesos.")

      is_nil(scope) ->
        redirect(conn, to: ~p"/users/log-in")

      not User.email_verified?(scope.user) ->
        conn |> put_status(:forbidden) |> html("Verifica tu correo antes de competir.")

      not User.eligible?(scope.user) ->
        redirect(conn, to: ~p"/users/onboarding")

      not User.username_complete?(scope.user) ->
        redirect(conn, to: ~p"/users/username")

      true ->
        redirect(conn, to: ~p"/salas")
    end
  end

  def launch(conn, %{"slug" => slug}) when slug in ["rebulu", "que-bolas"],
    do:
      conn
      |> put_status(:forbidden)
      |> html("No disponible. Esta modalidad sigue en preparación.")

  def launch(conn, %{"slug" => "ejemplo-staging", "mode" => mode})
      when mode in ["competicion", "practica"] do
    selected = if mode == "competicion", do: :competition, else: :practice
    scope = conn.assigns.current_scope

    cond do
      not Catalog.available?(Catalog.staging_example(), selected) ->
        conn |> put_status(:forbidden) |> html("No disponible para nuevos accesos.")

      is_nil(scope) ->
        conn |> put_flash(:info, "Inicia sesión para jugar.") |> redirect(to: ~p"/users/log-in")

      selected == :practice ->
        redirect(conn, to: ~p"/practica/integracion")

      not User.email_verified?(scope.user) ->
        conn |> put_status(:forbidden) |> html("Verifica tu correo antes de competir.")

      not User.eligible?(scope.user) ->
        redirect(conn, to: ~p"/users/onboarding")

      not User.username_complete?(scope.user) ->
        redirect(conn, to: ~p"/users/username")

      true ->
        redirect(conn, to: ~p"/salas")
    end
  end

  def launch(conn, %{"slug" => "serpientes-preview"}) do
    conn |> put_status(:forbidden) |> html("Culebreo no disponible. Este juego está en proyecto.")
  end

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
