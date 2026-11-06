defmodule JuegamuchachonWeb.SnakeImpulsoJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements, Wallets}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius) do
      count = Application.get_env(:juegamuchachon, :snake_boost_food, 1)

      %{
        seed: {51, 51, 51},
        food:
          for(i <- 1..count, do: {-150.0 + i / 100, 0.0}) ++
            for(i <- 1..(40 - count), do: {i * 2.0 - 40, -300.0})
      }
    end
  end

  setup do
    keys = [:snake_preview_enabled, :snake_initializer, :snake_boost_food]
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

  test "new offer buys 500ms once, retains zero-score credit through taps and reconnect, privately",
       %{conn: conn} do
    {match, first, second, a, b} = start(conn)
    financial_before = finance([first, second])
    assert match.contract["game_release"] == "0.3.0"
    assert match.contract["rules_version"] == "snake-configured-impulso-rules-v1"
    assert match.contract["boost_quantum_ms"] == 500
    assert match.contract["speed_per_second"] == 90
    assert match.contract["boost_speed_per_second"] == 150

    assert read(a)["impulso"] == %{
             "user_id" => first.user.id,
             "available" => false,
             "reason" => "no_resource",
             "credit_ms" => 0,
             "boosting" => false
           }

    input(a, 1, true)
    GameFixtures.Clock.advance(50)
    {:ok, grown} = GameRuntime.advance(match.id)
    assert own(grown, first)["score"] == 1
    refute own(grown, first)["boosting"]
    assert read(a)["impulso"]["reason"] == "earned_mass"
    input(a, 2, true)
    GameFixtures.Clock.advance(50)
    {:ok, paid} = GameRuntime.advance(match.id)
    assert own(paid, first)["score"] == 0
    assert own(paid, first)["boosting"]
    assert_in_delta own(paid, first)["x"] - own(grown, first)["x"], 7.5, 0.001
    assert length(paid["food"]) == 39
    assert paid["natural_introduced"] == 40

    assert read(a)["impulso"] == %{
             "user_id" => first.user.id,
             "available" => true,
             "reason" => "prepaid",
             "credit_ms" => 450,
             "boosting" => true
           }

    input(a, 3, false)
    GameFixtures.Clock.advance(50)
    {:ok, released} = GameRuntime.advance(match.id)
    refute own(released, first)["boosting"]
    assert read(a)["impulso"]["credit_ms"] == 450
    Process.unlink(a.channel_pid)
    Phoenix.ChannelTest.close(a)
    a = channel(first, match.id)
    assert read(a)["impulso"]["credit_ms"] == 450
    assert read(b)["impulso"]["user_id"] == second.user.id
    assert read(b)["impulso"]["credit_ms"] == 0
    refute Map.has_key?(paid, "impulso")
    for p <- read(a)["players"], do: refute(Map.has_key?(p, "boost_credit_ms"))
    # A real runtime broadcast carries a separately projected own resource for each subscriber.
    test_pid = self()
    handler = "impulso-bytes-#{match.id}"

    :ok =
      :telemetry.attach(
        handler,
        [:juegamuchachon, :game, :snapshot],
        fn _, measurements, _, _ -> send(test_pid, {:snapshot_metrics, measurements}) end,
        nil
      )

    on_exit(fn -> :telemetry.detach(handler) end)
    send(GameRuntime.pid(match.id), :tick)
    assert_push "state", %{"impulso" => %{"user_id" => id, "credit_ms" => credit}}
    assert {id, credit} in [{first.user.id, 450}, {second.user.id, 0}]
    assert_push "state", %{"impulso" => %{"user_id" => other_id, "credit_ms" => other_credit}}

    assert Enum.sort([{id, credit}, {other_id, other_credit}]) ==
             Enum.sort([{first.user.id, 450}, {second.user.id, 0}])

    assert_receive {:snapshot_metrics, measurements}

    assert measurements.bytes ==
             max(byte_size(Jason.encode!(read(a))), byte_size(Jason.encode!(read(b))))

    for seq <- 4..12 do
      input(a, seq, true)
      GameFixtures.Clock.advance(50)
      {:ok, s} = GameRuntime.advance(match.id)
      assert own(s, first)["boosting"]
      assert own(s, first)["score"] == 0
    end

    assert read(a)["impulso"]["credit_ms"] == 0
    GameFixtures.Clock.advance(50)
    {:ok, exhausted} = GameRuntime.advance(match.id)
    refute own(exhausted, first)["boosting"]
    assert read(a)["impulso"]["reason"] == "no_resource"
    assert_in_delta own(exhausted, first)["x"], -61.5, 0.001
    assert finance([first, second]) == financial_before
    # No post-deadline input, duplicate settlement or extra movement charge.
    GameFixtures.Clock.advance(300_000 - exhausted["elapsed_ms"])
    assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
    assert outcome["elapsed_ms"] == 300_000

    assert {:error, :unauthorized} =
             GameRuntime.input(identity(first), match.id, %{
               "seq" => 13,
               "angle" => 0.0,
               "boost" => true
             })

    assert {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert Enum.map(settled.financial_receipt["players"], & &1["prize_minor"]) == [8500, 8500]
    assert settled.financial_receipt["fee_minor"] == 3000

    {:ok, standings} =
      Juegamuchachon.Settlements.Standings.read(get_session(first.conn, :user_token), match.id)

    assert standings.finality == :settled

    assert Enum.all?(
             standings.players,
             &(&1.rank == 1 && &1.score == 0 && &1.prize_minor == 8500 && &1.net_minor == -1500)
           )

    assert Enum.sort(Enum.map(standings.players, & &1.username)) ==
             Enum.sort([first.user.username, second.user.username])

    for player <- [first, second] do
      wallet = Repo.get!(Wallets.Wallet, player.user.id)
      assert {wallet.available_minor, wallet.reserved_minor} == {18_500, 0}

      assert Repo.aggregate(
               from(o in Wallets.Operation,
                 where: o.user_id == ^player.user.id and o.kind == "match_settlement"
               ),
               :count
             ) == 1
    end

    for p <- [first, second] do
      {:ok, result, _} = live(p.conn, "/partidas/#{match.id}/resultado")
      assert has_element?(result, "#match-prize", "85 chapitas")
      assert has_element?(result, "#result-players [data-result-row]", p.user.username)
      assert has_element?(result, "#result-players", "puesto compartido")
    end
  end

  test "stale held input releases acceleration without consuming remaining credit; protected return explains suppression",
       %{conn: conn} do
    {match, first, _second, a, _b} = start(conn)
    input(a, 1, false)
    GameFixtures.Clock.advance(50)
    GameRuntime.advance(match.id)
    input(a, 2, true)
    GameFixtures.Clock.advance(350)
    {:ok, stale} = GameRuntime.advance(match.id)
    refute own(stale, first)["boosting"]
    assert read(a)["impulso"]["credit_ms"] == 200
    # Ordinary validated movement reaches contact/border and the real return lifecycle.
    GameFixtures.Clock.advance(6000)
    {:ok, protected} = GameRuntime.advance(match.id)
    assert own(protected, first)["protected_ms"] > 0
    input(a, 3, true)
    GameFixtures.Clock.advance(50)
    GameRuntime.advance(match.id)
    s = read(a)
    assert s["impulso"]["reason"] == "protected"
    refute s["impulso"]["available"]
    refute s["impulso"]["boosting"]
    assert s["impulso"]["credit_ms"] == 200
  end

  test "own availability is in the visible playing HUD outside the closed menu in both modes", %{
    conn: conn
  } do
    {match, first, _second, _a, _b} = start(conn)

    for {path, root} <- [
          {"/partidas/#{match.id}", "#authoritative-game"},
          {"/practica/serpientes", "#snake-practice"}
        ] do
      page = get(first.conn, path) |> html_response(200) |> LazyHTML.from_document()
      assert Enum.count(LazyHTML.query(page, "#{root} > header.snake-hud #snake-impulso")) == 1
      assert Enum.count(LazyHTML.query(page, "#snake-game-menu #snake-impulso")) == 0
    end
  end

  test "foreign and revoked sessions cannot request another participant's private availability",
       %{conn: conn} do
    {match, first, _second, a, _b} = start(conn)
    stranger = %{conn: log_in_user(conn, user_fixture())}
    assert {:error, :unauthorized} = GameRuntime.view(identity(stranger), match.id)

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(stranger.conn, :user_token)}}
      )

    assert {:error, %{reason: "unauthorized"}} =
             subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    assert_reply Phoenix.ChannelTest.push(a, "snapshot", %{"user_id" => first.user.id}),
                 :error,
                 %{reason: "invalid_input"}

    identity = identity(first)
    Juegamuchachon.Accounts.delete_user_session_token(get_session(first.conn, :user_token))
    assert {:error, :unauthorized} = GameRuntime.view(identity, match.id)
  end

  defp finance(players) do
    ids = Enum.map(players, & &1.user.id)

    {Repo.all(from w in Wallets.Wallet, where: w.user_id in ^ids, order_by: w.user_id),
     Repo.all(from o in Wallets.Operation, where: o.user_id in ^ids, order_by: o.id)}
  end

  defp read(channel) do
    ref = Phoenix.ChannelTest.push(channel, "snapshot", %{})
    assert_reply ref, :ok, state
    state
  end

  defp start(conn) do
    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
        settings |> Ecto.Changeset.change(max_players: 2) |> Repo.update()
      end)

    {:ok, q} = Juegamuchachon.Games.SnakeImpulsoProfile.quote(%{max_players: 2})
    {:ok, room} = Repo.insert(struct(Rooms.Room, q))

    players =
      for _ <- 1..2 do
        user = user_fixture()
        player = log_in_user(conn, user)

        post(player, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert post(player, "/salas/#{room.id}/entrar", %{
                 "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
               })
               |> redirected_to() == "/salas/#{room.id}"

        %{user: user, conn: player}
      end

    [first, second] = players

    for player <- players, do: assert({:ok, _, _} = live(player.conn, "/salas/#{room.id}"))

    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    {match, first, second, channel(first, match.id), channel(second, match.id)}
  end

  defp identity(player) do
    {:ok, identity} = Juegamuchachon.Games.authenticate(get_session(player.conn, :user_token))
    identity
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

  defp input(channel, seq, boost) do
    assert_reply Phoenix.ChannelTest.push(channel, "input", %{
                   "seq" => seq,
                   "angle" => 0.0,
                   "boost" => boost
                 }),
                 :ok,
                 %{"seq" => ^seq}
  end

  defp own(state, player), do: Enum.find(state["players"], &(&1["user_id"] == player.user.id))
end
