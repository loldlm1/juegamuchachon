defmodule JuegamuchachonWeb.SnakeFeedbackJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements, Wallets}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(roster, _radius) do
      count = 20 * length(roster)

      %{
        seed: {51, 51, 51},
        food: for(i <- 1..count, do: {-150.0 * :math.sqrt(length(roster) / 2) + i / 100, 0.0})
      }
    end
  end

  setup do
    keys = [:snake_preview_enabled, :snake_initializer]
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

  test "real simultaneous opponent contact supplies bounded own return context without changing finances",
       %{conn: conn} do
    {match, first, second, a, b, []} = start(conn, 2)
    before = finance([first, second])

    assert read(a)["encounter"] == %{
             "user_id" => first.user.id,
             "cause" => nil,
             "retained_mass" => 0
           }

    input(a, 1, false, 0.0)
    input(b, 1, false, :math.pi())
    GameFixtures.Clock.advance(1600)
    {:ok, public} = GameRuntime.advance(match.id)
    refute Map.has_key?(public, "encounter")

    for {player, channel} <- [{first, a}, {second, b}] do
      state = read(channel)
      p = own(state, player)
      assert p["deaths"] == 1
      assert p["protected_ms"] == 2000

      assert state["encounter"] == %{
               "user_id" => player.user.id,
               "cause" => "opponent",
               "retained_mass" => 0
             }

      assert Enum.all?(state["players"], &(not Map.has_key?(&1, "last_cause")))
    end

    assert own(public, first)["last_loss"] == 40
    assert finance([first, second]) == before
    assert match.contract["game_release"] == "0.5.2"
    assert match.contract["feedback_version"] == "encounter-v1"

    page = get(first.conn, "/partidas/#{match.id}") |> html_response(410)
    refute page =~ "game-canvas"
    assert page =~ "/partidas/#{match.id}/resultado"
    assert get(first.conn, "/practica/serpientes").status == 404
  end

  test "earned boundary return retains its original mass and cause across reconnect, protection and later spending",
       %{conn: conn} do
    {match, first, second, a, b, []} = start(conn, 2)
    input(a, 1, false)
    input(b, 1, false)
    GameFixtures.Clock.advance(50)
    {:ok, grown} = GameRuntime.advance(match.id)
    assert own(grown, first)["score"] == 40

    state =
      Enum.reduce(2..81, grown, fn seq, state ->
        Process.sleep(30)
        input(a, seq, false, wrap(own(state, first)["angle"] + 1))
        input(b, seq, false, wrap(own(state, second)["angle"] + 1))
        GameFixtures.Clock.advance(100)
        {:ok, next} = GameRuntime.advance(match.id)
        assert own(next, first)["deaths"] == 0
        next
      end)

    {returned, seq} =
      Enum.reduce_while(82..220, {state, 82}, fn seq, {state, _} ->
        Process.sleep(30)
        p = own(state, first)
        input(a, seq, false, :math.atan2(p["y"], p["x"]))
        input(b, seq, false, wrap(own(state, second)["angle"] + 1))
        GameFixtures.Clock.advance(100)
        {:ok, next} = GameRuntime.advance(match.id)

        if own(next, first)["deaths"] > 0,
          do: {:halt, {next, seq + 1}},
          else: {:cont, {next, seq + 1}}
      end)

    p = own(returned, first)
    assert p["deaths"] == 1
    assert p["score"] > 0
    context = read(a)["encounter"]

    assert context == %{
             "user_id" => first.user.id,
             "cause" => "boundary",
             "retained_mass" => p["score"]
           }

    before = finance([first, second])
    Process.unlink(a.channel_pid)
    Phoenix.ChannelTest.close(a)
    a = channel(first, match.id)
    assert read(a)["encounter"] == context
    GameFixtures.Clock.advance(500)
    {:ok, later} = GameRuntime.advance(match.id)
    assert own(later, first)["protected_ms"] == p["protected_ms"] - 500
    assert read(a)["encounter"] == context
    GameFixtures.Clock.advance(1500)
    {:ok, _} = GameRuntime.advance(match.id)
    input(a, seq, true)
    GameFixtures.Clock.advance(50)
    {:ok, spent} = GameRuntime.advance(match.id)
    assert own(spent, first)["score"] == context["retained_mass"] - 1
    assert read(a)["encounter"] == context
    assert read(b)["encounter"]["user_id"] == second.user.id
    assert finance([first, second]) == before

    assert_reply Phoenix.ChannelTest.push(a, "input", %{
                   "seq" => seq + 1,
                   "angle" => 0.0,
                   "boost" => false,
                   "encounter" => context
                 }),
                 :error,
                 %{reason: "invalid_input"}

    GameFixtures.Clock.advance(30_000)
    assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
    assert outcome["elapsed_ms"] == 30_000
    assert {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["gross_minor"] == 20000
    assert settled.financial_receipt["fee_minor"] == 3000
  end

  test "saved 0.4.0 remains readable without the new private context", %{conn: conn} do
    {match, _first, _second, a, _b, []} = start(conn, 2, true)
    assert match.contract["game_release"] == "0.4.0"
    refute Map.has_key?(match.contract, "feedback_version")
    refute Map.has_key?(read(a), "encounter")
  end

  test "an incompatible persisted runtime profile denies HTTP and Channel access without financial effects",
       %{conn: conn} do
    {match, first, second, _a, _b, []} = start(conn, 2)
    before = finance([first, second])
    original = match.contract
    incompatible = Map.put(original, "adapter", "snake-configured-unreviewed-v1")
    Repo.update!(Ecto.Changeset.change(match, contract: incompatible))
    assert get(first.conn, "/partidas/#{match.id}").status == 404

    assert {:ok, socket} =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
             )

    assert {:error, %{reason: "unauthorized"}} =
             subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    assert finance([first, second]) == before
    Repo.update!(Ecto.Changeset.change(Repo.get!(Rooms.Match, match.id), contract: original))
    assert get(first.conn, "/partidas/#{match.id}").status == 410
    assert finance([first, second]) == before
  end

  defp wrap(a), do: :math.atan2(:math.sin(a), :math.cos(a))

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

  defp start(conn, n, historical \\ false) do
    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
        settings |> Ecto.Changeset.change(max_players: n, duration_seconds: 30) |> Repo.update()
      end)

    {:ok, room} =
      if historical do
        {:ok, q} =
          Juegamuchachon.Games.SnakeCoilingProfile.quote(%{max_players: n, duration_seconds: 30})

        Repo.insert(struct(Rooms.Room, q))
      else
        Rooms.open_game_room("snake-primitive")
      end

    players =
      for _ <- 1..n do
        user = user_fixture()
        player = log_in_user(conn, user)

        post(player, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert {:ok, _} =
                 Juegamuchachon.GameFixtures.reserve_saved_snake(player, room.id, %{
                   "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
                 })

        %{user: user, conn: player}
      end

    [first, second | rest] = players

    for player <- players,
        do:
          assert(
            {:ok, _, _} =
              live(
                Juegamuchachon.GameFixtures.connect_saved_snake(player.conn, room.id),
                "/salas/#{room.id}"
              )
          )

    match = Repo.get_by!(Rooms.Match, room_id: room.id)

    {match, first, second, channel(first, match.id), channel(second, match.id),
     Enum.map(rest, &{&1, channel(&1, match.id)})}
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

  defp input(channel, seq, boost, angle \\ 0.0) do
    ref =
      Phoenix.ChannelTest.push(channel, "input", %{
        "seq" => seq,
        "angle" => angle,
        "boost" => boost
      })

    receive do
      %Phoenix.Socket.Reply{ref: ^ref, status: :ok, payload: %{"seq" => ^seq}} ->
        :ok

      %Phoenix.Socket.Reply{ref: ^ref, status: status, payload: payload} ->
        flunk("Input #{seq} rejected: #{inspect({status, payload})}")
    after
      1_000 -> flunk("Input #{seq} ACK timed out after one second")
    end
  end

  defp own(state, player), do: Enum.find(state["players"], &(&1["user_id"] == player.user.id))
end
