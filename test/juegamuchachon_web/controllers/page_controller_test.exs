defmodule JuegamuchachonWeb.PageControllerTest do
  use JuegamuchachonWeb.ConnCase

  test "visitor sees the Spanish simulation-only catalog and separate unavailable modes", %{
    conn: conn
  } do
    conn = get(conn, ~p"/")
    body = html_response(conn, 200)
    assert body =~ "Catálogo de juegos"
    assert body =~ "Juego personalizado"
    assert body =~ "Chapitas de prueba"
    assert body =~ "sin valor monetario"
    assert body =~ "Competición: No disponible"
    assert body =~ "Práctica: No disponible"
    assert body =~ "0 chapitas"
    assert body =~ ~s(lang="es-VE")
    refute body =~ "Peace of mind"
  end

  test "unpublished competitive and practice launches fail closed", %{conn: conn} do
    for mode <- ["competicion", "practica"] do
      response = post(conn, "/juegos/personalizado/#{mode}")
      assert html_response(response, 403) =~ "No disponible"
    end
  end

  test "launch guidance follows explicit proof rather than historical confirmation", %{conn: conn} do
    pending = Juegamuchachon.AccountsFixtures.legacy_user_fixture()
    response = conn |> log_in_user(pending) |> post("/juegos/personalizado/competicion")
    assert html_response(response, 403) =~ "Verifica tu correo"

    verified =
      Juegamuchachon.AccountsFixtures.user_fixture()
      |> Ecto.Changeset.change(confirmed_at: nil)
      |> Juegamuchachon.Repo.update!()

    response = build_conn() |> log_in_user(verified) |> post("/juegos/personalizado/competicion")
    assert html_response(response, 403) =~ "todavía no permite iniciar"
    refute html_response(response, 403) =~ "correo"
  end

  test "catalog defaults are durable, idempotent and read from PostgreSQL", %{conn: conn} do
    Juegamuchachon.Catalog.seed_defaults!()
    Juegamuchachon.Catalog.seed_defaults!()

    assert [game] =
             Juegamuchachon.Catalog.list_public_games() |> Enum.reject(&is_nil(&1.id))

    assert Enum.any?(
             Juegamuchachon.Catalog.list_public_games(),
             &Juegamuchachon.Catalog.snake_preview?/1
           )

    assert Enum.any?(
             Juegamuchachon.Catalog.list_public_games(),
             &Juegamuchachon.Catalog.rebulu?/1
           )

    assert game.slug == "personalizado"
    refute game.competition_enabled
    refute game.practice_enabled
    assert is_nil(game.integration)

    game |> Ecto.Changeset.change(title: "Juego en preparación") |> Juegamuchachon.Repo.update!()
    assert get(conn, "/") |> html_response(200) =~ "Juego en preparación"
  end
end
