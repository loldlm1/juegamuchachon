defmodule JuegamuchachonWeb.BolasRankingLiveTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts.Scope, Repo}
  alias JuegamuchachonWeb.RankingLive

  test "game selection is explicit, retained by every period link and unknown game never falls back",
       %{conn: conn} do
    {:ok, view, _} = live(conn, "/ranking?game=que-bolas")
    assert has_element?(view, "#ranking[data-game='que-bolas']", "Ranking de ¡Qué Bolas!")

    for {id, period} <- [{"daily", "daily"}, {"weekly", "weekly"}, {"historical", "historical"}] do
      assert has_element?(view, "#ranking-#{id}[href='/ranking?game=que-bolas&period=#{period}']")
    end

    assert has_element?(view, "#ranking-game-bolas[aria-current='page']", "¡Qué Bolas!")

    view |> element("#ranking-historical") |> render_click()
    assert has_element?(view, "#ranking[data-game='que-bolas'][data-period='historical']")

    assert has_element?(
             view,
             "#ranking-game-rebulu[href='/ranking?game=rebulu&period=historical']"
           )

    view |> element("#ranking-game-rebulu") |> render_click()
    assert has_element?(view, "#ranking[data-game='rebulu']", "Ranking de Rebulú")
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
               %{"game" => "que-bolas", "period" => "historical"},
               "",
               socket
             )

    assert complete.assigns.result.game_key == "que-bolas"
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
               %{"game" => "rebulu", "period" => "historical"},
               "",
               complete
             )

    assert changed.assigns.read_state == :unavailable
    assert changed.assigns.result == nil

    assert {:noreply, returned} =
             RankingLive.handle_params(
               %{"game" => "que-bolas", "period" => "historical"},
               "",
               changed
             )

    assert returned.assigns.result == nil
    Repo.query!("ALTER TABLE ranking_temporarily_unavailable RENAME TO matches")
    assert {:noreply, recovered} = RankingLive.handle_event("refresh", %{}, returned)
    assert recovered.assigns.read_state == :recovered
    assert recovered.assigns.result.game_key == "que-bolas"
    {:ok, own_mount, _} = live(log_in_user(conn, a), "/ranking?game=que-bolas")
    assert has_element?(own_mount, "#ranking-own-empty")
    {:ok, other_mount, _} = live(log_in_user(conn, b), "/ranking?game=que-bolas")
    assert has_element?(other_mount, "#ranking-own-empty")
  end
end
