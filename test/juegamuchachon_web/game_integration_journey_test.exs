defmodule JuegamuchachonWeb.GameIntegrationJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    GameFixtures.runtime_setup()
    :ok
  end

  test "outcomes require a supported adapter and payout profile even when rows look valid" do
    %{match: match} = GameFixtures.game_fixture()
    GameFixtures.Clock.advance(10_000)
    {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
    roster = Juegamuchachon.Games.roster(match.id)

    for {contract, result} <- [
          {Map.put(match.contract, "adapter", "Elixir.System"), outcome},
          {Map.put(match.contract, "payout_version", "client-selects-awards"),
           Map.put(outcome, "payout_version", "client-selects-awards")}
        ] do
      assert {:error, :invalid_outcome} =
               Juegamuchachon.Games.Contracts.validate_outcome(result, contract, roster)
    end
  end

  test "owner settings through finite authoritative play preserve the quoted result and wallet",
       %{conn: conn} do
    %{conn: owner} = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    assert save(owner, settings()) |> redirected_to() == "/admin/salas/configuracion"
    {:ok, room} = Rooms.open_fixture_room()

    players = for _ <- 1..2, do: funded_player(conn)
    [first, second] = players

    for %{conn: player} <- players do
      assert get(player, "/") |> html_response(200) =~ "Ejemplo de staging"

      assert post(player, "/juegos/ejemplo-staging/competicion", %{}) |> redirected_to() ==
               "/salas"

      quote = get(player, "/salas/#{room.id}") |> html_response(200)
      assert quote =~ "10 chapitas" and quote =~ "15,00%" and quote =~ "10 segundos"
      attrs = %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}

      assert post(player, "/salas/#{room.id}/entrar", %{"join" => attrs}) |> redirected_to() ==
               "/salas/#{room.id}"

      assert post(player, "/salas/#{room.id}/entrar", %{"join" => attrs}) |> redirected_to() ==
               "/salas/#{room.id}"
    end

    assert save(owner, %{settings() | "entry_amount" => "20,00", "fee_percent" => "20,00"})
           |> redirected_to() == "/admin/salas/configuracion"

    assert Repo.get!(Rooms.Room, room.id).entry_minor == 1000
    {:ok, first_room, _} = live(first.conn, "/salas/#{room.id}")
    {:ok, second_room, _} = live(second.conn, "/salas/#{room.id}")
    assert has_element?(first_room, "#room-roster", first.user.username)
    assert has_element?(first_room, "#room-roster", second.user.username)
    render_click(first_room, "ready", %{"ready" => "true"})
    render_click(second_room, "ready", %{"ready" => "true"})
    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    assert has_element?(first_room, "#open-game[href='/partidas/#{match.id}']")
    assert has_element?(first_room, "#room-roster", first.user.username)
    assert has_element?(first_room, "#room-roster", second.user.username)
    assert get(first.conn, "/partidas/#{match.id}") |> html_response(200) =~ "10 segundos"

    assert {:ok, %{roster: %{phase: "running", rows: fixed}}} =
             Rooms.snapshot(get_session(first.conn, :user_token), room.id)

    assert Enum.map(fixed, & &1.name) == Enum.map(players, & &1.user.username)

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"}),
                 :ok,
                 %{"seq" => 1}

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"}),
                 :error,
                 %{reason: "sequence"}

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{
                   "seq" => 2,
                   "action" => "right",
                   "score" => 9999
                 }),
                 :error,
                 %{reason: "invalid_input"}

    GameFixtures.Clock.advance(1000)

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{"seq" => 2, "action" => "stop"}),
                 :ok,
                 %{"seq" => 2}

    GameFixtures.Clock.advance(9000)

    assert {:ok, %{"status" => "pending_settlement", "outcome" => outcome}} =
             GameRuntime.advance(match.id)

    assert [%{"user_id" => winner, "score" => 10}, %{"score" => 0}] = outcome["players"]
    assert winner == first.user.id
    {:ok, result, _} = live(first.conn, "/partidas/#{match.id}/resultado")
    assert has_element?(result, "#match-prize", "Sin confirmar")

    assert {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert has_element?(result, "#match-prize", "17 chapitas")
    assert has_element?(result, "#match-net", "7 chapitas")
    assert has_element?(result, "#match-fee", "15,00% · 3 chapitas")
    assert settled.outcome == outcome
    assert settled.contract["payout_version"] == "fixture-highest-score-v1"

    for {player, balance, prize, net} <- [
          {first, "107 chapitas", "17 chapitas", "7 chapitas"},
          {second, "90 chapitas", "0 chapitas", "-10 chapitas"}
        ] do
      {:ok, wallet, _} = live(player.conn, "/saldo")
      assert has_element?(wallet, "#available-balance", balance)
      assert has_element?(wallet, "#reserved-balance", "0 chapitas")
      history = render(wallet)
      assert history =~ "Entrada ya comprometida 10 chapitas"
      assert history =~ "Premio #{prize}"
      assert history =~ "Beneficio neto de una partida #{net}"
      {:ok, reloaded, _} = live(player.conn, "/partidas/#{match.id}/resultado")
      assert has_element?(reloaded, "#match-prize", prize)
    end

    outsider = log_in_user(build_conn(), user_fixture())
    assert get(outsider, "/partidas/#{match.id}") |> response(404)
    assert {:error, {:redirect, %{to: "/"}}} = live(outsider, "/partidas/#{match.id}/resultado")
  end

  defp funded_player(conn) do
    user = user_fixture()
    conn = log_in_user(conn, user)

    assert post(conn, "/saldo/recargas", %{
             "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "100,00"}
           })
           |> redirected_to() == "/saldo"

    %{conn: conn, user: user}
  end

  defp settings,
    do: %{
      "max_active_rooms" => "2",
      "min_players" => "2",
      "max_players" => "3",
      "entry_amount" => "10,00",
      "fee_percent" => "15,00",
      "fee_version" => "fixture-fee-v1",
      "rules_version" => "fixture-rules-short-v1"
    }

  defp save(conn, attrs), do: post(conn, "/admin/salas/configuracion", %{"settings" => attrs})
end
