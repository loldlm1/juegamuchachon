defmodule JuegamuchachonWeb.UtilitiesDesignAdoptionTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Repo, Wallets}
  alias Juegamuchachon.Accounts.Scope

  test "real wallet uses source panels and native whole-input form without fixture authority", %{
    conn: conn
  } do
    user = user_fixture()

    {:ok, _} =
      Wallets.recharge(Scope.for_user(user), %{
        "amount" => "101",
        "operation_id" => Ecto.UUID.generate()
      })

    conn = log_in_user(conn, user)
    body = conn |> get("/saldo") |> html_response(200)
    assert body =~ "/assets/css/player.css"
    refute body =~ "/assets/css/app.css"
    {:ok, view, html} = live(conn, "/saldo")
    assert html =~ ~s(class="site-header")
    assert html =~ ~s(class="utility-grid")
    assert has_element?(view, "#available-balance", "101 chapitas")
    assert has_element?(view, "#recharge-form input[name='_csrf_token']")
    assert has_element?(view, "#recharge-form[phx-change=validate_recharge]")
    refute html =~ "Datos ficticios"
    refute html =~ "Herramientas de revisión"
    refute html =~ "preview-response"
    assert Repo.aggregate(Wallets.Operation, :count) == 1

    assert_raise Plug.CSRFProtection.InvalidCSRFTokenError, fn ->
      conn
      |> put_private(:plug_skip_csrf_protection, false)
      |> post("/saldo/recargas", %{
        "recharge" => %{"amount" => "1", "operation_id" => Ecto.UUID.generate()}
      })
    end
  end

  test "public ranking uses source shell and retained native game and period patches", %{
    conn: conn
  } do
    body = conn |> get("/ranking?game=que-bolas&period=historical") |> html_response(200)
    assert body =~ "/assets/css/player.css"
    {:ok, view, html} = live(conn, "/ranking?game=que-bolas&period=historical")
    assert html =~ ~s(class="site-header")
    assert has_element?(view, "article.utility-page#ranking[data-game=que-bolas]")

    assert has_element?(
             view,
             "#ranking-game-rebulu[href='/ranking?game=rebulu&period=historical']"
           )

    refute has_element?(view, "#ranking-own")
    view |> element("#ranking-game-rebulu") |> render_click()
    assert has_element?(view, "#ranking[data-game=rebulu]", "Ranking de Rebulú")
    view |> element("#ranking-daily") |> render_click()
    assert has_element?(view, "#ranking[data-period=daily]")
    assert redirected_to(get(build_conn(), "/saldo")) == "/users/log-in"

    assert redirected_to(get(build_conn(), "/partidas/#{Ecto.UUID.generate()}/resultado")) ==
             "/users/log-in"
  end

  test "authorized saved receipt uses source panels without inventing release metadata", %{
    conn: conn
  } do
    Juegamuchachon.GameFixtures.runtime_setup()
    %{match: match, actors: [actor | _]} = Juegamuchachon.GameFixtures.game_fixture()
    conn = log_in_user(conn, actor.user)
    body = conn |> get("/partidas/#{match.id}/resultado") |> html_response(200)
    assert body =~ "/assets/css/player.css"
    {:ok, view, html} = live(conn, "/partidas/#{match.id}/resultado")
    assert html =~ ~s(class="utility-grid")
    assert has_element?(view, "article.utility-page#match-result[data-finality=running]")
    assert has_element?(view, ".eyebrow", "Condiciones guardadas de esta partida")
    refute has_element?(view, "[data-game-release]")
    assert has_element?(view, "#match-prize", "Sin confirmar")
    Juegamuchachon.GameFixtures.Clock.advance(10_000)
    {:ok, _} = Juegamuchachon.GameRuntime.advance(match.id)
    {:ok, _} = Juegamuchachon.Settlements.settle(match.id)
    assert has_element?(view, "#match-result[data-finality=settled]")
    assert has_element?(view, "#result-players [data-result-row]")
    outsider = log_in_user(build_conn(), user_fixture())
    assert {:error, {:redirect, %{to: "/"}}} = live(outsider, "/partidas/#{match.id}/resultado")
  end
end
