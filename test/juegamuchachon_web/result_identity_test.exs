defmodule JuegamuchachonWeb.ResultIdentityTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  alias Juegamuchachon.{GameFixtures, GameRuntime, Settlements}

  test "equivalent UUID spelling keeps the canonical authorized result and its ordinary updates",
       %{conn: conn} do
    GameFixtures.runtime_setup()
    %{match: match, actors: [actor | _]} = GameFixtures.game_fixture()
    conn = log_in_user(conn, actor.user)
    {:ok, view, _} = live(conn, "/partidas/#{String.upcase(match.id)}/resultado")
    assert has_element?(view, "#match-result[data-match-id='#{match.id}']")
    GameFixtures.Clock.advance(10_000)
    {:ok, _} = GameRuntime.advance(match.id)
    assert has_element?(view, "#match-result[data-finality='pending']")
    {:ok, _} = Settlements.settle(match.id)
    assert has_element?(view, "#match-result[data-finality='settled']")
    assert {:error, {:redirect, %{to: "/"}}} = live(conn, "/partidas/not-a-match/resultado")
  end
end
