defmodule JuegamuchachonWeb.RoomsHandoffTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Clock, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Connection, Match, Participation}
  alias Juegamuchachon.Wallets.{Operation, Wallet}

  defmodule HandoffClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def advance(seconds), do: Agent.update(__MODULE__, &DateTime.add(&1, seconds, :second))
  end

  setup %{conn: conn} do
    start_supervised!(%{
      id: HandoffClock,
      start: {Agent, :start_link, [fn -> DateTime.utc_now(:second) end, [name: HandoffClock]]}
    })

    previous =
      Map.new(
        [:clock, :rooms_fixture_enabled, :rooms_runtime_enabled],
        &{&1, Application.fetch_env(:juegamuchachon, &1)}
      )

    Application.put_env(:juegamuchachon, :clock, HandoffClock)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, true)

    on_exit(fn ->
      Enum.each(previous, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    user = user_fixture()

    {:ok, _} =
      Wallets.recharge(Scope.for_user(user), %{
        "amount" => "100,00",
        "operation_id" => Ecto.UUID.generate()
      })

    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 4, "entry_minor" => 1000})
    {:ok, room} = Rooms.open_fixture_room()
    %{conn: log_in_user(conn, user), user: user, room: room}
  end

  defp room_view(conn, room) do
    {:ok, view, _} = live(conn, "/salas/#{room.id}")
    on_exit(fn -> if Process.alive?(view.pid), do: GenServer.stop(view.pid, :normal) end)
    view
  end

  defp reserve(conn, room) do
    response =
      post(conn, "/salas/#{room.id}/entrar", %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
      })

    assert redirected_to(response) == "/salas/#{room.id}"
    Repo.one!(from p in Participation, where: p.room_id == ^room.id)
  end

  defp connection_count(participation),
    do:
      Repo.aggregate(
        from(c in Connection, where: c.participation_id == ^participation.id),
        :count
      )

  defp releases(user),
    do:
      Repo.aggregate(
        from(op in Operation, where: op.user_id == ^user.id and op.kind == "room_release"),
        :count
      )

  defp await(fun) do
    assert Enum.reduce_while(1..150, false, fn _, _ ->
             if fun.(),
               do: {:halt, true},
               else:
                 (
                   Process.sleep(20)
                   {:cont, false}
                 )
           end)
  end

  test "pre-reservation view stays observational through POST broadcast and new mount connects after old DOWN",
       %{conn: conn, user: user, room: room} do
    preview = room_view(conn, room)
    p = reserve(conn, room)
    _ = render(preview)
    # Its original outside scope cannot inherit the new admission's named view.
    refute has_element?(preview, "#room-ready")
    refute has_element?(preview, "#room-roster")
    assert connection_count(p) == 0
    refute Repo.get!(Participation, p.id).connected_once
    GenServer.stop(preview.pid, :normal)

    HandoffClock.advance(10)
    redirected = room_view(conn, room)
    assert has_element?(redirected, "#room-ready:not([disabled])")
    assert connection_count(p) == 1
    assert %{status: "waiting", connected_once: true} = Repo.get!(Participation, p.id)

    assert %{available_minor: 9000, reserved_minor: 1000, incoming_capacity_minor: 3000} =
             Repo.get!(Wallet, user.id)

    assert releases(user) == 0
    assert Repo.aggregate(from(m in Match, where: m.room_id == ^room.id), :count) == 0
    GenServer.stop(redirected.pid, :normal)
    await(fn -> releases(user) == 1 end)
  end

  test "already joined views reopen and renew independently; old DOWN preserves the newer UUID",
       %{conn: conn, user: user, room: room} do
    p = reserve(conn, room)
    old = room_view(conn, room)
    newer = room_view(conn, room)
    assert connection_count(p) == 2
    GenServer.stop(old.pid, :normal)
    await(fn -> connection_count(p) == 1 end)

    current = Repo.one!(from c in Connection, where: c.participation_id == ^p.id)
    HandoffClock.advance(10)
    for _ <- 1..10, do: send(newer.pid, :room_clock)

    await(fn ->
      Repo.get!(Connection, current.id).expires_at == DateTime.add(Clock.utc_now(), 30, :second)
    end)

    assert Repo.get!(Participation, p.id).status == "waiting"
    assert Repo.get!(Wallet, user.id).reserved_minor == 1000
    assert releases(user) == 0
    GenServer.stop(newer.pid, :normal)
    await(fn -> Repo.get!(Participation, p.id).status == "left" end)
    assert releases(user) == 1

    assert %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, user.id)
  end

  test "a handoff that never mounts expires at the original thirty seconds and releases exactly once",
       %{conn: conn, user: user, room: room} do
    preview = room_view(conn, room)
    p = reserve(conn, room)
    _ = render(preview)
    assert connection_count(p) == 0
    GenServer.stop(preview.pid, :normal)
    HandoffClock.advance(29)
    assert {:ok, _} = Rooms.tick(room.id)
    assert Repo.get!(Participation, p.id).status == "waiting"
    HandoffClock.advance(1)
    assert {:ok, _} = Rooms.tick(room.id)
    assert %{status: "left", connected_once: false} = Repo.get!(Participation, p.id)
    assert {:ok, _} = Rooms.tick(room.id)
    assert releases(user) == 1

    assert %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, user.id)

    assert Repo.aggregate(from(m in Match, where: m.room_id == ^room.id), :count) == 0
  end
end
