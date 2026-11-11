defmodule JuegamuchachonWeb.RebuluRankingLiveTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts.Scope, Repo}
  alias JuegamuchachonWeb.RankingLive

  test "game selection is explicit, retained by every period link and unknown game never falls back",
       %{conn: conn} do
    {:ok, view, _} = live(conn, "/ranking?game=rebulu")
    assert has_element?(view, "#ranking[data-game='rebulu']", "Ranking de Rebulú")

    for {id, period} <- [{"daily", "daily"}, {"weekly", "weekly"}, {"historical", "historical"}] do
      assert has_element?(view, "#ranking-#{id}[href='/ranking?game=rebulu&period=#{period}']")
    end

    view |> element("#ranking-historical") |> render_click()
    assert has_element?(view, "#ranking[data-game='rebulu'][data-period='historical']")

    assert has_element?(
             view,
             "#ranking-game-culebreo[href='/ranking?game=snake-primitive&period=historical']"
           )

    view |> element("#ranking-game-culebreo") |> render_click()
    assert has_element?(view, "#ranking[data-game='snake-primitive']", "Ranking de Culebreo")
    assert {:ok, invalid, _} = live(conn, "/ranking?game=unsupported")
    assert has_element?(invalid, "#ranking-unsupported", "Juego no disponible")
    refute has_element?(invalid, "#ranking-daily")
    refute has_element?(invalid, "#ranking-counts")
    refute has_element?(invalid, "#ranking-top")
    assert {:ok, old, _} = live(conn, "/ranking")
    assert has_element?(old, "#ranking[data-game='snake-primitive']", "Ranking de Culebreo")
  end

  test "failed changed-game or changed-owner read clears all prior private scope, same scope can retry",
       %{conn: conn} do
    a = user_fixture()
    b = user_fixture()

    socket = %Phoenix.LiveView.Socket{
      assigns: %{__changed__: %{}, current_scope: Scope.for_user(a)}
    }

    assert {:noreply, complete} =
             RankingLive.handle_params(
               %{"game" => "rebulu", "period" => "historical"},
               "",
               socket
             )

    assert complete.assigns.result.game_key == "rebulu"
    Repo.query!("ALTER TABLE matches RENAME TO ranking_temporarily_unavailable")
    assert {:noreply, same} = RankingLive.handle_event("refresh", %{}, complete)
    assert same.assigns.read_state == :stale
    assert same.assigns.result == complete.assigns.result
    other = Phoenix.Component.assign(complete, :current_scope, Scope.for_user(b))
    assert {:noreply, denied_cache} = RankingLive.handle_event("refresh", %{}, other)
    assert denied_cache.assigns.read_state == :unavailable
    assert denied_cache.assigns.result == nil

    assert {:noreply, changed} =
             RankingLive.handle_params(
               %{"game" => "snake-primitive", "period" => "historical"},
               "",
               complete
             )

    assert changed.assigns.read_state == :unavailable
    assert changed.assigns.result == nil

    assert {:noreply, returned} =
             RankingLive.handle_params(
               %{"game" => "rebulu", "period" => "historical"},
               "",
               changed
             )

    assert returned.assigns.result == nil
    Repo.query!("ALTER TABLE ranking_temporarily_unavailable RENAME TO matches")
    assert {:noreply, recovered} = RankingLive.handle_event("refresh", %{}, returned)
    assert recovered.assigns.read_state == :recovered
    assert recovered.assigns.result.game_key == "rebulu"
    {:ok, own_mount, _} = live(log_in_user(conn, a), "/ranking?game=rebulu")
    assert has_element?(own_mount, "#ranking-own-empty")
    {:ok, other_mount, _} = live(log_in_user(conn, b), "/ranking?game=rebulu")
    assert has_element?(other_mount, "#ranking-own-empty")
  end
end
