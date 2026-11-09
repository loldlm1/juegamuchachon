defmodule JuegamuchachonWeb.SnakeReconnectJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]

  import Phoenix.ChannelTest,
    except: [connect: 2, connect: 3, push: 3, close: 1, join: 2, socket: 1]

  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Accounts, GameFixtures, GameRuntime, Repo, Rooms, Settlements}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius) do
      %{
        seed: {55, 55, 55},
        food:
          for(i <- 1..9, do: {-150.0 + i / 100, 0.0}) ++
            for(i <- 1..31, do: {i * 2.0 - 40, -300.0})
      }
    end
  end

  setup do
    old =
      Map.new(
        [:snake_preview_enabled, :snake_initializer],
        &{&1, Application.fetch_env(:juegamuchachon, &1)}
      )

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

  test "disconnect keeps ordinary heading, paid boost credit, roster and commitment", %{
    conn: conn
  } do
    {match, [first, _], a} = start(conn)
    input(a, 1, false)
    advance(match, 50)
    input(a, 2, true)
    paid = advance(match, 50)
    assert own(paid, first)["score"] == 8
    assert own(paid, first)["boosting"]
    before = durable(match)
    close(a)
    {same, rejoined} = channel(first, match.id)
    assert same == paid
    # A second tab's newer hold must survive the old subscriber's delayed DOWN.
    {^same, newer} = channel(first, match.id)
    input(newer, 3, true)
    close(rejoined)
    next = advance(match, 50)
    assert own(next, first)["score"] == 8
    assert own(next, first)["boosting"]
    assert_in_delta own(next, first)["x"] - own(paid, first)["x"], 7.5, 0.001
    close(newer)
    expired = advance(match, 350)
    refute own(expired, first)["boosting"]
    ordinary = advance(match, 50)
    assert_in_delta own(ordinary, first)["x"] - own(expired, first)["x"], 4.5, 0.001
    assert_in_delta own(ordinary, first)["y"], 0, 0.001
    assert own(ordinary, first)["angle"] == own(paid, first)["angle"]
    assert own(ordinary, first)["score"] == 7
    {resumed, _} = channel(first, match.id)
    assert resumed == ordinary
    assert durable(match) == before
    assert map_size(resumed["sequences"]) == 2
    assert resumed["sequences"][to_string(first.user.id)] == 3
    assert resumed["natural_introduced"] == 40
  end

  test "same-account tabs share sequence, request budget and connection bound", %{conn: conn} do
    {match, [first, _], a} = start(conn)
    {_snapshot, b} = channel(first, match.id)
    input(a, 1, false)
    assert_reply Phoenix.ChannelTest.push(b, "input", attrs(1)), :error, %{reason: "sequence"}
    input(b, 2, false)
    for seq <- 3..19, do: input(if(rem(seq, 2) == 0, do: a, else: b), seq, false)
    close(a)
    {snapshot, c} = channel(first, match.id)
    assert snapshot["sequences"][to_string(first.user.id)] == 19

    assert_reply Phoenix.ChannelTest.push(c, "input", attrs(20)), :error, %{
      reason: "rate_limited"
    }

    advance(match, 1000)
    input(c, 20, false)
    extras = for _ <- 1..6, do: channel(first, match.id) |> elem(1)
    assert {:error, %{reason: "unauthorized"}} = join(first, match.id)
    Enum.each(extras, &close/1)
    close(b)
    {snapshot, _} = channel(first, match.id)
    assert snapshot["sequences"][to_string(first.user.id)] == 20
  end

  test "reconnect cannot repeat a collision drop or extend the protected return", %{conn: conn} do
    {match, [first, _], a} = start(conn)
    input(a, 1, false)
    advance(match, 50)
    # Valid steering and time reach the boundary; no score/outcome state is injected.
    {lost, seq} =
      Enum.reduce_while(2..150, {nil, 2}, fn seq, _ ->
        {:ok, state} = GameRuntime.advance(match.id)
        p = own(state, first)

        assert {:ok, _} =
                 GameRuntime.input(
                   a.assigns.identity,
                   match.id,
                   attrs(seq, false, :math.atan2(p["y"], p["x"]))
                 )

        next = advance(match, 50)

        if own(next, first)["deaths"] == 1,
          do: {:halt, {next, seq + 1}},
          else: {:cont, {next, seq + 1}}
      end)

    assert own(lost, first)["deaths"] == 1
    assert own(lost, first)["protected_ms"] == 2000
    assert own(lost, first)["last_loss"] >= 9
    drops = Enum.filter(lost["food"], &(&1["kind"] == "collision"))
    assert Enum.map(drops, & &1["value"]) == [div(own(lost, first)["last_loss"], 2)]
    before = durable(match)
    close(a)
    {resumed, rejoined} = channel(first, match.id)
    assert resumed == lost
    input(rejoined, seq, true)
    later = advance(match, 500)
    assert own(later, first)["protected_ms"] == 1500
    refute own(later, first)["boosting"]
    close(rejoined)
    {again, _} = channel(first, match.id)
    assert again == later
    unprotected = advance(match, 1500)
    assert own(unprotected, first)["protected_ms"] == 0
    assert own(unprotected, first)["deaths"] == 1
    assert own(unprotected, first)["last_collision_ms"] == own(lost, first)["last_collision_ms"]
    assert Enum.filter(unprotected["food"], &(&1["kind"] == "collision")) == drops
    assert durable(match) == before
  end

  test "hostile commands and revoked or nonroster sessions cannot change real snake state", %{
    conn: conn
  } do
    {match, [first, _], a} = start(conn)
    {:ok, initial} = GameRuntime.advance(match.id)

    for payload <- [
          nil,
          [],
          %{},
          attrs(0),
          attrs(1_000_001),
          attrs("1"),
          attrs(1, false, 4),
          attrs(1, false, "0"),
          Map.put(attrs(1), "score", 999),
          Map.put(attrs(1), "winner", first.user.id),
          Map.put(attrs(1), "boost", "true")
        ] do
      assert_reply Phoenix.ChannelTest.push(a, "input", payload), :error, %{
        reason: "invalid_input"
      }
    end

    assert_reply Phoenix.ChannelTest.push(a, "winner", %{"user_id" => first.user.id}), :error, %{
      reason: "invalid_input"
    }

    assert_reply Phoenix.ChannelTest.push(a, "snapshot", %{"score" => 999}), :error, %{
      reason: "invalid_input"
    }

    assert {:ok, ^initial} = GameRuntime.advance(match.id)
    outsider = %{user: user_fixture(), conn: nil}
    outsider = %{outsider | conn: log_in_user(conn, outsider.user)}
    assert {:error, %{reason: "unauthorized"}} = join(outsider, match.id)
    assert get(outsider.conn, "/partidas/#{match.id}") |> response(404)
    Process.unlink(a.channel_pid)
    monitor = Process.monitor(a.channel_pid)
    Accounts.delete_user_session_token(get_session(first.conn, :user_token))
    Phoenix.ChannelTest.push(a, "input", attrs(1))
    assert_receive {:DOWN, ^monitor, :process, _, :normal}, 1000
    assert :error = socket(first)
    assert {:ok, ^initial} = GameRuntime.advance(match.id)
  end

  test "ending while disconnected retains real result and terminal input closes once", %{
    conn: conn
  } do
    {match, [first, second], a} = start(conn, :configured)
    input(a, 1, false)
    advance(match, 50)
    close(a)
    {_, stale} = channel(second, match.id)
    Process.unlink(stale.channel_pid)
    stale_monitor = Process.monitor(stale.channel_pid)
    before = durable(match)
    advance(match, match.contract["duration_ms"])
    saved = Repo.get!(Rooms.Match, match.id)
    assert saved.status == "pending_settlement"
    stale_ref = Phoenix.ChannelTest.push(stale, "input", attrs(1))
    assert_push "state", %{"status" => "pending_settlement", "outcome" => terminal}, 1000
    assert terminal == saved.outcome
    assert_receive {:DOWN, ^stale_monitor, :process, _, :normal}, 1000
    refute_receive %Phoenix.Socket.Reply{ref: ^stale_ref, status: :ok}, 100
    assert {:error, :unauthorized} = GameRuntime.input(identity(first), match.id, attrs(2))
    assert Repo.get!(Rooms.Match, match.id).outcome == saved.outcome
    assert {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["gross_minor"] == 20_000
    assert settled.financial_receipt["fee_minor"] == 3000
    assert Enum.sum(Enum.map(settled.financial_receipt["players"], & &1["prize_minor"])) == 17_000
    assert elem(durable(match), 0) == elem(before, 0)

    for player <- [first, second] do
      {:ok, view, _} = live(player.conn, "/partidas/#{match.id}/resultado")
      assert has_element?(view, "#match-result[data-status=settled]")
      assert has_element?(view, "#match-prize")
    end

    send(GameRuntime.pid(match.id), :tick)

    assert {:ok, %{"status" => "settled", "outcome" => outcome}} =
             GameRuntime.view(identity(first), match.id)

    assert outcome == saved.outcome

    {:ok, %{"status" => "settled", "outcome" => ^outcome}, terminal_pid} =
      terminal_channel(first, match.id)

    terminal_monitor = Process.monitor(terminal_pid)
    assert_receive {:DOWN, ^terminal_monitor, :process, _, reason}, 1000
    assert reason in [:normal, :noproc]
  end

  defp start(conn, kind \\ :fixed) do
    {:ok, room} =
      if kind == :fixed,
        do: Rooms.open_snake_comeback_room(%{max_players: 2}),
        else: Rooms.open_game_room("snake-primitive")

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

    _views =
      for player <- players do
        {:ok, view, _} =
          live(
            Juegamuchachon.GameFixtures.connect_saved_snake(player.conn, room.id),
            "/salas/#{room.id}"
          )

        view
      end

    if kind == :configured,
      do:
        Enum.each(players, fn player ->
          assert {:ok, _} = GameFixtures.ready_saved_snake(player.conn, room.id)
        end)

    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    {_state, channel} = channel(hd(players), match.id)
    {match, players, channel}
  end

  defp socket(player),
    do:
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(player.conn, :user_token)}}
      )

  defp join(player, id) do
    {:ok, socket} = socket(player)
    subscribe_and_join(socket, GameChannel, "game:" <> id)
  end

  defp channel(player, id) do
    {:ok, %{"status" => "running"} = state, channel} = join(player, id)
    {state, channel}
  end

  defp terminal_channel(player, id) do
    {:ok, socket} = socket(player)
    supervisor = socket.private.phoenix_test_supervisor
    starter = fn _, _, spec -> Supervisor.start_child(supervisor, %{spec | id: make_ref()}) end

    message = %Phoenix.Socket.Message{
      event: "phx_join",
      payload: %{},
      topic: "game:" <> id,
      ref: System.unique_integer([:positive])
    }

    Phoenix.Channel.Server.join(socket, GameChannel, message, starter: starter)
  end

  defp identity(player) do
    {:ok, identity} = Juegamuchachon.Games.authenticate(get_session(player.conn, :user_token))
    identity
  end

  defp attrs(seq, boost \\ false, angle \\ 0.0),
    do: %{"seq" => seq, "angle" => angle, "boost" => boost}

  defp input(channel, seq, boost) do
    assert_reply Phoenix.ChannelTest.push(channel, "input", attrs(seq, boost)), :ok, %{
      "seq" => ^seq
    }
  end

  defp close(channel) do
    Process.unlink(channel.channel_pid)
    monitor = Process.monitor(channel.channel_pid)
    Phoenix.ChannelTest.close(channel)
    assert_receive {:DOWN, ^monitor, :process, _, _}, 1000
  end

  defp advance(match, ms) do
    GameFixtures.Clock.advance(ms)
    {:ok, state} = GameRuntime.advance(match.id)
    state
  end

  defp own(state, player), do: Enum.find(state["players"], &(&1["user_id"] == player.user.id))

  defp durable(match),
    do:
      {Repo.all(
         from(p in Rooms.Participation,
           where: p.room_id == ^match.room_id,
           order_by: p.user_id,
           select: {p.id, p.user_id, p.match_id, p.commit_operation_id, p.leave_operation_id}
         )
       ), Repo.get!(Rooms.Match, match.id).contract,
       Repo.aggregate(Juegamuchachon.Wallets.Operation, :count)}
end
