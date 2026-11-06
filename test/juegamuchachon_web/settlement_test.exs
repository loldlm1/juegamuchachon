defmodule JuegamuchachonWeb.SettlementTest do
  use JuegamuchachonWeb.ConnCase, async: false
  alias Juegamuchachon.{GameFixtures, GameRuntime, Settlements, Repo, Rooms}
  alias Juegamuchachon.Wallets.Wallet
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures

  setup do
    GameFixtures.runtime_setup()
    fixture = GameFixtures.game_fixture()
    GameFixtures.Clock.advance(10_000)
    {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(fixture.match.id)
    fixture
  end

  test "the owner can read an ordinary durable result page", %{
    conn: conn,
    actors: [actor | _],
    match: match
  } do
    result = conn |> log_in_user(actor.user) |> get("/partidas/#{match.id}/resultado")
    assert html_response(result, 200) =~ "Resultado de la partida"
  end

  test "one saved outcome pays exact fixture prizes and releases only its capacity", %{
    actors: actors,
    match: match
  } do
    assert {:ok, settled} = Settlements.settle(match.id)
    assert settled.status == "settled"
    assert settled.financial_receipt["gross_minor"] == 2000
    assert settled.financial_receipt["fee_minor"] == 300
    assert settled.financial_receipt["pool_minor"] == 1700

    for actor <- actors do
      wallet = Repo.get!(Wallet, actor.user.id)
      assert wallet.available_minor == 9850
      assert wallet.reserved_minor == 0
      assert wallet.incoming_capacity_minor == 0
    end

    assert Repo.get!(Rooms.Match, match.id).status == "settled"
    assert {:ok, ^settled} = Settlements.settle(match.id)
  end

  test "a live owner result explains exact Premio versus Entrada and negative net with durable history",
       %{conn: conn, actors: [actor, other], match: match} do
    conn = log_in_user(conn, actor.user)
    {:ok, view, _} = live(conn, "/partidas/#{match.id}/resultado")
    assert has_element?(view, "#match-entry", "10 chapitas")
    assert has_element?(view, "#match-prize", "Sin confirmar")
    assert Repo.get!(Rooms.Match, match.id).status == "pending_settlement"
    {:ok, settled} = Settlements.settle(match.id)
    assert has_element?(view, "#match-prize", "8,50 chapitas")
    assert has_element?(view, "#match-net", "-1,50 chapitas")
    assert has_element?(view, "#match-fee", "15,00% · 3 chapitas")
    other_receipt = Juegamuchachon.Settlements.owner_receipt(settled, other.user.id)
    refute render(view) =~ other_receipt["operation_id"]
    {:ok, wallet, _} = live(conn, "/saldo")
    history = render(wallet)
    assert history =~ "Liquidación de entrada"
    assert history =~ "Entrada ya comprometida 10 chapitas"
    assert history =~ "Premio 8,50 chapitas"
    assert history =~ "Beneficio neto de una partida -1,50 chapitas"
    response = get(conn, "/partidas/#{match.id}/resultado")

    Enum.reduce(1..3, response, fn _, previous ->
      next = previous |> recycle() |> get("/partidas/#{match.id}/resultado")
      assert html_response(next, 200) =~ "8,50 chapitas"
      next
    end)

    assert Repo.get!(Rooms.Match, match.id).financial_receipt == settled.financial_receipt
  end

  test "result reads and attempted browser award posts have no financial authority", %{
    conn: conn,
    actors: [actor | _],
    match: match
  } do
    conn = log_in_user(conn, actor.user)

    assert conn
           |> get("/partidas/#{match.id}/resultado", %{"winner" => actor.user.id})
           |> html_response(200) =~ "Liquidación pendiente"

    assert conn
           |> recycle()
           |> post("/partidas/#{match.id}/liquidar", %{"award" => 999_999})
           |> response(404)

    assert Repo.get!(Rooms.Match, match.id).status == "pending_settlement"
    outsider = user_fixture()

    {:error, {:redirect, %{to: "/"}}} =
      live(log_in_user(build_conn(), outsider), "/partidas/#{match.id}/resultado")
  end

  test "a settled ordinary leave request is handled without a second financial identity", %{
    conn: conn,
    actors: [actor | _],
    match: match,
    room: room
  } do
    {:ok, _} = Settlements.settle(match.id)
    before = Repo.get!(Wallet, actor.user.id)

    result =
      conn
      |> log_in_user(actor.user)
      |> post("/salas/#{room.id}/salir", %{"leave" => %{"operation_id" => Ecto.UUID.generate()}})

    assert redirected_to(result) == "/salas"
    assert Repo.get!(Wallet, actor.user.id) == before
    assert Repo.get!(Rooms.Match, match.id).status == "settled"
  end

  test "an owned finished room exposes its result on live update and reconnect", %{
    conn: conn,
    actors: [actor | _],
    match: match,
    room: room
  } do
    conn = log_in_user(conn, actor.user)
    {:ok, view, _} = live(conn, "/salas/#{room.id}")
    {:ok, _} = Settlements.settle(match.id)
    wallet = Repo.get!(Wallet, actor.user.id)
    assert has_element?(view, "#match-finished a[href='/partidas/#{match.id}/resultado']")
    {:ok, reconnected, _} = live(conn, "/salas/#{room.id}")
    assert has_element?(reconnected, "#match-finished a[href='/partidas/#{match.id}/resultado']")
    refute has_element?(reconnected, "#room-ready")
    assert Repo.get!(Wallet, actor.user.id) == wallet
  end
end
