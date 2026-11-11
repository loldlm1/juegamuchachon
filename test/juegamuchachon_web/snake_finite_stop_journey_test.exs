defmodule JuegamuchachonWeb.SnakeFiniteStopJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Games, Repo, Rooms}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius),
      do: %{
        seed: {59, 59, 59},
        food: [{-145.5, 0.0}] ++ for(i <- 1..39, do: {i * 2.0 - 40, -300.0})
      }
  end

  setup %{conn: conn} = context do
    keys = [:snake_preview_enabled, :snake_initializer]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    Application.put_env(:juegamuchachon, :snake_initializer, Layout)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      for {key, value} <- old do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
        settings |> Ecto.Changeset.change(max_players: 2) |> Repo.update()
      end)

    {:ok, room} =
      if context[:legacy_profile] do
        {:ok, quote} =
          Juegamuchachon.Games.SnakeSteeringProfile.quote(%{
            max_players: 2,
            duration_seconds: 300
          })

        {:ok, Repo.insert!(struct(Rooms.Room, quote))}
      else
        Rooms.open_game_room("snake-primitive")
      end

    players =
      for _ <- 1..2 do
        user = user_fixture()
        conn = log_in_user(conn, user)

        post(conn, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert {:ok, _} =
                 Juegamuchachon.GameFixtures.reserve_saved_snake(conn, room.id, %{
                   "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
                 })

        %{user: user, conn: conn}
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
    [first | _] = players

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    assert match.contract["game_release"] ==
             if(context[:legacy_profile], do: "0.2.0", else: "0.5.2")

    %{match: match, first: first, channel: channel, players: players}
  end

  for {name, legacy} <- [{"selected", false}, {"saved_original", true}] do
    @tag legacy_profile: legacy, finite_stop: true
    test "#{name} input queued behind a normal finite tick receives the freshly authorized saved ending",
         context do
      %{match: match, channel: channel} = context
      session = GameRuntime.pid(match.id)
      channel_pid = channel.channel_pid
      Process.unlink(channel_pid)
      session_monitor = Process.monitor(session)
      channel_monitor = Process.monitor(channel_pid)
      :ok = :sys.suspend(session)

      try do
        GameFixtures.Clock.advance(match.contract["duration_ms"])
        send(session, :tick)

        reference =
          Phoenix.ChannelTest.push(channel, "input", %{
            "seq" => 1,
            "angle" => 0.0,
            "boost" => false
          })

        assert queued_tick_before_input?(session, channel_pid),
               "actual Channel input must be queued after the finite tick"

        :ok = :sys.resume(session)
        assert_receive {:DOWN, ^session_monitor, :process, ^session, :normal}, 2000
        saved = Repo.get!(Rooms.Match, match.id)
        assert saved.status == "pending_settlement"
        outcome = saved.outcome
        assert is_map(outcome) and outcome["elapsed_ms"] == match.contract["duration_ms"]
        assert_push "state", %{"status" => "pending_settlement", "outcome" => ^outcome}, 2000
        assert_receive {:DOWN, ^channel_monitor, :process, ^channel_pid, :normal}, 2000
        assert_reply reference, :error, %{reason: "finished"}
      after
        if Process.alive?(session), do: :sys.resume(session)
      end
    end
  end

  @tag finite_stop: true
  test "a lost runtime with persisted running status keeps unavailable instead of inventing a terminal decision",
       context do
    %{match: match, first: first, channel: channel} = context
    session = GameRuntime.pid(match.id)
    manager = Process.whereis(GameRuntime.Manager)
    channel_pid = channel.channel_pid
    Process.unlink(channel_pid)
    :ok = :sys.suspend(manager)
    :ok = :sys.suspend(session)

    try do
      reference =
        Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "angle" => 0.0, "boost" => false})

      assert queued_input?(session, channel_pid)
      :ok = :sys.terminate(session, :normal)
      assert_reply reference, :error, %{reason: "unavailable"}
      :sys.get_state(channel_pid)
      assert Process.alive?(channel_pid)
      assert Repo.get!(Rooms.Match, match.id).status == "running"

      assert Enum.reduce_while(1..100, false, fn _, _ ->
               if is_nil(GameRuntime.pid(match.id)),
                 do: {:halt, true},
                 else:
                   (
                     Process.sleep(1)
                     {:cont, false}
                   )
             end)

      {:ok, identity} = Games.authenticate(get_session(first.conn, :user_token))
      assert {:ok, %{"status" => "interrupted"}} = GameRuntime.view(identity, match.id)
      assert Repo.get!(Rooms.Match, match.id).status == "running"
      refute_push "state", %{"status" => _}
    after
      if Process.alive?(session), do: :sys.resume(session)
      :sys.resume(manager)
      :sys.get_state(manager)
    end
  end

  @tag finite_stop: true
  test "revoked identity receives no saved private terminal state after the same queued normal stop",
       context do
    %{match: match, first: first, channel: channel} = context
    session = GameRuntime.pid(match.id)
    channel_pid = channel.channel_pid
    Process.unlink(channel_pid)
    session_monitor = Process.monitor(session)
    channel_monitor = Process.monitor(channel_pid)
    :ok = :sys.suspend(session)

    try do
      GameFixtures.Clock.advance(match.contract["duration_ms"])
      send(session, :tick)

      reference =
        Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "angle" => 0.0, "boost" => false})

      assert queued_tick_before_input?(session, channel_pid)

      Repo.update!(
        Ecto.Changeset.change(first.user,
          email_verified_at: nil,
          email_verified_address: nil,
          email_verification_source: nil
        )
      )

      :ok = :sys.resume(session)
      assert_receive {:DOWN, ^session_monitor, :process, ^session, :normal}, 2000
      assert Repo.get!(Rooms.Match, match.id).status == "pending_settlement"
      assert_reply reference, :error, %{reason: "unavailable"}
      assert_receive {:DOWN, ^channel_monitor, :process, ^channel_pid, :normal}, 2000
      refute_push "state", %{"status" => _}
    after
      if Process.alive?(session), do: :sys.resume(session)
    end
  end

  defp queued_tick_before_input?(session, channel) do
    queued_input?(session, channel, true)
  end

  defp queued_input?(session, channel, require_tick \\ false) do
    Enum.reduce_while(1..200, false, fn _, _ ->
      {:messages, messages} = Process.info(session, :messages)
      tick = Enum.find_index(messages, &(&1 == :tick))

      input =
        Enum.find_index(messages, fn
          {:"$gen_call", {^channel, _}, {:input, _, %{"seq" => 1}}} -> true
          _ -> false
        end)

      if is_integer(input) and (not require_tick or (is_integer(tick) and tick < input)),
        do: {:halt, true},
        else:
          (
            Process.sleep(1)
            {:cont, false}
          )
    end)
  end
end
