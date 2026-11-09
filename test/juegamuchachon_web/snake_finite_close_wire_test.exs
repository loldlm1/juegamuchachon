defmodule JuegamuchachonWeb.SnakeFiniteCloseWireTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements, Wallets}
  alias JuegamuchachonWeb.GameSocket
  @serializer Phoenix.Socket.V2.JSONSerializer

  setup do
    old = Application.fetch_env(:juegamuchachon, :snake_preview_enabled)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :snake_preview_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :snake_preview_enabled)
      end
    end)

    :ok
  end

  test "ordinary finite closure removes its topic while a live socket encodes a bounded late input rejection",
       %{conn: conn} do
    {match, [first, second]} = admitted_match(conn)
    topic = "game:" <> match.id

    assert {:ok, connected} =
             GameSocket.connect(%{
               endpoint: @endpoint,
               transport: :websocket,
               options: [serializer: [{@serializer, "~> 2.0.0"}]],
               params: %{"vsn" => "2.0.0"},
               connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
             })

    assert {:ok, socket} = GameSocket.init(connected)

    assert {:reply, :ok, joined, socket} =
             send_frame(socket, ["1", "1", topic, "phx_join", %{}])

    assert ["1", "1", ^topic, "phx_reply", %{"status" => "ok", "response" => running}] =
             decode(joined)

    assert running["status"] == "running"
    assert running["sequences"][to_string(first.user.id)] == 0

    input = %{"seq" => 1, "angle" => 0.5, "boost" => false}
    assert {:ok, socket} = send_frame(socket, ["1", "2", topic, "input", input])

    {socket, _} =
      await_frame(socket, fn frame ->
        frame == ["1", "2", topic, "phx_reply", %{"status" => "ok", "response" => %{"seq" => 1}}]
      end)

    GameFixtures.Clock.advance(50)
    assert {:ok, advanced} = GameRuntime.advance(match.id)
    assert advanced["status"] == "running"
    assert advanced["sequences"][to_string(first.user.id)] == 1

    assert {:ok, socket} = send_frame(socket, ["1", "3", topic, "input", input])

    {socket, _} =
      await_frame(socket, fn frame ->
        frame == [
          "1",
          "3",
          topic,
          "phx_reply",
          %{"status" => "error", "response" => %{"reason" => "sequence"}}
        ]
      end)

    GameFixtures.Clock.advance(300_000)

    assert {:ok, %{"status" => "pending_settlement", "outcome" => outcome}} =
             GameRuntime.advance(match.id)

    saved = Repo.get!(Rooms.Match, match.id)
    assert saved.status == "pending_settlement"
    assert saved.outcome == outcome
    assert saved.outcome_saved_at
    assert outcome["elapsed_ms"] == 300_000

    assert Enum.sort(Enum.map(outcome["players"], & &1["user_id"])) ==
             Enum.sort([first.user.id, second.user.id])

    {socket, _} =
      await_frame(socket, fn
        ["1", nil, ^topic, "state", %{"status" => "pending_settlement", "outcome" => ^outcome}] ->
          true

        _ ->
          false
      end)

    {socket, _} = await_frame(socket, &(&1 == ["1", "1", topic, "phx_close", %{}]))
    debug_ref = make_ref()
    assert {:ok, socket} = GameSocket.handle_info({:debug_channels, debug_ref, self()}, socket)
    assert_receive {:debug_channels, ^debug_ref, []}

    # Exercise a still-live transport callback after the ordinary channel stop.
    assert {:reply, :ok, heartbeat, socket} =
             send_frame(socket, [nil, "4", "phoenix", "heartbeat", %{}])

    assert [nil, "4", "phoenix", "phx_reply", %{"status" => "ok", "response" => %{}}] =
             decode(heartbeat)

    before = finances([first, second])

    assert {:reply, :error, late, socket} =
             send_frame(socket, ["1", "5", topic, "input", %{input | "seq" => 2}])

    assert [
             nil,
             "5",
             ^topic,
             "phx_reply",
             %{"status" => "error", "response" => %{"reason" => "unmatched topic"}}
           ] =
             decode(late)

    assert finances([first, second]) == before
    assert Repo.get!(Rooms.Match, match.id).outcome == outcome
    assert :ok = GameSocket.terminate(:normal, socket)
    assert {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["gross_minor"] == 20_000
    assert settled.financial_receipt["fee_minor"] == 3000
    assert settled.financial_receipt["pool_minor"] == 17_000
  end

  defp admitted_match(conn) do
    assert {:ok, _} =
             Repo.transact(fn ->
               settings = Rooms.GameSettings.ensure!("snake-primitive", Rooms.lock_gate!())
               settings |> Ecto.Changeset.change(max_players: 2) |> Repo.update()
             end)

    assert {:ok, room} = Rooms.open_game_room("snake-primitive")

    players =
      for _ <- 1..2 do
        user = user_fixture()
        player = log_in_user(conn, user)

        assert post(player, "/saldo/recargas", %{
                 "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
               })
               |> redirected_to() == "/saldo"

        assert {:ok, _} =
                 Juegamuchachon.GameFixtures.reserve_saved_snake(player, room.id, %{
                   "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
                 })

        %{user: user, conn: player}
      end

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
    assert match.contract["game_release"] == "0.5.2"
    assert get(hd(players).conn, "/partidas/#{match.id}").status == 410
    {match, players}
  end

  defp send_frame(socket, frame),
    do: GameSocket.handle_in({Jason.encode!(frame), [opcode: :text]}, socket)

  defp decode({:text, payload}), do: payload |> IO.iodata_to_binary() |> Jason.decode!()

  # Consume only actual transport messages, using the production callbacks and
  # serializer. No injected channel stop, fabricated reply or transport state.
  defp await_frame(socket, predicate),
    do: await_frame(socket, predicate, System.monotonic_time(:millisecond) + 1000, 64)

  defp await_frame(socket, predicate, deadline, remaining) when remaining > 0 do
    timeout = max(deadline - System.monotonic_time(:millisecond), 0)

    receive do
      message when elem(message, 0) in [:socket_push, :socket_close, :DOWN] ->
        case GameSocket.handle_info(message, socket) do
          {:push, encoded, socket} ->
            frame = decode(encoded)

            if predicate.(frame),
              do: {socket, frame},
              else: await_frame(socket, predicate, deadline, remaining - 1)

          {:ok, socket} ->
            await_frame(socket, predicate, deadline, remaining - 1)
        end
    after
      timeout -> flunk("Expected socket frame was not emitted within one second")
    end
  end

  defp await_frame(_, _, _, 0),
    do: flunk("Socket frame fixture exceeded its bounded message budget")

  defp finances(players) do
    ids = Enum.map(players, & &1.user.id)

    {Repo.all(from w in Wallets.Wallet, where: w.user_id in ^ids, order_by: w.user_id),
     Repo.all(from o in Wallets.Operation, where: o.user_id in ^ids, order_by: o.id),
     Repo.all(from e in Wallets.Entry, order_by: e.id)}
  end
end
