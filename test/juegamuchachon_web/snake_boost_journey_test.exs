defmodule JuegamuchachonWeb.SnakeBoostJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius) do
      count = Application.get_env(:juegamuchachon, :snake_boost_food, 2)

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

  test "public earned food, prepaid rapid taps and deadline settle the current integral mass", %{
    conn: conn
  } do
    {match, first, second, a, _b} = start(conn)
    assert match.contract["boost_speed_per_second"] == 150
    assert match.contract["boost_quantum_ms"] == 250
    assert match.contract["boost_cost_mass"] == 1
    input(a, 1, true)
    GameFixtures.Clock.advance(50)
    {:ok, grown} = GameRuntime.advance(match.id)
    assert own(grown, first)["score"] == 2
    assert_in_delta own(grown, first)["x"], -145.5, 0.001
    refute own(grown, first)["boosting"]
    assert grown["boost_enabled"]

    input(a, 2, true)
    GameFixtures.Clock.advance(50)
    {:ok, paid} = GameRuntime.advance(match.id)
    assert own(paid, first)["score"] == 1
    assert own(paid, first)["boosting"]
    assert_in_delta own(paid, first)["x"] - own(grown, first)["x"], 7.5, 0.001
    assert_in_delta body_length(own(paid, first)["body"]), 52, 0.003
    assert length(paid["food"]) == 38
    assert paid["natural_introduced"] == 40

    Process.unlink(a.channel_pid)
    Phoenix.ChannelTest.close(a)
    a = channel(first, match.id)

    for i <- 1..9 do
      input(a, i * 2 + 1, false)
      GameFixtures.Clock.advance(50)
      {:ok, released} = GameRuntime.advance(match.id)
      refute own(released, first)["boosting"]
      input(a, i * 2 + 2, true)
      GameFixtures.Clock.advance(50)
      {:ok, _} = GameRuntime.advance(match.id)
    end

    {:ok, empty} = GameRuntime.advance(match.id)
    assert own(empty, first)["score"] == 0
    assert_in_delta body_length(own(empty, first)["body"]), 48, 0.003
    GameFixtures.Clock.advance(50)
    {:ok, unpaid} = GameRuntime.advance(match.id)
    assert_in_delta own(unpaid, first)["x"] - own(empty, first)["x"], 4.5, 0.001
    refute own(unpaid, first)["boosting"]

    for attrs <- [
          %{"seq" => 21, "angle" => 0, "boost" => 1},
          %{"seq" => 21, "angle" => 0, "boost" => true, "cost" => 0},
          %{"seq" => 21, "angle" => 0, "boost" => true, "score" => 50}
        ] do
      assert_reply Phoenix.ChannelTest.push(a, "input", attrs), :error, %{reason: "invalid_input"}
    end

    GameFixtures.Clock.advance(298_950)

    assert {:ok, %{"status" => "pending_settlement", "outcome" => outcome}} =
             GameRuntime.advance(match.id)

    assert Enum.map(outcome["players"], & &1["score"]) == [0, 0]

    assert {:error, :unauthorized} =
             GameRuntime.input(identity(first), match.id, %{
               "seq" => 21,
               "angle" => 0,
               "boost" => true
             })

    assert Repo.get!(Rooms.Match, match.id).outcome == outcome
    assert {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert Enum.map(settled.financial_receipt["players"], & &1["prize_minor"]) == [8500, 8500]
    assert settled.financial_receipt["fee_minor"] == 3000

    for player <- [first, second] do
      {:ok, result, _} = live(player.conn, "/partidas/#{match.id}/resultado")
      assert has_element?(result, "#match-prize", "85 chapitas")
    end
  end

  test "one-point mass, sustained fresh holds, and missing heartbeats cannot spend below zero", %{
    conn: conn
  } do
    Application.put_env(:juegamuchachon, :snake_boost_food, 1)
    {match, first, _second, a, _b} = start(conn)
    input(a, 1, false)
    GameFixtures.Clock.advance(50)
    {:ok, grown} = GameRuntime.advance(match.id)
    assert own(grown, first)["score"] == 1

    for seq <- 2..5 do
      input(a, seq, true)
      GameFixtures.Clock.advance(100)
      {:ok, state} = GameRuntime.advance(match.id)
      assert own(state, first)["score"] == 0
    end

    {:ok, stopped} = GameRuntime.advance(match.id)
    refute own(stopped, first)["boosting"]
    GameFixtures.Clock.advance(1000)
    {:ok, expired} = GameRuntime.advance(match.id)
    assert own(expired, first)["score"] >= 0
    refute own(expired, first)["boosting"]
  end

  defp start(conn) do
    {:ok, room} = Rooms.open_snake_adaptive_room(%{max_players: 2})

    players =
      for _ <- 1..2 do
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

    [first, second] = players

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
  defp body_length([_]), do: 0

  defp body_length([%{"x" => x, "y" => y}, %{"x" => a, "y" => b} = next | rest]),
    do: :math.sqrt(:math.pow(x - a, 2) + :math.pow(y - b, 2)) + body_length([next | rest])
end
