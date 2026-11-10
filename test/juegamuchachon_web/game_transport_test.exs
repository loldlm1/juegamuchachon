defmodule JuegamuchachonWeb.GameTransportTest do
  use JuegamuchachonWeb.ConnCase, async: false
  require Phoenix.ChannelTest
  require Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  alias Juegamuchachon.{Accounts, Rooms, Repo, Games, GameRuntime}
  alias JuegamuchachonWeb.GameSocket
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    Juegamuchachon.GameFixtures.runtime_setup()
    Juegamuchachon.GameFixtures.game_fixture()
  end

  test "a confirmed frozen-roster player receives the private browser game boundary", %{
    conn: conn,
    actors: [actor | _],
    match: match
  } do
    response = conn |> log_in_user(actor.user) |> get("/partidas/#{match.id}")
    body = html_response(response, 200)
    assert body =~ "Partida de ejemplo"
    assert body =~ "Duración: 10 segundos"
    assert body =~ "Cada paso suma un punto"
    assert body =~ "mayor puntuación"
    refute body =~ "90 segundos"
  end

  test "an older terms version keeps frozen-roster HTTP and channel access", %{
    conn: conn,
    actors: [actor | _],
    match: match
  } do
    user = Repo.update!(Ecto.Changeset.change(actor.user, terms_version: "2026-10-01"))

    assert conn |> log_in_user(user) |> get("/partidas/#{match.id}") |> html_response(200) =~
             "Partida"

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    assert {:ok, _, channel} =
             subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"}),
                 :ok,
                 %{"seq" => 1}

    assert Repo.get!(Accounts.User, user.id).terms_version == "2026-10-01"
  end

  test "public game and result labels expose usernames without private email fallbacks", %{
    conn: conn,
    actors: actors,
    match: match
  } do
    [actor | _] = actors
    response = conn |> log_in_user(actor.user) |> get("/partidas/#{match.id}")
    html = html_response(response, 200)

    for player <- actors do
      assert html =~ player.user.username
      refute html =~ player.user.email
    end

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    {:ok, snapshot, _channel} =
      subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    for player <- actors, do: refute(inspect(snapshot) =~ player.user.email)
    Juegamuchachon.GameFixtures.Clock.advance(10_000)
    {:ok, _} = GameRuntime.advance(match.id)

    {:ok, _view, result} =
      Phoenix.LiveViewTest.live(log_in_user(conn, actor.user), "/partidas/#{match.id}/resultado")

    for player <- actors do
      assert result =~ player.user.username
      refute result =~ player.user.email
    end

    other = List.last(actors).user
    Repo.update!(Ecto.Changeset.change(other, username: nil))

    {:ok, _view, legacy_result} =
      Phoenix.LiveViewTest.live(log_in_user(conn, actor.user), "/partidas/#{match.id}/resultado")

    assert legacy_result =~ "Jugador"
    refute legacy_result =~ other.email
    refute legacy_result =~ "Participante #{other.id}"
  end

  test "game socket authenticates the existing cookie session without retaining credentials", %{
    actors: [actor | _]
  } do
    assert {:ok, socket} =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => actor.token}}
             )

    assert Map.keys(socket.assigns) |> Enum.sort() == [:session_id, :user_id]
    assert socket.assigns == actor.identity
    refute inspect(socket) =~ inspect(actor.token)
  end

  test "anonymous, unconfirmed, forged and production sessions cannot open game sockets", %{
    actors: [actor | _]
  } do
    assert :error = Phoenix.ChannelTest.connect(GameSocket, %{}, connect_info: %{session: nil})

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => :crypto.strong_rand_bytes(32)}}
             )

    unconfirmed = unconfirmed_user_fixture()
    token = Accounts.generate_user_session_token(unconfirmed)

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => token}}
             )

    legacy = user_fixture() |> then(&Repo.update!(Ecto.Changeset.change(&1, username: nil)))
    legacy_token = Accounts.generate_user_session_token(legacy)

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => legacy_token}}
             )

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{"winner" => actor.user.id},
               connect_info: %{session: %{"user_token" => actor.token}}
             )

    Application.put_env(:juegamuchachon, :environment, :production)

    try do
      assert :error =
               Phoenix.ChannelTest.connect(GameSocket, %{},
                 connect_info: %{session: %{"user_token" => actor.token}}
               )
    after
      Application.put_env(:juegamuchachon, :environment, :test)
    end
  end

  test "channel accepts only the frozen roster and bounded server-sequenced input", %{
    actors: [actor | _],
    match: match
  } do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    assert {:ok, %{"status" => "running"}, channel} =
             subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"}),
                 :ok,
                 %{"seq" => 1}

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"}),
                 :error,
                 %{reason: "sequence"}

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{
                   "seq" => 2,
                   "action" => "right",
                   "winner" => actor.user.id
                 }),
                 :error,
                 %{reason: "invalid_input"}

    assert_reply Phoenix.ChannelTest.push(channel, "winner", %{"user_id" => actor.user.id}),
                 :error,
                 %{reason: "invalid_input"}

    assert_reply Phoenix.ChannelTest.push(channel, "snapshot", %{}), :ok, %{
      "sequences" => sequences
    }

    assert sequences[Integer.to_string(actor.user.id)] == 1

    assert {:error, %{reason: "unauthorized"}} =
             subscribe_and_join(
               socket,
               JuegamuchachonWeb.GameChannel,
               "game:" <> Ecto.UUID.generate()
             )
  end

  test "nonroster HTTP and websocket users cannot spectate or control another match", %{
    conn: conn,
    match: match
  } do
    outsider = user_fixture()
    assert conn |> log_in_user(outsider) |> get("/partidas/#{match.id}") |> response(404)
    token = Accounts.generate_user_session_token(outsider)

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => token}}
      )

    assert {:error, %{reason: "unauthorized"}} =
             subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)
  end

  test "revoked mailbox proof closes an already connected channel before accepting input",
       %{actors: [actor | _], match: match} do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    {:ok, _, channel} =
      subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    Process.unlink(channel.channel_pid)
    monitor = Process.monitor(channel.channel_pid)

    Repo.query!(
      "UPDATE users SET email_verified_at = NULL, email_verified_address = NULL, email_verification_source = NULL WHERE id = $1",
      [actor.user.id]
    )

    Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"})
    assert_receive {:DOWN, ^monitor, :process, _, _}

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => actor.token}}
             )

    refute Games.valid_session?(actor.user.id, actor.identity.session_id)
  end

  test "expired session is rejected on a fresh input and an authenticated reconnect reads durable result",
       %{actors: [actor | _], match: match} do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    {:ok, _, channel} =
      subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    Process.unlink(channel.channel_pid)
    monitor = Process.monitor(channel.channel_pid)
    Accounts.delete_user_session_token(actor.token)
    Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"})
    assert_receive {:DOWN, ^monitor, :process, _, _}

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => actor.token}}
             )

    Juegamuchachon.GameFixtures.Clock.advance(10_000)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
    token = Accounts.generate_user_session_token(actor.user)

    {:ok, new_socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => token}}
      )

    assert {:ok, %{"status" => "pending_settlement", "outcome" => outcome}, _} =
             terminal_join(new_socket, match.id)

    assert Repo.get!(Rooms.Match, match.id).outcome == outcome
  end

  test "game disconnect topics are irreversible session identifiers and auth paths broadcast them",
       %{conn: conn, actors: [actor | _]} do
    topic = Games.session_topic(actor.identity.session_id)
    refute topic == "game_sessions:#{actor.identity.session_id}"
    refute topic =~ Base.url_encode64(actor.token)
    JuegamuchachonWeb.Endpoint.subscribe(topic)

    conn =
      conn
      |> init_test_session(%{user_token: actor.token})
      |> JuegamuchachonWeb.UserAuth.log_out_user()

    assert redirected_to(conn) == "/"
    assert_receive %Phoenix.Socket.Broadcast{event: "disconnect"} = broadcast

    assert {:stop, {:shutdown, :disconnected}, :transport_state} =
             GameSocket.handle_info(broadcast, :transport_state)

    assert {:stop, {:shutdown, :restart}, :transport_state} =
             GameSocket.handle_info(:socket_drain, :transport_state)

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => actor.token}}
             )

    refute Games.valid_session?(actor.user.id, actor.identity.session_id)
  end

  test "the game origin policy permits only an exact local or configured origin" do
    port = JuegamuchachonWeb.Endpoint.config(:http)[:port]
    assert GameSocket.allowed_origin?(URI.parse("http://127.0.0.1:#{port}"))
    refute GameSocket.allowed_origin?(URI.parse("http://127.0.0.1:#{port + 1}"))
    refute GameSocket.allowed_origin?(URI.parse("https://attacker.example"))
    refute GameSocket.allowed_origin?(URI.parse("http://attacker@127.0.0.1:#{port}"))
  end

  test "session age expires on the server without requiring a ready or gameplay event", %{
    actors: [actor | _],
    match: match
  } do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    {:ok, _, channel} =
      subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    Process.unlink(channel.channel_pid)
    monitor = Process.monitor(channel.channel_pid)
    row = Repo.get!(Accounts.UserToken, actor.identity.session_id)

    Repo.update!(
      Ecto.Changeset.change(row,
        inserted_at: DateTime.add(Juegamuchachon.Clock.utc_now(), -14, :day)
      )
    )

    assert_receive {:DOWN, ^monitor, :process, _, :normal}, 2000
    assert {:error, :unauthorized} = Games.authorize(actor.identity, match.id)

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => actor.token}}
             )
  end

  test "admins have no production fixture bypass", %{
    conn: conn,
    actors: [actor | _],
    match: match
  } do
    admin = Repo.update!(Ecto.Changeset.change(actor.user, role: :admin))
    conn = log_in_user(conn, admin)
    Application.put_env(:juegamuchachon, :environment, :production)

    try do
      assert conn |> get("/partidas/#{match.id}") |> response(404)
      assert {:error, :unauthorized} = Games.authorize(actor.identity, match.id)
    after
      Application.put_env(:juegamuchachon, :environment, :test)
    end
  end

  test "rotated account sessions broadcast the hashed game disconnect topic", %{
    actors: [actor | _]
  } do
    row = Repo.get!(Accounts.UserToken, actor.identity.session_id)
    JuegamuchachonWeb.Endpoint.subscribe(Games.session_topic(row.id))
    Accounts.delete_user_session_token(actor.token)
    JuegamuchachonWeb.UserAuth.disconnect_sessions([row])
    assert_receive %Phoenix.Socket.Broadcast{event: "disconnect"}
  end

  test "terminal delivery and terminal reconnect release their owned channel resources", %{
    actors: [actor | _],
    match: match
  } do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    {:ok, _, channel} =
      subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    Process.unlink(channel.channel_pid)
    monitor = Process.monitor(channel.channel_pid)
    Juegamuchachon.GameFixtures.Clock.advance(10_000)
    send(GameRuntime.pid(match.id), :tick)
    assert_push "state", %{"status" => "pending_settlement"}
    assert_receive {:DOWN, ^monitor, :process, _, :normal}, 1000

    {:ok, %{"status" => "pending_settlement"}, reconnected} = terminal_join(socket, match.id)
    monitor = Process.monitor(reconnected)
    assert_receive {:DOWN, ^monitor, :process, _, reason}, 1000
    assert reason in [:normal, :noproc]
  end

  defp terminal_join(socket, id) do
    # ChannelTest.join inspects the socket with an extra RPC after the join.
    # An intentionally terminal channel may already be closed by that point.
    # Observe the actual Phoenix server join reply and process directly.
    supervisor = socket.private.phoenix_test_supervisor
    starter = fn _, _, spec -> Supervisor.start_child(supervisor, %{spec | id: make_ref()}) end

    message = %Phoenix.Socket.Message{
      event: "phx_join",
      payload: %{},
      topic: "game:" <> id,
      ref: System.unique_integer([:positive])
    }

    Phoenix.Channel.Server.join(socket, JuegamuchachonWeb.GameChannel, message, starter: starter)
  end
end
