defmodule JuegamuchachonWeb.SnakeDuelJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius) do
      near = Application.get_env(:juegamuchachon, :snake_test_food, [{-100.0, 0.0}])

      %{
        seed: {49, 49, 49},
        food: near ++ for(i <- Enum.take(1..40, 40 - length(near)), do: {i * 2.0 - 40, 300.0})
      }
    end
  end

  setup do
    keys = [:snake_preview_enabled, :snake_initializer, :snake_test_food]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    Application.put_env(:juegamuchachon, :snake_initializer, Layout)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    :ok
  end

  test "isolated discovery through authoritative food and deadline settles a duel once", %{
    conn: conn
  } do
    assert get(conn, "/") |> html_response(200) =~ "Serpientes"
    {:ok, room} = Rooms.open_snake_preview_room()
    assert room.game_key == "snake-primitive"
    assert room.game_release == "0.1.0"
    assert {room.entry_minor, room.fee_basis_points, room.max_players} == {10_000, 1500, 2}
    # Fixture economics cannot mutate this candidate offer.
    {:ok, _} = Rooms.configure_fixture(%{"entry_minor" => 2000, "fee_basis_points" => 5000})
    [first, second] = players = for _ <- 1..2, do: funded_player(conn)

    for %{conn: player} <- players do
      assert post(player, "/juegos/serpientes-preview/competicion", %{}) |> response(403)

      quote = get(player, "/salas/#{room.id}") |> html_response(200)
      assert quote =~ "100 chapitas" and quote =~ "15,00%" and quote =~ "300 segundos"
      reserve(player, room.id)
    end

    {:ok, one, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
        "/salas/#{room.id}"
      )

    {:ok, _two, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(second.conn, room.id),
        "/salas/#{room.id}"
      )

    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    assert has_element?(one, "#retired-match-result[href='/partidas/#{match.id}/resultado']")
    assert match.contract["game_release"] == "0.1.0"
    assert match.contract["duration_ms"] == 300_000
    assert match.contract["entry_minor"] == 10_000
    refute get(first.conn, "/partidas/#{match.id}") |> html_response(410) =~ "game-canvas"
    a = channel(first, match.id)
    b = channel(second, match.id)
    steer(a, 1, 0.0)
    steer(b, 1, :math.pi() / 2)

    assert_reply Phoenix.ChannelTest.push(a, "input", %{
                   "seq" => 2,
                   "angle" => 0.0,
                   "score" => 999
                 }),
                 :error,
                 %{reason: "invalid_input"}

    assert_reply Phoenix.ChannelTest.push(a, "input", %{"seq" => 1, "angle" => 0.0}), :error, %{
      reason: "sequence"
    }

    {:ok, initial} = GameRuntime.advance(match.id)
    assert length(initial["food"]) == 40
    assert initial["natural_introduced"] == 40
    assert Enum.all?(initial["players"], &(&1["score"] == 0))
    GameFixtures.Clock.advance(1000)
    {:ok, grown} = GameRuntime.advance(match.id)
    assert Enum.find(grown["players"], &(&1["user_id"] == first.user.id))["score"] == 1
    assert grown["natural_introduced"] <= 42
    assert length(grown["food"]) == 40
    first_body = Enum.find(grown["players"], &(&1["user_id"] == first.user.id))["body"]
    assert length(first_body) > length(hd(initial["players"])["body"])
    GameFixtures.Clock.advance(299_000)

    assert {:ok, %{"status" => "pending_settlement", "outcome" => outcome}} =
             GameRuntime.advance(match.id)

    assert [%{"user_id" => winner, "score" => 1, "rank" => 1}, %{"score" => 0, "rank" => 2}] =
             outcome["players"]

    assert winner == first.user.id
    assert Repo.get!(Rooms.Match, match.id).outcome == outcome
    assert {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["fee_minor"] == 3000

    for {player, prize, balance, net} <- [
          {first, "120 chapitas", "220 chapitas", "20 chapitas"},
          {second, "50 chapitas", "150 chapitas", "-50 chapitas"}
        ] do
      {:ok, result, _} = live(player.conn, "/partidas/#{match.id}/resultado")
      assert has_element?(result, "#match-prize", prize)
      assert has_element?(result, "#match-net", net)
      {:ok, wallet, _} = live(player.conn, "/saldo")
      assert has_element?(wallet, "#available-balance", balance)
      assert has_element?(wallet, "#reserved-balance", "0 chapitas")
    end

    outsider = log_in_user(build_conn(), user_fixture())
    assert get(outsider, "/partidas/#{match.id}") |> response(404)
    assert {:error, {:redirect, %{to: "/"}}} = live(outsider, "/partidas/#{match.id}/resultado")
  end

  for food <- [[], [{-100.0, 0.0}, {100.0, 0.0}]] do
    @food food
    test "equal earned scores #{length(food)} share 85 each through real play", %{conn: conn} do
      Application.put_env(:juegamuchachon, :snake_test_food, @food)
      {:ok, room} = Rooms.open_snake_preview_room()
      [first, second] = players = for _ <- 1..2, do: funded_player(conn)
      for player <- players, do: reserve(player.conn, room.id)

      {:ok, _, _} =
        live(
          Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
          "/salas/#{room.id}"
        )

      {:ok, _, _} =
        live(
          Juegamuchachon.GameFixtures.connect_saved_snake(second.conn, room.id),
          "/salas/#{room.id}"
        )

      match = Repo.get_by!(Rooms.Match, room_id: room.id)
      steer(channel(first, match.id), 1, 0.0)
      steer(channel(second, match.id), 1, :math.pi())
      GameFixtures.Clock.advance(300_000)
      assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)

      assert Enum.map(outcome["players"], & &1["score"]) == [
               div(length(@food), 2),
               div(length(@food), 2)
             ]

      assert Enum.map(outcome["players"], & &1["rank"]) == [1, 1]
      {:ok, settled} = Settlements.settle(match.id)
      assert Enum.map(settled.financial_receipt["players"], & &1["prize_minor"]) == [8500, 8500]
      assert settled.financial_receipt["fee_minor"] == 3000
    end
  end

  test "fixture availability cannot cancel or reprice the isolated candidate", %{conn: conn} do
    %{conn: owner} = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    {:ok, room} = Rooms.open_snake_preview_room()
    first = funded_player(conn)
    reserve(first.conn, room.id)

    assert post(owner, "/admin/salas/disponibilidad", %{
             "modes" => %{"competition_enabled" => "false", "practice_enabled" => "false"}
           })
           |> redirected_to() == "/admin/salas/configuracion"

    assert Repo.get!(Rooms.Room, room.id).status == "waiting"
    refute Juegamuchachon.Catalog.available?(Juegamuchachon.Catalog.snake_preview(), :competition)
    second = funded_player(conn)
    reserve(second.conn, room.id)

    {:ok, _, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
        "/salas/#{room.id}"
      )

    {:ok, _, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(second.conn, room.id),
        "/salas/#{room.id}"
      )

    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    assert match.contract["entry_minor"] == 10_000
    assert match.contract["fee_basis_points"] == 1500
  end

  test "candidate reservations release once before start and share the aggregate room cap", %{
    conn: conn
  } do
    {:ok, room} = Rooms.open_snake_preview_room()
    {:ok, _} = Rooms.open_fixture_room()
    assert {:error, :room_capacity} = Rooms.open_snake_preview_room()
    player = funded_player(conn)
    reserve(player.conn, room.id)
    attrs = %{"leave" => %{"operation_id" => Ecto.UUID.generate()}}

    for _ <- 1..2 do
      assert post(player.conn, "/salas/#{room.id}/salir", attrs) |> redirected_to() == "/salas"
    end

    {:ok, wallet, _} = live(player.conn, "/saldo")
    assert has_element?(wallet, "#available-balance", "200 chapitas")
    assert has_element?(wallet, "#reserved-balance", "0 chapitas")
    assert Repo.get!(Rooms.Room, room.id).status == "waiting"
  end

  test "forty natural points collect once and replacement starts only on authoritative seconds",
       %{conn: conn} do
    Application.put_env(
      :juegamuchachon,
      :snake_test_food,
      for(i <- 1..40, do: {-150.0 + i / 100, 0.0})
    )

    {:ok, room} = Rooms.open_snake_preview_room()
    [first, second] = players = for _ <- 1..2, do: funded_player(conn)
    for player <- players, do: reserve(player.conn, room.id)

    {:ok, _, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
        "/salas/#{room.id}"
      )

    {:ok, _, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(second.conn, room.id),
        "/salas/#{room.id}"
      )

    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    steer(channel(first, match.id), 1, 0.0)
    steer(channel(second, match.id), 1, :math.pi() / 2)
    GameFixtures.Clock.advance(50)
    {:ok, picked} = GameRuntime.advance(match.id)
    assert Enum.map(picked["players"], & &1["score"]) == [40, 0]
    assert picked["food"] == []
    assert picked["natural_introduced"] == 40
    GameFixtures.Clock.advance(949)
    {:ok, no_credit} = GameRuntime.advance(match.id)
    assert no_credit["food"] == []
    assert no_credit["natural_introduced"] == 40
    GameFixtures.Clock.advance(1)
    {:ok, replaced} = GameRuntime.advance(match.id)
    assert length(replaced["food"]) == 2
    assert replaced["natural_introduced"] == 42
    GameFixtures.Clock.advance(298_999)
    {:ok, bounded} = GameRuntime.advance(match.id)
    assert bounded["natural_introduced"] <= 40 + div(2 * bounded["elapsed_ms"], 1000)
    assert length(bounded["food"]) <= 40

    assert Enum.all?(bounded["food"], fn food ->
             food["x"] * food["x"] + food["y"] * food["y"] <= 397 * 397 + 1
           end)

    GameFixtures.Clock.advance(1)
    {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
    GameFixtures.Clock.advance(900_000)
    assert {:ok, %{"outcome" => ^outcome}} = GameRuntime.advance(match.id)
    assert Enum.sum(Enum.map(outcome["players"], & &1["score"])) <= 640
  end

  test "a disabled runtime cannot admit candidate entries through a direct room request", %{
    conn: conn
  } do
    {:ok, room} = Rooms.open_snake_preview_room()
    player = funded_player(conn)
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
    refute Juegamuchachon.Catalog.available?(Juegamuchachon.Catalog.snake_preview(), :competition)

    {:ok, quote, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(player.conn, room.id),
        "/salas/#{room.id}"
      )

    assert has_element?(quote, "#room-join-form button[disabled]")

    assert post(player.conn, "/salas/#{room.id}/entrar", %{
             "join" => %{
               "operation_id" => Ecto.UUID.generate(),
               "quote_id" => room.id
             }
           })
           |> response(403)

    assert Repo.get!(Juegamuchachon.Wallets.Wallet, player.user.id).reserved_minor == 0
    assert Repo.get_by(Rooms.Participation, room_id: room.id, user_id: player.user.id) == nil
  end

  test "scheduled server ticks publish and save the real five-minute deadline", %{conn: conn} do
    Application.put_env(:juegamuchachon, :game_runtime_auto_tick, true)
    {:ok, room} = Rooms.open_snake_preview_room()
    [first, second] = players = for _ <- 1..2, do: funded_player(conn)
    for player <- players, do: reserve(player.conn, room.id)

    {:ok, _, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
        "/salas/#{room.id}"
      )

    {:ok, _, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(second.conn, room.id),
        "/salas/#{room.id}"
      )

    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    steer(channel(first, match.id), 1, 0.0)
    steer(channel(second, match.id), 1, :math.pi() / 2)
    runtime = GameRuntime.pid(match.id)
    monitor = Process.monitor(runtime)
    GameFixtures.Clock.advance(300_000)
    assert_receive {:DOWN, ^monitor, :process, ^runtime, :normal}, 5000
    saved = Repo.get!(Rooms.Match, match.id)
    assert saved.status == "pending_settlement"
    assert_push "state", %{"status" => "pending_settlement", "outcome" => outcome}, 1000
    assert [%{"score" => 1}, %{"score" => 0}] = outcome["players"]
    assert Repo.get!(Rooms.Match, match.id).outcome == outcome
    {:ok, settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["fee_minor"] == 3000
  end

  test "candidate stays unavailable in production and staging despite persisted flags", %{
    conn: conn
  } do
    for environment <- [:prod, :staging] do
      old = Application.get_env(:juegamuchachon, :environment)
      Application.put_env(:juegamuchachon, :environment, environment)
      assert get(conn, "/") |> html_response(200) =~ "En proyecto"
      assert {:error, :preview_disabled} = Rooms.open_snake_preview_room()
      assert post(conn, "/juegos/serpientes-preview/competicion", %{}) |> response(403)
      Application.put_env(:juegamuchachon, :environment, old)
    end
  end

  defp funded_player(conn) do
    user = user_fixture()
    conn = log_in_user(conn, user)

    assert post(conn, "/saldo/recargas", %{
             "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
           })
           |> redirected_to() == "/saldo"

    %{conn: conn, user: user}
  end

  defp reserve(conn, room) do
    attrs = %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room}

    assert {:ok, _} =
             Juegamuchachon.GameFixtures.reserve_saved_snake(conn, room, %{"join" => attrs})

    assert {:ok, _} =
             Juegamuchachon.GameFixtures.reserve_saved_snake(conn, room, %{"join" => attrs})
  end

  defp channel(player, id) do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(player.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> id)

    channel
  end

  defp steer(channel, seq, angle),
    do:
      assert_reply(
        Phoenix.ChannelTest.push(channel, "input", %{"seq" => seq, "angle" => angle}),
        :ok,
        %{"seq" => ^seq}
      )
end
