defmodule JuegamuchachonWeb.BolasPracticeJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Catalog, Repo, Rooms, Wallets}
  alias Juegamuchachon.Rooms.Settings

  test "¡Qué Bolas! has a distinct development identity and gated local practice only", %{
    conn: conn
  } do
    catalog = get(conn, "/") |> html_response(200)
    assert catalog =~ "¡Qué Bolas!"
    assert catalog =~ "0.1.0"
    refute Catalog.available?(Catalog.que_bolas(), :competition)
    assert Catalog.available?(Catalog.que_bolas(), :practice)
    assert get(conn, "/practica/que-bolas") |> redirected_to() == "/users/log-in"
    assert post(conn, "/juegos/que-bolas/practica", %{}) |> redirected_to() == "/users/log-in"
    authed = log_in_user(build_conn(), unconfirmed_user_fixture())
    response = get(authed, "/practica/que-bolas")
    body = html_response(response, 200)
    assert body =~ "bolas-practice"
    assert body =~ "Sin entrada, premios"
    assert body =~ ~s(class="site-header")
    assert body =~ "/assets/css/player.css"
    refute body =~ "/assets/css/app.css"
    assert body =~ "/games/que-bolas/0.2.0/runtime/bolas.css"
    assert body =~ "data-client-version=\"0.2.0\""
    assert body =~ "data-game-release=\"0.1.0\""
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    refute body =~ "data-match-id"
    refute body =~ "data-worker-src"

    assert post(authed, "/juegos/que-bolas/practica", %{}) |> redirected_to() ==
             "/practica/que-bolas"

    assert post(authed, "/juegos/que-bolas/competicion", %{}) |> html_response(403) =~
             "No disponible"
  end

  test "disabled platform practice denies direct and catalog launch", %{conn: conn} do
    Repo.insert!(%Settings{id: 1, practice_enabled: false},
      on_conflict: [set: [practice_enabled: false]],
      conflict_target: :id
    )

    authed = log_in_user(conn, user_fixture())
    assert get(authed, "/practica/que-bolas").status == 404
    assert post(authed, "/juegos/que-bolas/practica", %{}).status == 403
  end

  test "opening practice and forged local completion cannot save a result or change money", %{
    conn: conn
  } do
    user = user_fixture()
    authed = log_in_user(conn, user)
    before = snapshot()
    assert get(authed, "/practica/que-bolas").status == 200

    for path <- [
          "/practica/que-bolas/completar",
          "/practica/que-bolas/result",
          "/juegos/que-bolas/result"
        ] do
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
