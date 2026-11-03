defmodule JuegamuchachonWeb.AdminModeDrainingTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Juegamuchachon.AdminFixtures

  alias Juegamuchachon.{
    Accounts,
    Clock,
    GameFixtures,
    GameRuntime,
    Payments,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Accounts.{Scope, UserToken}
  alias Juegamuchachon.Rooms.{Connection, Match, Participation, Room}
  alias Juegamuchachon.Wallets.{Operation, Wallet}
  @settings "/admin/salas/configuracion"
  @modes "/admin/salas/disponibilidad"

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def advance(seconds), do: Agent.update(__MODULE__, &DateTime.add(&1, seconds, :second))
  end

  setup %{conn: conn} do
    GameFixtures.runtime_setup()

    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> DateTime.utc_now(:second) end, [name: TestClock]]}
    })

    previous = Application.fetch_env(:juegamuchachon, :clock)
    Application.put_env(:juegamuchachon, :clock, TestClock)

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :clock, value)
        :error -> Application.delete_env(:juegamuchachon, :clock)
      end

      Application.delete_env(:juegamuchachon, :rooms_capacity_limit)
      Application.put_env(:juegamuchachon, :environment, :test)
    end)

    {:ok, _} =
      Rooms.configure_fixture(%{"max_players" => 3, "rules_version" => "fixture-rules-short-v1"})

    tag = rem(System.unique_integer([:positive]), 200)
    %{conn: %{conn | remote_ip: {198, 20, tag, 1}}}
  end

  test "the Spanish owner form independently controls modes without publishing a game", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    body = get(owner.conn, @settings) |> html_response(200)
    assert body =~ "Disponibilidad y mantenimiento" == true
    assert body =~ "modes[competition_enabled]" == true
    assert body =~ "modes[practice_enabled]" == true
    assert body =~ "ya descargada" == true
    assert mode(owner.conn, false, true) |> redirected_to() == @settings
    refute Map.fetch!(settings(), :competition_enabled)
    assert settings().practice_enabled
    {player, _} = funded(conn)
    assert get(player, "/practica/integracion").status == 200
    assert worker(player).status == 200
    assert Rooms.enabled?()
    assert {:error, :competition_disabled} = Rooms.open_fixture_room()
    assert get(player, "/salas") |> html_response(200) =~ "Competición deshabilitada"
  end

  test "cancelling a waiting room releases only its entry and receiving allowance", %{conn: conn} do
    owner = mfa_owner(conn)
    {player, user} = funded(conn)
    {:ok, room} = Rooms.open_fixture_room()
    assert join(player, room) |> redirected_to() == "/salas/#{room.id}"
    {:ok, view, _} = live(player, "/salas/#{room.id}")
    debit = pending(user, "withdrawal", 2000)

    assert post(player, "/saldo/retiros", %{
             "withdrawal" => %{"operation_id" => debit, "amount" => "20,00"}
           }).status == 302

    assert {:ok, %{status: "pending"}} = Payments.process(debit)
    credit = pending(user, "recharge", 500)

    assert post(player, "/saldo/recargas", %{
             "recharge" => %{"operation_id" => credit, "amount" => "5,00"}
           }).status == 302

    assert %{available_minor: 7000, reserved_minor: 3000, incoming_capacity_minor: 2500} =
             wallet(user)

    assert mode(owner.conn, false, true) |> redirected_to() == @settings

    assert %{available_minor: 8000, reserved_minor: 2000, incoming_capacity_minor: 500} =
             wallet(user)

    assert Repo.get!(Room, room.id).status == "cancelled"

    assert Repo.aggregate(
             from(c in Connection,
               join: p in Participation,
               on: p.id == c.participation_id,
               where: p.room_id == ^room.id
             ),
             :count
           ) == 0

    assert has_element?(view, "#competition-status", "deshabilitada")
    assert has_element?(view, "#room-cancelled")
    assert has_element?(view, "#room-reserved", "20 chapitas")
    assert mode(owner.conn, false, true).status == 302

    assert Repo.aggregate(
             from(op in Operation,
               where: op.user_id == ^user.id and op.kind == "room_cancellation"
             ),
             :count
           ) == 1

    assert {:ok, _} = Payments.MockControl.set_outcome(debit, "completed")
    assert {:ok, _} = Payments.MockControl.set_outcome(credit, "completed")
    assert {:ok, %{status: "completed"}} = Payments.process(debit)
    assert {:ok, %{status: "completed"}} = Payments.process(credit)
    assert %{available_minor: 8500, reserved_minor: 0, incoming_capacity_minor: 0} = wallet(user)
    assert_balanced(user)
  end

  test "disabled competition keeps frozen running play and normal settlement while cancelling waiting",
       %{conn: conn} do
    owner = mfa_owner(conn)
    fixture = GameFixtures.game_fixture()
    before_room = Repo.get!(Room, fixture.room.id)
    before_match = Repo.get!(Match, fixture.match.id)
    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 3})
    {:ok, waiting} = Rooms.open_fixture_room()
    {waiting_conn, waiting_user} = funded(conn)
    assert join(waiting_conn, waiting).status == 302
    assert mode(owner.conn, false, true).status == 302
    assert Repo.get!(Room, fixture.room.id) == before_room
    assert Repo.get!(Match, fixture.match.id) == before_match
    assert Repo.get!(Room, waiting.id).status == "cancelled"
    assert wallet(waiting_user).reserved_minor == 0
    actor = hd(fixture.actors)
    assert {:ok, %{"status" => "running"}} = GameRuntime.view(actor.identity, fixture.match.id)

    assert {:ok, %{"status" => "running"}} =
             GameRuntime.subscribe(actor.identity, fixture.match.id, self())

    assert get(owner.conn, @settings) |> html_response(200) =~ "partidas en curso continúan"
    GameFixtures.Clock.advance(10_000)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(fixture.match.id)
    assert {:ok, %{status: "settled"}} = Settlements.settle(fixture.match.id)

    result =
      conn
      |> log_in_user(actor.user)
      |> get("/partidas/#{fixture.match.id}/resultado")
      |> html_response(200)

    assert result =~ "8,50 chapitas"
    assert result =~ "-1,50 chapitas"
    assert wallet(actor.user).available_minor == 9850
    assert {:error, :competition_disabled} = Rooms.open_fixture_room()
    assert mode(owner.conn, true, true).status == 302
    assert {:ok, _} = Rooms.open_fixture_room()
    assert Repo.get!(Room, waiting.id).status == "cancelled"
  end

  test "capacity reduction keeps running and the oldest waiting room then respects its target", %{
    conn: conn
  } do
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 3)
    {:ok, _} = Rooms.configure_fixture(%{"max_active_rooms" => 3})
    owner = mfa_owner(conn)
    fixture = GameFixtures.game_fixture()
    {:ok, old} = Rooms.open_fixture_room()
    {:ok, newer} = Rooms.open_fixture_room()

    Repo.update_all(from(r in Room, where: r.id == ^old.id),
      set: [inserted_at: DateTime.add(Clock.utc_now(), -2, :second)]
    )

    {first_conn, first_user} = funded(conn)
    {second_conn, second_user} = funded(conn)
    assert join(first_conn, old).status == 302
    assert join(second_conn, newer).status == 302
    running = Repo.get!(Room, fixture.room.id)
    assert post(owner.conn, @settings, %{"settings" => future("2")}).status == 302
    assert Repo.get!(Room, old.id).status == "waiting"
    assert wallet(first_user).reserved_minor == 1000
    assert Repo.get!(Room, newer.id).status == "cancelled"
    assert wallet(second_user).reserved_minor == 0
    assert Repo.get!(Room, fixture.room.id) == running
    assert {:error, :room_capacity} = Rooms.open_fixture_room()
    assert post(owner.conn, @settings, %{"settings" => future("1")}).status == 302
    assert Repo.get!(Room, old.id).status == "cancelled"
    assert wallet(first_user).reserved_minor == 0
    assert Repo.get!(Room, fixture.room.id) == running
    assert {:error, :room_capacity} = Rooms.open_fixture_room()
    GameFixtures.Clock.advance(10_000)
    {:ok, _} = GameRuntime.advance(fixture.match.id)
    {:ok, _} = Settlements.settle(fixture.match.id)
    assert {:ok, _} = Rooms.open_fixture_room()
    assert {:error, :room_capacity} = Rooms.open_fixture_room()
  end

  test "a policy winning the gate cancels an overdue waiting room without auto-starting it", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    {:ok, room} = Rooms.open_fixture_room()

    actors =
      for _ <- 1..2 do
        {player, user} = funded(conn)
        assert join(player, room).status == 302
        token = get_session(player, :user_token)
        {:ok, _} = Rooms.connect(token, room.id)
        %{user: user, token: token}
      end

    fixture = %{room: room, actors: actors}
    refute Repo.get_by(Match, room_id: room.id)

    connections =
      for actor <- fixture.actors do
        p = Repo.get_by!(Participation, room_id: fixture.room.id, user_id: actor.user.id)
        {actor, Repo.get_by!(Connection, participation_id: p.id)}
      end

    for _ <- 1..8 do
      TestClock.advance(20)

      for {actor, connection} <- connections,
          do: assert({:ok, _} = Rooms.heartbeat(actor.token, connection.id))
    end

    TestClock.advance(21)
    assert Repo.get!(Room, fixture.room.id).status == "waiting"
    assert mode(owner.conn, false, true).status == 302
    assert Repo.get!(Room, fixture.room.id).status == "cancelled"
    refute Repo.get_by(Match, room_id: fixture.room.id)

    for actor <- fixture.actors do
      assert %{available_minor: 10000, reserved_minor: 0, incoming_capacity_minor: 0} =
               wallet(actor.user)

      refute Repo.exists?(
               from op in Operation,
                 where: op.user_id == ^actor.user.id and op.kind == "room_commit"
             )
    end
  end

  test "practice disablement blocks both new launch boundaries without changing competitive holds",
       %{conn: conn} do
    owner = mfa_owner(conn)
    {player, user} = funded(conn)
    {:ok, room} = Rooms.open_fixture_room()
    assert join(player, room).status == 302
    before = wallet(user)
    assert get(player, "/practica/integracion").status == 200
    assert worker(player).status == 200
    assert mode(owner.conn, true, false).status == 302
    assert get(player, "/practica/integracion").status == 404
    assert worker(player).status == 404
    assert Repo.get!(Room, room.id).status == "waiting"
    assert wallet(user) == before
    {other, _} = funded(conn)
    assert join(other, room).status == 302
    assert mode(owner.conn, true, true).status == 302
    assert worker(player).status == 200
  end

  test "malformed forged and unprivileged mode writes fail without policy effects", %{conn: conn} do
    assert mode(conn, false, false) |> redirected_to() == "/users/log-in"
    {player, _} = funded(conn)
    assert mode(player, false, false).status == 403
    owner = mfa_owner(conn)
    before = settings()

    for attrs <- [
          %{},
          %{"competition_enabled" => "false"},
          %{"competition_enabled" => false, "practice_enabled" => true},
          %{"competition_enabled" => ["false"], "practice_enabled" => "true"},
          %{"competition_enabled" => "disabled", "practice_enabled" => "true"},
          %{"competition_enabled" => "false", "practice_enabled" => "true", "winner" => "self"}
        ] do
      assert post(owner.conn, @modes, %{"modes" => attrs}).status == 422
      assert settings() == before
    end

    assert post(owner.conn, @modes, %{
             "modes" => %{"competition_enabled" => "false", "practice_enabled" => "true"},
             "publish" => "true"
           }).status == 422

    Repo.update_all(from(u in Accounts.User, where: u.id == ^owner.user.id), set: [role: :player])
    assert mode(owner.conn, false, false).status == 403
    Repo.update_all(from(u in Accounts.User, where: u.id == ^owner.user.id), set: [role: :admin])
    TestClock.advance(14 * 86_400 + 1)

    Repo.update_all(from(t in UserToken, where: t.id == ^owner.session),
      set: [authenticated_at: Clock.utc_now(), inserted_at: Clock.utc_now()]
    )

    assert mode(owner.conn, false, false) |> redirected_to() == "/admin/mfa/challenge"
    assert settings() == before
  end

  test "generic production metadata never enables private execution or settlement", %{conn: conn} do
    owner = mfa_owner(conn)
    {player, user} = funded(conn)
    {:ok, room} = Rooms.open_fixture_room()
    assert join(player, room).status == 302
    before = wallet(user)

    # Simulate the persisted SMTP provenance for this production authorization test; no mail is sent.
    Repo.update!(Ecto.Changeset.change(owner.user, email_verification_source: "smtp"))
    Application.put_env(:juegamuchachon, :environment, :production)
    assert mode(owner.conn, false, false).status == 302
    assert Repo.get!(Room, room.id).status == "waiting"
    assert wallet(user) == before
    assert get(player, "/salas").status == 404
    assert get(player, "/practica/integracion").status == 404
    assert worker(player).status == 404
    assert {:error, :fixture_disabled} = Rooms.open_fixture_room()
    assert {:error, :fixture_disabled} = Settlements.settle(Ecto.UUID.generate())
  end

  defp mode(conn, competition, practice),
    do:
      post(conn, @modes, %{
        "modes" => %{
          "competition_enabled" => to_string(competition),
          "practice_enabled" => to_string(practice)
        }
      })

  defp future(count),
    do: %{
      "max_active_rooms" => count,
      "min_players" => "2",
      "max_players" => "3",
      "entry_amount" => "10,00",
      "fee_percent" => "15,00",
      "fee_version" => "fixture-fee-v1",
      "rules_version" => "fixture-rules-short-v1"
    }

  defp settings, do: Juegamuchachon.Rooms.GameSettings.get("internal-integration")
  defp wallet(user), do: Repo.get!(Wallet, user.id)

  defp worker(conn),
    do:
      conn
      |> put_req_header("x-requested-with", "XMLHttpRequest")
      |> get("/practica/integracion/worker.js")

  defp join(conn, room),
    do:
      post(conn, "/salas/#{room.id}/entrar", %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
      })

  defp funded(conn) do
    user = user_fixture()

    {:ok, _} =
      Wallets.recharge(Scope.for_user(user), %{
        "amount" => "100,00",
        "operation_id" => Ecto.UUID.generate()
      })

    {log_in_user(conn, user), user}
  end

  defp pending(user, kind, amount) do
    id = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(id, %{
        user_id: user.id,
        kind: kind,
        amount_minor: amount,
        outcome: "pending"
      })

    id
  end

  defp assert_balanced(user) do
    current = wallet(user)

    for {field, account} <- [{:available_minor, "available"}, {:reserved_minor, "reserved"}] do
      assert [[amount]] =
               Repo.query!(
                 "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account=$1",
                 ["user:#{user.id}:#{account}"]
               ).rows

      assert amount == Map.fetch!(current, field)
    end
  end
end
