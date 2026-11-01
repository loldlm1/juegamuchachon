defmodule JuegamuchachonWeb.GameTransportTest do
  use JuegamuchachonWeb.ConnCase, async: false
  require Phoenix.ChannelTest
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
    assert html_response(response, 200) =~ "Partida de integración"
  end

  test "game socket authenticates the existing cookie session without retaining credentials", %{
    actors: [actor | _]
  } do
    assert {:ok, socket} =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => actor.token}}
             )

    assert Map.keys(socket.assigns) |> Enum.sort() == [:session_id, :user_id]
    refute inspect(socket) =~ Base.encode64(actor.token)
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
             subscribe_and_join(new_socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    assert Repo.get!(Rooms.Match, match.id).outcome == outcome
  end

  test "game disconnect topics are irreversible session identifiers and auth paths broadcast them",
       %{conn: conn, actors: [actor | _]} do
    topic = Games.session_topic(actor.identity.session_id)
    refute topic =~ Integer.to_string(actor.identity.session_id)
    refute topic =~ Base.url_encode64(actor.token)
    JuegamuchachonWeb.Endpoint.subscribe(topic)

    conn =
      conn
      |> init_test_session(%{user_token: actor.token})
      |> JuegamuchachonWeb.UserAuth.log_out_user()

    assert redirected_to(conn) == "/"
    assert_receive %Phoenix.Socket.Broadcast{event: "disconnect"}
    refute Games.valid_session?(actor.user.id, actor.identity.session_id)
  end

  test "the game origin policy permits only an exact local or configured origin" do
    port = JuegamuchachonWeb.Endpoint.config(:http)[:port]
    assert GameSocket.allowed_origin?(URI.parse("http://127.0.0.1:#{port}"))
    refute GameSocket.allowed_origin?(URI.parse("http://127.0.0.1:#{port + 1}"))
    refute GameSocket.allowed_origin?(URI.parse("https://attacker.example"))
    refute GameSocket.allowed_origin?(URI.parse("http://attacker@127.0.0.1:#{port}"))
  end
end
