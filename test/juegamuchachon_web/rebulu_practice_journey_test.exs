defmodule JuegamuchachonWeb.RebuluPracticeJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Catalog, Repo, Rooms, Wallets}
  alias Juegamuchachon.Rooms.Settings

  test "Rebulú has a distinct development identity and gated local practice only", %{conn: conn} do
    catalog = get(conn, "/") |> html_response(200)
    assert catalog =~ "Rebulú"
    assert catalog =~ "0.1.0"
    refute Catalog.available?(Catalog.rebulu(), :competition)
    assert Catalog.available?(Catalog.rebulu(), :practice)
    assert get(conn, "/practica/rebulu") |> redirected_to() == "/users/log-in"
    assert post(conn, "/juegos/rebulu/practica", %{}) |> redirected_to() == "/users/log-in"
    authed = log_in_user(build_conn(), unconfirmed_user_fixture())
    response = get(authed, "/practica/rebulu")
    body = html_response(response, 200)
    assert body =~ "rebulu-practice"
    assert body =~ "Sin entrada, premios"
    assert body =~ ~s(class="site-header")
    assert body =~ "/assets/css/player.css"
    refute body =~ "/assets/css/app.css"
    assert body =~ ~s(data-game-release="0.1.0")
    assert body =~ ~s(data-client-version="0.2.0")
    assert body =~ "/games/rebulu/0.2.0/runtime/rebulu.css"
    assert body =~ "Volver al catálogo"
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    refute body =~ "data-match-id"
    refute body =~ "data-worker-src"
    assert post(authed, "/juegos/rebulu/practica", %{}) |> redirected_to() == "/practica/rebulu"

    assert post(authed, "/juegos/rebulu/competicion", %{}) |> html_response(403) =~
             "No disponible"
  end

  test "disabled platform practice denies direct and catalog launch", %{conn: conn} do
    Repo.insert!(%Settings{id: 1, practice_enabled: false},
      on_conflict: [set: [practice_enabled: false]],
      conflict_target: :id
    )

    authed = log_in_user(conn, user_fixture())
    assert get(authed, "/practica/rebulu").status == 404
    assert post(authed, "/juegos/rebulu/practica", %{}).status == 403
  end

  test "opening practice and forged local completion cannot save a result or change money", %{
    conn: conn
  } do
    user = user_fixture()
    authed = log_in_user(conn, user)
    before = snapshot()
    assert get(authed, "/practica/rebulu").status == 200

    for path <- ["/practica/rebulu/completar", "/practica/rebulu/result", "/juegos/rebulu/result"] do
      assert post(authed, path, %{"score" => 999_999, "winner" => user.id, "prize" => 9999}).status in [
               403,
               404
             ]
    end

    assert snapshot() == before
  end

  defp snapshot do
    Enum.map(
      [
        Rooms.Room,
        Rooms.Participation,
        Rooms.Match,
        Wallets.Wallet,
        Wallets.Operation,
        Wallets.Entry
      ],
      fn schema -> {schema, Repo.all(schema)} end
    )
  end
end
