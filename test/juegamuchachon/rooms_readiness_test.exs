defmodule Juegamuchachon.RoomsReadinessTest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Rooms, Wallets, Clock}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Room, Participation, Match}
  alias Juegamuchachon.Wallets.{Wallet, Operation}

  defmodule ControlledClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def advance(seconds), do: Agent.update(__MODULE__, &DateTime.add(&1, seconds, :second))
  end

  setup do
    start_supervised!(%{
      id: ControlledClock,
      start: {Agent, :start_link, [fn -> DateTime.utc_now(:second) end, [name: ControlledClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, ControlledClock)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :clock)
      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      Application.delete_env(:juegamuchachon, :rooms_runtime_enabled)
    end)

    actors =
      for _ <- 1..4 do
        user = user_fixture()
        scope = Scope.for_user(user)

        {:ok, _} =
          Wallets.recharge(scope, %{"operation_id" => Ecto.UUID.generate(), "amount" => "100,00"})

        %{user: user, scope: scope, token: Accounts.generate_user_session_token(user)}
      end

    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 3, "entry_minor" => 1000})
    {:ok, room} = Rooms.open_fixture_room()
    %{actors: actors, room: room}
  end

  test "one ready player cannot start; two connected all-ready commit one frozen match", %{
    actors: [a, b | _],
    room: room
  } do
    {:ok, _} = admit(a, room)
    assert {:ok, %{connection: first}} = Rooms.connect(a.token, room.id)
    assert {:ok, _} = Rooms.ready(a.token, first.id, %{"ready" => "true"})
    assert %{status: "waiting", countdown_deadline: nil} = Repo.get!(Room, room.id)
    {:ok, _} = admit(b, room)
    {:ok, %{connection: second}} = Rooms.connect(b.token, room.id)
    assert DateTime.diff(Repo.get!(Room, room.id).countdown_deadline, Clock.utc_now()) == 180
    assert {:ok, _} = Rooms.ready(b.token, second.id, %{"ready" => "true"})
    assert Repo.get!(Room, room.id).status == "running"
    assert Repo.aggregate(from(m in Match, where: m.room_id == ^room.id), :count) == 1

    for actor <- [a, b] do
      assert %{available_minor: 9000, reserved_minor: 0, incoming_capacity_minor: 3000} =
               Repo.get!(Wallet, actor.user.id)

      assert Repo.aggregate(
               from(o in Operation,
                 where: o.user_id == ^actor.user.id and o.kind == "room_commit"
               ),
               :count
             ) == 1
    end

    assert {:ok, _} = Rooms.tick(room.id)

    assert Repo.aggregate(
             from(p in Participation, where: p.room_id == ^room.id and p.status == "running"),
             :count
           ) == 2
  end

  test "joins do not extend the deadline and falling below two resets; re-admission is unready",
       %{actors: [a, b, c | _]} do
    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 4})
    {:ok, room} = Rooms.open_fixture_room()

    [first, second] =
      for actor <- [a, b] do
        {:ok, _} = admit(actor, room)
        {:ok, %{connection: conn}} = Rooms.connect(actor.token, room.id)
        conn
      end

    deadline = Repo.get!(Room, room.id).countdown_deadline
    ControlledClock.advance(5)
    {:ok, _} = admit(c, room)
    {:ok, %{connection: third}} = Rooms.connect(c.token, room.id)
    assert Repo.get!(Room, room.id).countdown_deadline == deadline
    {:ok, _} = Rooms.disconnect(third.id)
    assert Repo.get!(Room, room.id).countdown_deadline == deadline
    {:ok, _} = Rooms.ready(b.token, second.id, %{"ready" => "true"})
    {:ok, _} = Rooms.disconnect(second.id)
    assert Repo.get!(Room, room.id).countdown_deadline == nil
    {:ok, %{participation: rejoined}} = admit(b, room)
    assert rejoined.ready == false
    {:ok, _} = Rooms.connect(b.token, room.id)
    assert DateTime.diff(Repo.get!(Room, room.id).countdown_deadline, Clock.utc_now()) == 180
    assert first.id != second.id
  end

  test "expiry includes unready participants without any client-supplied time", %{
    actors: [a, b | _],
    room: room
  } do
    conns =
      for actor <- [a, b] do
        {:ok, _} = admit(actor, room)
        {:ok, %{connection: conn}} = Rooms.connect(actor.token, room.id)
        {actor, conn}
      end

    for _ <- 1..17 do
      ControlledClock.advance(10)
      for {actor, conn} <- conns, do: Rooms.heartbeat(actor.token, conn.id)
    end

    ControlledClock.advance(9)
    for {actor, conn} <- conns, do: Rooms.heartbeat(actor.token, conn.id)
    assert Repo.get!(Room, room.id).status == "waiting"
    ControlledClock.advance(1)
    assert {:ok, %{status: "running"}} = Rooms.tick(room.id)

    assert Repo.all(from(p in Participation, where: p.room_id == ^room.id, select: p.ready)) == [
             false,
             false
           ]
  end

  test "full starts with two connected even if nobody is ready and running disconnect never releases",
       %{actors: [a, b, c | _]} do
    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 2})
    {:ok, room} = Rooms.open_fixture_room()

    conns =
      for actor <- [a, b] do
        {:ok, _} = admit(actor, room)
        {:ok, %{connection: conn}} = Rooms.connect(actor.token, room.id)
        conn
      end

    assert Repo.get!(Room, room.id).status == "running"
    assert {:error, :room_unavailable} = admit(c, room)
    {:ok, _} = Rooms.disconnect(hd(conns).id)
    assert Repo.get!(Wallet, a.user.id).reserved_minor == 0
    assert Repo.get!(Wallet, a.user.id).available_minor == 9000
    assert {:ok, _} = Rooms.connect(a.token, room.id)
    assert Repo.aggregate(from(p in Participation, where: p.room_id == ^room.id), :count) == 2
  end

  test "multiple tabs count one connected participant and only the last disconnect releases", %{
    actors: [a | _],
    room: room
  } do
    {:ok, _} = admit(a, room)
    {:ok, %{connection: first}} = Rooms.connect(a.token, room.id)
    {:ok, %{connection: second}} = Rooms.connect(a.token, room.id)
    {:ok, _} = Rooms.ready(a.token, first.id, %{"ready" => "true"})
    assert Repo.get!(Room, room.id).countdown_deadline == nil
    {:ok, _} = Rooms.disconnect(first.id)
    assert Repo.get!(Wallet, a.user.id).reserved_minor == 1000
    {:ok, _} = Rooms.disconnect(second.id)

    assert %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, a.user.id)

    {:ok, %{participation: p}} = admit(a, room)
    assert p.ready == false
  end

  test "an abandoned HTTP reservation expires its initial socket lease and releases once", %{
    actors: [a | _],
    room: room
  } do
    {:ok, _} = admit(a, room)
    ControlledClock.advance(31)
    assert {:ok, _} = Rooms.tick(room.id)
    assert {:ok, _} = Rooms.tick(room.id)

    assert %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, a.user.id)

    assert {:error, :not_participant} = Rooms.connect(a.token, room.id)

    assert Repo.aggregate(
             from(o in Operation, where: o.user_id == ^a.user.id and o.kind == "room_release"),
             :count
           ) == 1
  end

  test "ready requires a fresh owned session and bounded parameters", %{
    actors: [a, b | _],
    room: room
  } do
    {:ok, _} = admit(a, room)
    {:ok, %{connection: conn}} = Rooms.connect(a.token, room.id)
    assert {:error, :not_connected} = Rooms.ready(b.token, conn.id, %{"ready" => "true"})

    assert {:error, :invalid_request} =
             Rooms.ready(a.token, conn.id, %{"ready" => "true", "deadline" => "now"})

    Accounts.delete_user_session_token(a.token)
    assert {:error, :ineligible} = Rooms.ready(a.token, conn.id, %{"ready" => "true"})
    assert {:ok, _} = Rooms.tick(room.id)
    assert Repo.get!(Wallet, a.user.id).reserved_minor == 0
  end

  test "connecting at the initial lease deadline cannot revive an abandoned reservation", %{
    actors: [a | _],
    room: room
  } do
    {:ok, _} = admit(a, room)
    ControlledClock.advance(30)
    assert {:error, :not_participant} = Rooms.connect(a.token, room.id)
    assert Repo.get!(Wallet, a.user.id).reserved_minor == 0
  end

  test "revoking one tab session retains a different valid owned tab", %{
    actors: [a | _],
    room: room
  } do
    {:ok, _} = admit(a, room)
    {:ok, %{connection: first}} = Rooms.connect(a.token, room.id)
    other_token = Accounts.generate_user_session_token(a.user)
    {:ok, %{connection: second}} = Rooms.connect(other_token, room.id)
    Accounts.delete_user_session_token(a.token)
    assert {:error, :ineligible} = Rooms.connect(a.token, room.id)
    assert {:error, :ineligible} = Rooms.heartbeat(a.token, first.id)
    {:ok, _} = Rooms.tick(room.id)
    assert Repo.get!(Wallet, a.user.id).reserved_minor == 1000
    assert {:ok, _} = Rooms.ready(other_token, second.id, %{"ready" => "true"})
    assert {:ok, %{connected_count: 1}} = Rooms.quote(a.scope, room.id)
  end

  test "expired live leases cannot be revived by a late heartbeat", %{actors: [a | _], room: room} do
    {:ok, _} = admit(a, room)
    {:ok, %{connection: conn}} = Rooms.connect(a.token, room.id)
    ControlledClock.advance(30)
    assert {:error, :not_connected} = Rooms.heartbeat(a.token, conn.id)
    assert Repo.get!(Wallet, a.user.id).reserved_minor == 0
  end

  test "a full offer includes an accepted pending first socket within its lease", %{
    actors: [a, b, c | _],
    room: room
  } do
    for actor <- [a, b] do
      {:ok, _} = admit(actor, room)
      {:ok, _} = Rooms.connect(actor.token, room.id)
    end

    assert {:ok, %{participation: pending}} = admit(c, room)
    assert pending.status == "running" and not pending.connected_once
    assert Repo.get!(Room, room.id).status == "running"

    assert Repo.aggregate(
             from(p in Participation, where: p.room_id == ^room.id and p.status == "running"),
             :count
           ) == 3

    ControlledClock.advance(31)
    assert {:ok, _} = Rooms.connect(c.token, room.id)
    assert Repo.get!(Wallet, c.user.id).available_minor == 9000
  end

  test "expired pending admission is released before evaluating full start", %{
    actors: [a, b, c | _],
    room: room
  } do
    {:ok, _} = admit(c, room)
    ControlledClock.advance(30)

    for actor <- [a, b] do
      {:ok, _} = admit(actor, room)
      {:ok, _} = Rooms.connect(actor.token, room.id)
    end

    assert Repo.get!(Room, room.id).status == "waiting"
    assert Repo.get!(Wallet, c.user.id).available_minor == 10000

    assert Repo.aggregate(
             from(o in Operation, where: o.user_id == ^c.user.id and o.kind == "room_commit"),
             :count
           ) == 0
  end

  test "connections and ready input remain bounded", %{actors: [a | _], room: room} do
    {:ok, _} = admit(a, room)

    conns =
      for _ <- 1..8 do
        {:ok, %{connection: conn}} = Rooms.connect(a.token, room.id)
        conn
      end

    assert {:error, :connection_limit} = Rooms.connect(a.token, room.id)

    for attrs <- [
          %{"ready" => "x"},
          %{"ready" => String.duplicate("x", 1000)},
          %{"ready" => "true", "award" => "100"}
        ] do
      assert {:error, :invalid_request} = Rooms.ready(a.token, hd(conns).id, attrs)
    end

    for _ <- 1..60,
        do: assert({:ok, _} = Rooms.ready(a.token, hd(conns).id, %{"ready" => "false"}))

    assert {:error, :rate_limited} = Rooms.ready(a.token, hd(conns).id, %{"ready" => "false"})
    assert Repo.get!(Room, room.id).status == "waiting"
  end

  defp admit(actor, room),
    do:
      Rooms.join(actor.scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })
end
