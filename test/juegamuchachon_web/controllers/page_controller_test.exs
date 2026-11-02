defmodule JuegamuchachonWeb.PageControllerTest do
  use JuegamuchachonWeb.ConnCase

  test "visitor sees the Spanish simulation-only catalog and separate unavailable modes", %{
    conn: conn
  } do
    conn = get(conn, ~p"/")
    body = html_response(conn, 200)
    assert body =~ "Catálogo de juegos"
    assert body =~ "Juego personalizado"
    assert body =~ "Saldo de prueba"
    assert body =~ "sin valor monetario"
    assert body =~ "Competición: No disponible"
    assert body =~ "Práctica: No disponible"
    assert body =~ "Bs 0,00"
    assert body =~ ~s(lang="es-VE")
    refute body =~ "Peace of mind"
  end

  test "unpublished competitive and practice launches fail closed", %{conn: conn} do
    for mode <- ["competicion", "practica"] do
      response = post(conn, "/juegos/personalizado/#{mode}")
      assert html_response(response, 403) =~ "No disponible"
    end
  end

  test "catalog defaults are durable, idempotent and read from PostgreSQL", %{conn: conn} do
    Juegamuchachon.Catalog.seed_defaults!()
    Juegamuchachon.Catalog.seed_defaults!()
    assert [game] = Juegamuchachon.Catalog.list_public_games()
    assert game.slug == "personalizado"
    refute game.competition_enabled
    refute game.practice_enabled
    assert is_nil(game.integration)

    game |> Ecto.Changeset.change(title: "Juego en preparación") |> Juegamuchachon.Repo.update!()
    assert get(conn, "/") |> html_response(200) =~ "Juego en preparación"
  end
end
