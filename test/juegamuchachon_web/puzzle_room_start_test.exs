defmodule JuegamuchachonWeb.PuzzleRoomStartTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures

  alias Juegamuchachon.{
    Accounts,
    Admin,
    BolasFixtures,
    Games,
    RebuluFixtures,
    Repo,
    Rooms,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{GameSettings, Match, Participation, Room}

  setup %{game_key: key} do
    fixture = if key == "rebulu", do: RebuluFixtures, else: BolasFixtures
    fixture.setup()
    %{clock: if(key == "rebulu", do: RebuluFixtures.Clock, else: BolasFixtures.Clock)}
  end

  for key <- ["rebulu", "que-bolas"] do
    for capacity <- 2..5 do
      @tag game_key: key
      test "#{key}: a full configured #{capacity}-seat unready room waits until sixty seconds", %{
        conn: conn,
        clock: clock
      } do
        room = configured_room(conn, unquote(key), unquote(capacity))
        actors = for _ <- 1..unquote(capacity), do: actor()
        connections = Enum.map(actors, &join_and_connect(&1, room))
        assert_waiting(room, actors)
        deadline = Repo.get!(Room, room.id).countdown_deadline

        assert DateTime.diff(deadline, clock.utc_now()) == 60
        advance_connected(clock, connections, 59)
        assert {:ok, %{status: "waiting"}} = Rooms.tick(room.id)
        assert Repo.get!(Room, room.id).countdown_deadline == deadline
        assert_waiting(room, actors)

        clock.advance(1000)
        assert {:ok, %{status: "running", started_at: ^deadline}} = Rooms.tick(room.id)
        assert_started(room, actors)
        assert {:ok, _} = Rooms.disconnect(elem(hd(connections), 1))
        assert_started(room, actors)
      end

      @tag game_key: key
      test "#{key}: every retained participant Listo starts a configured #{capacity}-seat room immediately",
           %{conn: conn, clock: clock} do
        room = configured_room(conn, unquote(key), unquote(capacity))
        actors = for _ <- 1..unquote(capacity), do: actor()
        connections = Enum.map(actors, &join_and_connect(&1, room))
        assert_waiting(room, actors)

        for {a, id} <- Enum.drop(connections, -1) do
          assert {:ok, _} = Rooms.ready(a.token, id, %{"ready" => "true"})
          assert_waiting(room, actors)
        end

        {last, id} = List.last(connections)
        assert {:ok, _} = Rooms.ready(last.token, id, %{"ready" => "true"})
        assert Repo.get!(Room, room.id).started_at == clock.utc_now()
        assert_started(room, actors)
      end
    end

    @tag game_key: key
    test "#{key}: six connected unready participants start immediately", %{
      conn: conn,
      clock: clock
    } do
      room = configured_room(conn, unquote(key), 6)
      actors = for _ <- 1..6, do: actor()
      for a <- Enum.take(actors, 5), do: join_and_connect(a, room)
      assert_waiting(room, Enum.take(actors, 5))
      join_and_connect(List.last(actors), room)
      assert Repo.get!(Room, room.id).started_at == clock.utc_now()
      assert_started(room, actors)
    end

    @tag game_key: key
    test "#{key}: deadline commits only live participants and releases a still-valid unconnected hold",
         %{conn: conn, clock: clock} do
      room = configured_room(conn, unquote(key), 5)
      [a, b, stale, pending] = for _ <- 1..4, do: actor()
      connections = for actor <- [a, b], do: join_and_connect(actor, room)
      join_and_connect(stale, room)
      deadline = Repo.get!(Room, room.id).countdown_deadline
      advance_connected(clock, connections, 59)
      assert {:ok, %{participation: hold}} = join(pending, room)
      assert DateTime.compare(hold.connect_by, deadline) == :gt
      assert_waiting(room, [a, b, pending])
      assert wallet(stale).reserved_minor == 0

      clock.advance(1000)
      assert {:ok, %{status: "running", started_at: ^deadline}} = Rooms.tick(room.id)
      assert_started(room, [a, b])

      for actor <- [stale, pending] do
        assert %{available_minor: 100_000, reserved_minor: 0, incoming_capacity_minor: 0} =
                 wallet(actor)

        assert Repo.get_by!(Participation, room_id: room.id, user_id: actor.user.id).status ==
                 "left"

        assert Repo.aggregate(
                 from(o in Wallets.Operation,
                   where: o.user_id == ^actor.user.id and o.kind == "room_commit"
                 ),
                 :count
               ) == 0
      end
    end
  end

  defp configured_room(conn, key, capacity) do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)

    attrs =
      GameSettings.get(key)
      |> Admin.RoomSettings.values()
      |> Map.take(Admin.RoomSettings.fields())
      |> Map.put("max_players", Integer.to_string(capacity))

    assert {:ok, %{max_players: ^capacity}} = Admin.RoomSettings.update(owner.session, attrs, key)
    assert {:ok, %{max_players: ^capacity} = room} = Rooms.open_game_room(key)
    room
  end

  defp actor do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"operation_id" => Ecto.UUID.generate(), "amount" => "1000"})

    %{user: user, scope: scope, token: Accounts.generate_user_session_token(user)}
  end

  defp join(actor, room),
    do:
      Rooms.join(actor.scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

  defp join_and_connect(actor, room) do
    assert {:ok, _} = join(actor, room)
    assert {:ok, %{connection: connection}} = Rooms.connect(actor.token, room.id)
    {actor, connection.id}
  end

  defp advance_connected(clock, connections, seconds) do
    steps = List.duplicate(10, div(seconds, 10)) ++ [rem(seconds, 10)]

    for step <- steps, step > 0 do
      clock.advance(step * 1000)
      for {a, id} <- connections, do: assert({:ok, _} = Rooms.heartbeat(a.token, id))
    end
  end

  defp wallet(actor), do: Repo.get!(Wallets.Wallet, actor.user.id)

  defp assert_waiting(room, actors) do
    assert Repo.get!(Room, room.id).status == "waiting"
    refute Repo.get_by(Match, room_id: room.id)

    assert Repo.aggregate(from(o in Wallets.Operation, where: o.kind == "room_commit"), :count) ==
             0

    for a <- actors do
      assert wallet(a).reserved_minor == room.entry_minor
    end
  end

  defp assert_started(room, actors) do
    assert {:ok, %{status: "running"}} = Rooms.tick(room.id)
    assert Repo.aggregate(from(m in Match, where: m.room_id == ^room.id), :count) == 1
    match = Repo.get_by!(Match, room_id: room.id)
    assert Games.roster(match.id) == Enum.sort(Enum.map(actors, & &1.user.id))
    assert match.contract["max_players"] == room.max_players
    assert match.contract["entry_minor"] == room.entry_minor
    assert match.contract["fee_basis_points"] == room.fee_basis_points

    for a <- actors do
      assert wallet(a).available_minor == 100_000 - room.entry_minor
      assert wallet(a).reserved_minor == 0

      assert Repo.aggregate(
               from(o in Wallets.Operation,
                 where: o.user_id == ^a.user.id and o.kind == "room_commit"
               ),
               :count
             ) == 1
    end
  end
end
