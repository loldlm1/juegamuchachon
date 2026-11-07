defmodule Juegamuchachon.Benchmarks.AuthorizationReadWorkTest do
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

  setup %{conn: conn} do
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

    {:ok, room} = Rooms.open_game_room("snake-primitive")

    players =
      for _ <- 1..2 do
        user = user_fixture()
        conn = log_in_user(conn, user)

        post(conn, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert post(conn, "/salas/#{room.id}/entrar", %{
                 "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
               })
               |> redirected_to() == "/salas/#{room.id}"

        %{user: user, conn: conn}
      end

    for player <- players, do: assert({:ok, _, _} = live(player.conn, "/salas/#{room.id}"))
    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    [first | _] = players

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    assert match.contract["game_release"] == "0.5.0"
    %{match: match, first: first, channel: channel, players: players}
  end

  test "an authenticated current saved match delivers through one fresh coherent authorization read",
       context do
    %{match: match, first: first, channel: channel} = context
    {:ok, identity} = Games.authenticate(get_session(first.conn, :user_token))
    assert {:ok, %{"status" => "running"} = state} = GameRuntime.view(identity, match.id)
    owner = self()
    channel_pid = channel.channel_pid
    handler = {__MODULE__, make_ref()}

    :ok =
      :telemetry.attach(
        handler,
        [:juegamuchachon, :repo, :query],
        fn _, _, _, _ ->
          if self() == channel_pid, do: send(owner, :authorization_read_query)
        end,
        nil
      )

    on_exit(fn -> :telemetry.detach(handler) end)
    send(channel_pid, {:game_state, state, System.monotonic_time()})
    assert_push "state", ^state
    :sys.get_state(channel_pid)
    assert queries(0) == 1
  end

  test "the coherent read remains fresh and binds the exact session owner, roster and verified public identity",
       context do
    %{match: match, first: first, players: [_, second]} = context
    {:ok, identity} = Games.authenticate(get_session(first.conn, :user_token))
    {:ok, other_identity} = Games.authenticate(get_session(second.conn, :user_token))
    assert {:ok, ^match} = Games.authorize(identity, match.id)

    assert {:error, :unauthorized} =
             Games.authorize(%{identity | session_id: other_identity.session_id}, match.id)

    stranger = user_fixture()
    stranger_conn = log_in_user(context.conn, stranger)
    {:ok, stranger_identity} = Games.authenticate(get_session(stranger_conn, :user_token))
    assert {:error, :unauthorized} = Games.authorize(stranger_identity, match.id)
    assert {:error, :unauthorized} = Games.authorize(identity, Ecto.UUID.generate())
    assert {:error, :unauthorized} = Games.authorize(identity, "invalid")

    Repo.update!(Ecto.Changeset.change(first.user, username: nil))
    assert {:error, :unauthorized} = Games.authorize(identity, match.id)

    first.user.id
    |> then(&Repo.get!(Juegamuchachon.Accounts.User, &1))
    |> Ecto.Changeset.change(username: first.user.username)
    |> Repo.update!()

    assert {:ok, ^match} = Games.authorize(identity, match.id)

    Repo.update!(
      Ecto.Changeset.change(first.user,
        email_verified_at: nil,
        email_verified_address: nil,
        email_verification_source: nil
      )
    )

    assert {:error, :unauthorized} = Games.authorize(identity, match.id)
  end

  defp queries(count) do
    receive do
      :authorization_read_query -> queries(count + 1)
    after
      0 -> count
    end
  end
end
