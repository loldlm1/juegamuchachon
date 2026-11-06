defmodule JuegamuchachonWeb.RoomsRosterTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Clock, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.{Scope, UserToken}
  alias Juegamuchachon.Rooms.{Connection, Match, Participation, Room}
  alias Juegamuchachon.Wallets.{Operation, Wallet}

  setup do
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      Application.delete_env(:juegamuchachon, :rooms_runtime_enabled)
    end)

    actors =
      for name <- ["Arepita", "Guayoyo", "Cachapa"] do
        user = user_fixture(%{username: name})
        scope = Scope.for_user(user)

        {:ok, _} =
          Wallets.recharge(scope, %{"amount" => "100", "operation_id" => Ecto.UUID.generate()})

        %{user: user, scope: scope, token: Accounts.generate_user_session_token(user)}
      end

    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 4})
    {:ok, room} = Rooms.open_fixture_room()
    %{actors: actors, room: room}
  end

  test "HTTP discovery remains aggregate; admitted rows are bounded, coherent and allowlisted", %{
    conn: conn,
    actors: [a, b, outsider],
    room: room
  } do
    pa = admit(a, room)
    _pb = admit(b, room)
    {:ok, %{connection: ca}} = Rooms.connect(a.token, room.id)
    outsider_conn = log_in_user(conn, outsider.user)
    response = get(outsider_conn, "/salas/#{room.id}")
    html = html_response(response, 200)
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    refute html =~ a.user.username
    refute html =~ b.user.username
    refute html =~ "id=\"room-roster\""
    assert {:ok, %{roster: nil, occupancy: 2}} = Rooms.snapshot(outsider.token, room.id)

    assert {:ok, %{roster: roster, room: saved, participation: own}} =
             Rooms.snapshot(a.token, room.id, pa.id)

    assert own.id == pa.id
    assert roster.phase == "waiting"
    assert roster.completeness == "complete"
    assert roster.counts == %{occupied: 2, connected: 1, ready: 0}
    assert roster.terms.entry_minor == saved.entry_minor
    assert roster.terms.game_release == saved.game_release
    assert roster.deadline == saved.countdown_deadline
    assert DateTime.diff(Clock.utc_now(), roster.cutoff_at) in 0..2
    assert DateTime.compare(roster.read_at, roster.cutoff_at) in [:eq, :gt]
    assert Enum.map(roster.rows, & &1.name) == ["Arepita", "Guayoyo"]

    assert [
             %{is_self: true, connected: true, ready: false},
             %{is_self: false, connected: false, ready: false}
           ] = roster.rows

    assert Enum.all?(
             roster.rows,
             &(Enum.sort(Map.keys(&1)) == [:connected, :is_self, :name, :ready, :row_key])
           )

    encoded = Jason.encode!(roster)

    for private <- [a.user.email, b.user.email, pa.id, ca.id, Base.encode64(a.token)],
        do: refute(encoded =~ private)

    assert {:ok, _} = Rooms.ready(a.token, ca.id, %{"ready" => "true"})
    assert {:ok, %{roster: changed}} = Rooms.snapshot(a.token, room.id, pa.id)
    assert changed.scope == roster.scope
    refute changed.revision == roster.revision
    assert changed.counts == %{occupied: 2, connected: 1, ready: 1}
    assert Enum.map(changed.rows, & &1.row_key) == Enum.map(roster.rows, & &1.row_key)
  end

  test "a projection creates no wallet, operation or connection for an eligible outsider", %{
    room: room
  } do
    user = user_fixture()
    token = Accounts.generate_user_session_token(user)
    operations = Repo.aggregate(Operation, :count)
    assert is_nil(Repo.get(Wallet, user.id))
    assert {:ok, %{roster: nil, wallet: %{available_minor: 0}}} = Rooms.snapshot(token, room.id)
    assert is_nil(Repo.get(Wallet, user.id))
    assert Repo.aggregate(Operation, :count) == operations
    assert Repo.aggregate(Connection, :count) == 0
  end

  test "eligible legacy accounts can still review aggregate conditions before choosing a username",
       %{conn: conn, actors: [a | _], room: room} do
    legacy = Repo.update!(Ecto.Changeset.change(a.user, username: nil))
    token = Accounts.generate_user_session_token(legacy)
    assert {:ok, %{roster: nil, room: %{entry_minor: entry}}} = Rooms.snapshot(token, room.id)
    assert entry == room.entry_minor

    assert conn |> log_in_user(legacy) |> get("/salas/#{room.id}") |> html_response(200) =~
             "Condiciones de la sala"
  end

  test "ordinary LiveView names and own Listo follow updates without exposing private identities",
       %{conn: conn, actors: [a, b | _], room: room} do
    admit(a, room)
    admit(b, room)
    {:ok, view, _} = live(log_in_user(conn, a.user), "/salas/#{room.id}")
    assert has_element?(view, "#room-roster li", "Arepita · Tú")
    assert has_element?(view, "#room-roster li", "Guayoyo")
    assert has_element?(view, "#room-roster li", "Esperando conexión")
    refute render(view) =~ b.user.email
    render_click(view, "ready", %{"ready" => "true"})
    assert has_element?(view, "#room-roster li", "Conectado · Listo")
    assert has_element?(view, "#room-roster-read", "Sala actualizada")
    assert {:ok, _} = Rooms.leave(b.scope, room.id, %{"operation_id" => Ecto.UUID.generate()})
    assert has_element?(view, "#room-roster li", "Arepita")
    refute has_element?(view, "#room-roster li", "Guayoyo")
  end

  test "released membership and old mounted scope cannot read a later admission", %{
    conn: conn,
    actors: [a, b | _],
    room: room
  } do
    pa = admit(a, room)
    admit(b, room)
    {:ok, view, _} = live(log_in_user(conn, a.user), "/salas/#{room.id}")
    assert {:ok, _} = Rooms.leave(a.scope, room.id, %{"operation_id" => Ecto.UUID.generate()})
    new = admit(a, room)
    refute new.id == pa.id

    assert {:ok, %{roster: nil, roster_access: :obsolete}} =
             Rooms.snapshot(a.token, room.id, pa.id)

    render_click(view, "refresh_roster", %{})
    refute has_element?(view, "#room-roster")
    assert has_element?(view, "#room-roster-read", "participación cambió")
    assert Repo.get!(Wallet, a.user.id).reserved_minor == room.entry_minor
    assert count(a, "room_reservation") == 2
    assert count(a, "room_release") == 1
  end

  test "read-only refresh does not reconcile expired reservations or a due start", %{
    actors: [a, b | _],
    room: room
  } do
    pa = admit(a, room)
    admit(b, room)
    {:ok, %{connection: ca}} = Rooms.connect(a.token, room.id)
    {:ok, _} = Rooms.connect(b.token, room.id)
    past = DateTime.add(Clock.utc_now(), -1, :second)
    Repo.update!(Ecto.Changeset.change(Repo.get!(Room, room.id), countdown_deadline: past))
    before = Repo.aggregate(Operation, :count)

    for _ <- 1..3 do
      assert {:ok, %{roster: %{phase: "waiting", deadline: ^past}}} =
               Rooms.snapshot(a.token, room.id, pa.id)
    end

    assert Repo.aggregate(Match, :count) == 0
    assert Repo.aggregate(Operation, :count) == before
    # A real lifecycle command still reconciles and commits exactly once.
    assert {:ok, _} = Rooms.heartbeat(a.token, ca.id)
    assert count(a, "room_commit") == 1

    assert {:ok, %{roster: %{phase: "running", deadline: nil, counts: %{occupied: 2, ready: 0}}}} =
             Rooms.snapshot(a.token, room.id, pa.id)
  end

  test "expired first-connection scope loses names without a read releasing money", %{
    actors: [a, b | _],
    room: room
  } do
    pa = admit(a, room)
    admit(b, room)

    Repo.update!(
      Ecto.Changeset.change(pa, connect_by: DateTime.add(Clock.utc_now(), -1, :second))
    )

    assert {:ok, %{roster: nil, roster_access: :expired}} =
             Rooms.snapshot(a.token, room.id, pa.id)

    assert Repo.get!(Participation, pa.id).status == "waiting"
    assert Repo.get!(Wallet, a.user.id).reserved_minor == room.entry_minor
    assert count(a, "room_release") == 0
    assert {:error, :not_participant} = Rooms.connect(a.token, room.id)
    assert count(a, "room_release") == 1
  end

  test "multitab rows count accounts and last connection release remains exact", %{
    actors: [a, b | _],
    room: room
  } do
    pa = admit(a, room)
    admit(b, room)
    {:ok, %{connection: first}} = Rooms.connect(a.token, room.id)
    {:ok, %{connection: second}} = Rooms.connect(a.token, room.id)

    assert {:ok, %{roster: %{counts: %{occupied: 2, connected: 1}}}} =
             Rooms.snapshot(a.token, room.id)

    assert {:ok, _} = Rooms.disconnect(first.id)

    assert {:ok, %{roster: %{rows: [%{name: "Arepita"} | _]}}} =
             Rooms.snapshot(a.token, room.id, pa.id)

    assert Repo.get!(Wallet, a.user.id).reserved_minor == room.entry_minor
    assert {:ok, _} = Rooms.disconnect(second.id)
    assert {:ok, %{roster: nil}} = Rooms.snapshot(a.token, room.id, pa.id)
    assert count(a, "room_release") == 1
    assert Repo.get!(Wallet, a.user.id).available_minor == 10_000
  end

  test "fresh session validation denies revoked expired and foreign identities", %{
    actors: [a, b | _],
    room: room
  } do
    pa = admit(a, room)
    assert {:ok, %{roster: nil}} = Rooms.snapshot(b.token, room.id, pa.id)
    {:ok, foreign} = Rooms.open_fixture_room()
    admit(b, foreign)
    assert {:ok, %{roster: nil}} = Rooms.snapshot(a.token, foreign.id, pa.id)
    assert {:error, :invalid_request} = Rooms.snapshot(a.token, "foreign")
    assert {:error, :ineligible} = Rooms.snapshot(nil, room.id)
    expired = DateTime.add(Clock.utc_now(), -15 * 86_400, :second)
    Repo.update_all(from(t in UserToken, where: t.token == ^a.token), set: [inserted_at: expired])
    assert {:error, :ineligible} = Rooms.snapshot(a.token, room.id, pa.id)
    fresh = Accounts.generate_user_session_token(a.user)
    Accounts.delete_user_session_token(fresh)
    assert {:error, :ineligible} = Rooms.snapshot(fresh, room.id, pa.id)
  end

  test "session revocation during a mounted roster refresh discards authorization", %{
    conn: conn,
    actors: [a, b | _],
    room: room
  } do
    admit(a, room)
    admit(b, room)
    conn = log_in_user(conn, a.user)
    {:ok, view, _} = live(conn, "/salas/#{room.id}")
    assert has_element?(view, "#room-roster", "Guayoyo")
    Accounts.delete_user_session_token(get_session(conn, :user_token))
    render_click(view, "refresh_roster", %{"value" => ""})
    assert_redirect(view, "/users/log-in")
    assert count(a, "room_commit") == 0
  end

  test "a failed coherent read retains only the last confirmed roster and retry recovers without commands",
       %{conn: conn, actors: actors, room: room} do
    Enum.each(actors, &admit(&1, room))
    [a | _] = actors
    {:ok, view, _} = live(log_in_user(conn, a.user), "/salas/#{room.id}")
    assert has_element?(view, "#room-roster li", "Guayoyo")
    before = Repo.aggregate(Operation, :count)
    # A persisted population outside its saved capacity cannot certify a complete read.
    Repo.update!(Ecto.Changeset.change(room, max_players: 2))
    render_click(view, "refresh_roster", %{"value" => ""})
    assert has_element?(view, "#room-roster-read", "Última vista confirmada")
    assert has_element?(view, "#room-roster li", "Guayoyo")
    assert has_element?(view, "#room-ready[disabled]")
    assert Repo.aggregate(Operation, :count) == before
    Repo.update!(Ecto.Changeset.change(Repo.get!(Room, room.id), max_players: 4))
    render_click(view, "refresh_roster", %{})
    assert has_element?(view, "#room-roster-read", "Consulta recuperada")
    assert Repo.aggregate(Operation, :count) == before
    assert Repo.aggregate(Connection, :count) == 1
  end

  test "an initial failed read shows unknown state and an explicit read-only recovery", %{
    conn: conn,
    actors: actors,
    room: room
  } do
    Enum.each(actors, &admit(&1, room))
    [a | _] = actors
    Repo.update!(Ecto.Changeset.change(room, max_players: 2))
    {:ok, view, html} = live(log_in_user(conn, a.user), "/salas/#{room.id}")
    assert html =~ "Sala sin confirmar"
    refute html =~ "Guayoyo"
    refute has_element?(view, "#room-available")
    Repo.update!(Ecto.Changeset.change(Repo.get!(Room, room.id), max_players: 4))
    render_click(view, "refresh_roster", %{})
    assert has_element?(view, "#room-roster-read", "Consulta recuperada")
    assert has_element?(view, "#room-roster li", "Guayoyo")
    assert Repo.aggregate(Connection, :count) == 0
    assert count(a, "room_commit") == 0
    assert count(a, "room_release") == 0
  end

  test "start replaces waiting rows with the fixed roster and rejoin never charges again", %{
    actors: [a, b, outsider],
    room: room
  } do
    pa = admit(a, room)
    admit(b, room)
    {:ok, %{connection: ca}} = Rooms.connect(a.token, room.id)
    {:ok, %{connection: cb}} = Rooms.connect(b.token, room.id)
    assert {:ok, _} = Rooms.ready(a.token, ca.id, %{"ready" => "true"})
    assert {:ok, _} = Rooms.ready(b.token, cb.id, %{"ready" => "true"})
    assert {:ok, %{roster: started, match: match}} = Rooms.snapshot(a.token, room.id, pa.id)
    assert started.phase == "running"
    assert Enum.all?(started.rows, &is_nil(&1.ready))
    assert {:ok, _} = Rooms.disconnect(cb.id)
    assert {:ok, %{roster: disconnected}} = Rooms.snapshot(a.token, room.id, pa.id)
    assert Enum.map(disconnected.rows, & &1.row_key) == Enum.map(started.rows, & &1.row_key)
    assert disconnected.counts == %{occupied: 2, connected: 1, ready: 0}
    assert {:ok, _} = Rooms.connect(b.token, room.id)
    assert {:ok, %{match: %{id: id}}} = Rooms.snapshot(b.token, room.id)
    assert id == match.id
    assert {:ok, %{roster: nil}} = Rooms.snapshot(outsider.token, room.id)
    assert Repo.aggregate(Connection, :count) == 2
    assert count(a, "room_commit") == 1
    assert count(b, "room_commit") == 1
    assert Repo.get!(Wallet, b.user.id).available_minor == 9000
  end

  defp admit(actor, room) do
    {:ok, %{participation: participation}} =
      Rooms.join(actor.scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

    participation
  end

  defp count(actor, kind),
    do:
      Repo.aggregate(
        from(o in Operation, where: o.user_id == ^actor.user.id and o.kind == ^kind),
        :count
      )
end
