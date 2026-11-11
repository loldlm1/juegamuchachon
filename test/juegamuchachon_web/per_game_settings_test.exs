defmodule JuegamuchachonWeb.PerGameSettingsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Ecto.Query
  alias Juegamuchachon.{Admin, Clock, Repo, Rooms}
  alias Juegamuchachon.Rooms.{Room, Settings}
  @path "/admin/salas/configuracion"

  setup %{conn: conn} do
    for {key, value} <- [
          rooms_fixture_enabled: true,
          snake_preview_enabled: true,
          rooms_runtime_enabled: false
        ],
        do: Application.put_env(:juegamuchachon, key, value)

    on_exit(fn ->
      for key <- [:rooms_fixture_enabled, :snake_preview_enabled, :rooms_runtime_enabled],
          do: Application.delete_env(:juegamuchachon, key)
    end)

    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 2})
    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    conn = log_in_user(conn, user)
    session = Admin.session_id(get_session(conn, :user_token))
    {:ok, secret} = Admin.begin_enrollment(session)

    {:ok, _} =
      Admin.confirm_enrollment(
        session,
        NimbleTOTP.verification_code(secret, time: Clock.utc_now())
      )

    %{owner: conn, owner_user: user}
  end

  test "selected game owner setup creates frozen future conditions and preserves another game", %{
    owner: owner
  } do
    {:ok, old} = Rooms.open_snake_adaptive_room()
    {:ok, fixture} = Rooms.open_fixture_room()
    response = post(owner, @path, %{"game" => "snake-primitive", "settings" => snake()})
    assert redirected_to(response) == @path <> "?game=snake-primitive"
    # Twelve-seat waiting legacy policy is incompatible with new ordinary
    # admission, so cancel it without rewriting its saved financial conditions.
    assert Repo.get!(Room, old.id).status == "cancelled"

    assert Map.drop(Repo.get!(Room, old.id), [:status, :updated_at]) ==
             Map.drop(old, [:status, :updated_at])

    assert old.max_players == 12
    assert Repo.get!(Room, fixture.id) == fixture
    assert Repo.get!(Settings, 1).entry_minor == 1000
    {:ok, _} = Rooms.cancel_fixture_room(old.id)
    assert {:ok, fresh} = Rooms.open_game_room("snake-primitive")

    assert {fresh.entry_minor, fresh.fee_basis_points, fresh.max_players, fresh.duration_seconds} ==
             {20_000, 2000, 6, 60}

    assert fresh.game_release == "0.5.2"
    assert {:ok, c} = Juegamuchachon.Games.Contracts.freeze(fresh)
    assert c["duration_ms"] == 60_000
    assert c["payout_version"] == "snake-adaptive-v1"
    assert c["contact_version"] == "swept-head-body-v1"
    assert fresh.rules_version == "snake-configured-feedback-rules-v1"
    assert {:ok, _} = Juegamuchachon.Games.Contracts.freeze(old)
    body = get(owner, @path <> "?game=snake-primitive") |> html_response(200)
    assert body =~ "Actividad de este juego"
    assert body =~ "Culebreo"
    assert body =~ "60"
    fixture_body = get(owner, @path <> "?game=internal-integration") |> html_response(200)
    assert fixture_body =~ ~s(value="10,00")
  end

  test "selected mode drains only that game's waiting rooms and preserves the aggregate shutdown gate",
       %{owner: owner} do
    {:ok, snake} = Rooms.open_snake_adaptive_room()
    {:ok, fixture} = Rooms.open_fixture_room()

    response =
      post(owner, "/admin/salas/disponibilidad", %{
        "game" => "snake-primitive",
        "modes" => %{"competition_enabled" => "false", "practice_enabled" => "false"}
      })

    assert redirected_to(response) == @path <> "?game=snake-primitive"
    assert Repo.get!(Room, snake.id).status == "cancelled"
    assert Repo.get!(Room, fixture.id) == fixture
    assert Repo.get!(Settings, 1).competition_enabled
    assert {:error, :competition_disabled} = Rooms.open_game_room("snake-primitive")
    assert {:ok, _} = Rooms.open_fixture_room()
    # The unchanged row-1 operator gate remains authoritative even with enabled per-game records.
    Repo.update_all(from(s in Settings, where: s.id == 1), set: [competition_enabled: false])
    assert {:error, :competition_disabled} = Rooms.open_fixture_room()
  end

  test "a reserved steering offer starts with its saved price and physics after feedback settings change, then drains normally",
       %{conn: conn, owner: owner} do
    alias Juegamuchachon.{GameFixtures, GameRuntime, Games, Settlements}
    GameFixtures.runtime_setup()

    {:ok, quote} =
      Juegamuchachon.Games.SnakeSteeringProfile.quote(%{max_players: 2, duration_seconds: 30})

    saved = Repo.insert!(struct(Room, quote))
    first = funded(conn)
    assert {:ok, _} = reserve(first.conn, saved)

    assert {:ok, view, _} =
             live(
               Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, saved.id),
               "/salas/#{saved.id}"
             )

    reserved = Repo.get!(Juegamuchachon.Wallets.Wallet, first.user.id)
    assert reserved.reserved_minor == 10_000
    reserved_offer = Repo.get!(Room, saved.id)
    assert post(owner, @path, %{"game" => "snake-primitive", "settings" => snake()}).status == 302
    assert Repo.get!(Room, saved.id) == reserved_offer
    second = funded(conn)
    assert {:ok, _} = reserve(second.conn, saved)
    assert {:ok, _} = Rooms.connect(get_session(second.conn, :user_token), saved.id)
    render(view)
    running = Repo.get_by!(Rooms.Match, room_id: saved.id)

    assert {running.contract["game_release"], running.contract["boost_quantum_ms"],
            running.contract["movement_version"], running.contract["entry_minor"]} ==
             {"0.2.0", 250, "size-aware-radius-v1", 10_000}

    assert {:ok, next} = Rooms.open_game_room("snake-primitive")

    assert {next.game_release, next.entry_minor, next.fee_basis_points, next.duration_seconds} ==
             {"0.5.2", 20_000, 2000, 60}

    before_modes = Rooms.GameSettings.get("snake-primitive")

    assert post(owner, "/admin/salas/disponibilidad", %{
             "game" => "snake-primitive",
             "modes" => %{"competition_enabled" => "false", "practice_enabled" => "true"}
           }).status == 302

    assert Repo.get!(Room, next.id).status == "cancelled"
    assert Repo.get!(Rooms.Match, running.id) == running
    assert {:error, :competition_disabled} = Rooms.open_game_room("snake-primitive")
    assert {:ok, identity} = Games.authenticate(get_session(first.conn, :user_token))
    assert {:ok, %{"status" => "running"}} = GameRuntime.view(identity, running.id)

    assert {:ok, _} =
             GameRuntime.input(identity, running.id, %{
               "seq" => 1,
               "angle" => 0.0,
               "boost" => false
             })

    GameFixtures.Clock.advance(30_000)

    assert {:ok, %{"outcome" => %{"rules_version" => "snake-configured-steering-rules-v1"}}} =
             GameRuntime.advance(running.id)

    assert {:ok, settled} = Settlements.settle(running.id)
    assert {:ok, ^settled} = Settlements.settle(running.id)

    assert {settled.financial_receipt["gross_minor"], settled.financial_receipt["fee_minor"],
            settled.financial_receipt["pool_minor"]} == {20_000, 3000, 17_000}

    for player <- [first, second],
        do:
          assert(
            get(player.conn, "/partidas/#{running.id}/resultado") |> html_response(200) =~
              "Resultado"
          )

    assert post(owner, "/admin/salas/disponibilidad", %{
             "game" => "snake-primitive",
             "modes" => %{"competition_enabled" => "true", "practice_enabled" => "true"}
           }).status == 302

    after_modes = Rooms.GameSettings.get("snake-primitive")

    assert Map.take(after_modes, [
             :entry_minor,
             :fee_basis_points,
             :duration_seconds,
             :rules_version,
             :max_players
           ]) ==
             Map.take(before_modes, [
               :entry_minor,
               :fee_basis_points,
               :duration_seconds,
               :rules_version,
               :max_players
             ])

    assert {:ok, reopened} = Rooms.open_game_room("snake-primitive")
    assert {reopened.game_release, reopened.entry_minor} == {"0.5.2", 20_000}
  end

  test "infeasible whole fees durations unknown games and forged fields are rejected before offers",
       %{owner: owner} do
    for attrs <- [
          Map.put(snake(), "entry_amount", "1,50"),
          Map.put(snake(), "fee_percent", "100"),
          Map.put(snake(), "duration_seconds", "29"),
          Map.put(snake(), "duration_seconds", "301"),
          Map.put(snake(), "rules_version", "unpublished"),
          Map.put(snake(), "winner", "self")
        ] do
      assert post(owner, @path, %{"game" => "snake-primitive", "settings" => attrs}).status == 422
    end

    assert post(owner, @path, %{"game" => "personalizado", "settings" => snake()}).status == 422

    assert get(owner, @path <> "?game=snake-primitive") |> html_response(200) =~
             ~s(value="100,00")

    assert Repo.aggregate(Room, :count) == 0
  end

  test "retained configured match drains independently, settles original amounts once and attributes real receipts",
       %{conn: conn, owner: owner} do
    alias Juegamuchachon.{GameFixtures, GameRuntime, Settlements, Recovery}
    alias Juegamuchachon.Admin.Inspection
    GameFixtures.runtime_setup()

    assert post(owner, @path, %{
             "game" => "snake-primitive",
             "settings" => %{
               snake()
               | "max_players" => "2",
                 "entry_amount" => "25",
                 "fee_percent" => "15,25",
                 "duration_seconds" => "30"
             }
           }).status == 302

    {:ok, room} = Rooms.open_game_room("snake-primitive")
    {players, match} = start_saved(conn, room)
    assert match.contract["duration_ms"] == 30_000
    assert match.contract["adapter"] == "snake-configured-feedback-v1"
    assert match.contract["contact_version"] == "swept-head-body-v1"

    assert get(hd(players).conn, "/salas/#{room.id}") |> html_response(200) =~
             "Duración: 30 segundos"

    {:ok, socket} =
      Phoenix.ChannelTest.connect(JuegamuchachonWeb.GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(hd(players).conn, :user_token)}}
      )

    {:ok, snapshot, channel} =
      subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    assert snapshot["duration_ms"] == 30_000

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{
                   "seq" => 1,
                   "angle" => 0.0,
                   "boost" => false
                 }),
                 :ok,
                 %{"seq" => 1}

    {:ok, waiting} = Rooms.open_game_room("snake-primitive")
    waiter = funded(conn)
    assert {:ok, _} = reserve(waiter.conn, waiting)

    assert post(owner, "/admin/salas/disponibilidad", %{
             "game" => "snake-primitive",
             "modes" => %{"competition_enabled" => "false", "practice_enabled" => "false"}
           }).status == 302

    assert Repo.get!(Room, waiting.id).status == "cancelled"
    assert Repo.get!(Room, room.id).status == "running"
    assert Repo.get!(Juegamuchachon.Wallets.Wallet, waiter.user.id).reserved_minor == 0
    assert post(owner, @path, %{"game" => "snake-primitive", "settings" => snake()}).status == 302

    assert post(owner, "/admin/salas/mantenimiento", %{
             "game" => "snake-primitive",
             "admission" => %{"competition_enabled" => "false", "practice_enabled" => "false"}
           }).status == 302

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{
                   "seq" => 2,
                   "angle" => 0.1,
                   "boost" => false
                 }),
                 :ok,
                 %{"seq" => 2}

    for _ <- 1..30 do
      GameFixtures.Clock.advance(1000)
      assert {:ok, state} = GameRuntime.advance(match.id)

      if state["elapsed_ms"] == 2000 do
        assert state["rules_version"] == "snake-configured-feedback-rules-v1"
        assert Enum.all?(state["players"], &(&1["deaths"] == 1))
      end
    end

    {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["gross_minor"] == 5000
    assert settled.financial_receipt["fee_minor"] == 762
    assert settled.financial_receipt["pool_minor"] == 4238
    {:ok, result, _} = live(hd(players).conn, "/partidas/#{match.id}/resultado")
    assert has_element?(result, "#adaptive-result-explanation")
    session = Admin.session_id(get_session(owner, :user_token))
    {:ok, stats} = Inspection.game_summary(session, "snake-primitive")

    assert Map.take(stats, [
             :rooms,
             :participations,
             :results,
             :settled,
             :voided,
             :committed_minor,
             :fee_minor,
             :prize_minor,
             :refund_minor
           ]) == %{
             rooms: 2,
             participations: 3,
             results: 1,
             settled: 1,
             voided: 0,
             committed_minor: 5000,
             fee_minor: 762,
             prize_minor: 4238,
             refund_minor: 0
           }

    assert post(owner, "/admin/salas/mantenimiento", %{
             "game" => "snake-primitive",
             "admission" => %{"competition_enabled" => "true", "practice_enabled" => "true"}
           }).status == 302

    assert {:error, :competition_disabled} = Rooms.open_game_room("snake-primitive")
    {:ok, fixture} = Rooms.open_fixture_room()
    {_fixture_players, fixture_match} = start_saved(conn, fixture)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    on_exit(fn -> Application.put_env(:juegamuchachon, :game_recovery_enabled, false) end)
    GameFixtures.restart()
    {:ok, refunded} = Recovery.recover(fixture_match.id)
    assert {:ok, ^refunded} = Recovery.recover(fixture_match.id)
    assert refunded.status == "refunded"
    {:ok, fixture_stats} = Inspection.game_summary(session, "internal-integration")

    assert Map.take(fixture_stats, [
             :settled,
             :voided,
             :committed_minor,
             :fee_minor,
             :prize_minor,
             :refund_minor
           ]) == %{
             settled: 0,
             voided: 1,
             committed_minor: 2000,
             fee_minor: 0,
             prize_minor: 0,
             refund_minor: 2000
           }

    assert {:ok, ^stats} = Inspection.game_summary(session, "snake-primitive")
    assert get(owner, @path <> "?game=snake-primitive") |> html_response(200) =~ "7,62 chapitas"
  end

  test "owner opens the closed aggregate gate and selected game through ordinary forms, then closes all admissions",
       %{owner: owner} do
    Repo.update_all(from(s in Settings, where: s.id == 1),
      set: [competition_enabled: false, practice_enabled: false]
    )

    Repo.delete_all(Juegamuchachon.Rooms.GameSettings)
    assert {:error, :competition_disabled} = Rooms.open_fixture_room()
    body = get(owner, @path <> "?game=snake-primitive") |> html_response(200)
    assert body =~ "Puerta de acceso de la plataforma"
    # Selected edits preserve the platform shutdown gate and the other game's own closed mode.
    assert post(owner, "/admin/salas/disponibilidad", %{
             "game" => "snake-primitive",
             "modes" => %{"competition_enabled" => "true", "practice_enabled" => "true"}
           }).status == 302

    refute Repo.get!(Settings, 1).competition_enabled

    assert post(owner, "/admin/salas/mantenimiento", %{
             "game" => "snake-primitive",
             "admission" => %{"competition_enabled" => "true", "practice_enabled" => "true"}
           }).status == 302

    assert {:ok, snake} = Rooms.open_game_room("snake-primitive")
    assert {:error, :competition_disabled} = Rooms.open_fixture_room()

    assert post(owner, "/admin/salas/mantenimiento", %{
             "game" => "snake-primitive",
             "admission" => %{"competition_enabled" => "false", "practice_enabled" => "false"}
           }).status == 302

    assert Repo.get!(Room, snake.id).status == "cancelled"
    assert {:error, :competition_disabled} = Rooms.open_game_room("snake-primitive")
    refute Juegamuchachon.Rooms.availability("snake-primitive").practice_enabled
    refute Juegamuchachon.Rooms.GameSettings.get("internal-integration").competition_enabled
  end

  test "master maintenance forms preserve owner, fresh MFA and exact-field guards", %{
    conn: conn,
    owner: owner,
    owner_user: user
  } do
    path = "/admin/salas/mantenimiento"

    params = %{
      "game" => "snake-primitive",
      "admission" => %{"competition_enabled" => "false", "practice_enabled" => "false"}
    }

    gate = Repo.get!(Settings, 1)
    assert post(conn, path, params) |> redirected_to() == "/users/log-in"
    assert post(log_in_user(conn, user_fixture()), path, params).status == 403
    assert post(owner, path, Map.put(params, "winner", "self")).status == 422
    assert post(owner, path, Map.put(params, "game", "personalizado")).status == 422
    assert Repo.get!(Settings, 1) == gate

    Repo.update_all(from(u in Juegamuchachon.Accounts.User, where: u.id == ^user.id),
      set: [role: :player]
    )

    assert post(owner, path, params).status == 403
    assert Repo.get!(Settings, 1) == gate
  end

  test "lower operator capacity remains the aggregate bound across both game allocations", %{
    owner: owner
  } do
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 1)
    on_exit(fn -> Application.delete_env(:juegamuchachon, :rooms_capacity_limit) end)
    # Simulate offers admitted under the previously authorized ceiling.
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 2)
    {:ok, _} = Rooms.open_game_room("snake-primitive")
    {:ok, _} = Rooms.open_fixture_room()
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 1)

    assert post(owner, @path, %{
             "game" => "snake-primitive",
             "settings" => %{snake() | "max_active_rooms" => "1"}
           }).status == 302

    assert Repo.aggregate(from(r in Room, where: r.status == "waiting"), :count) == 1
    assert Rooms.availability().max_active_rooms == 1
  end

  defp funded(conn) do
    user = user_fixture()
    conn = log_in_user(conn, user)

    assert post(conn, "/saldo/recargas", %{
             "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "1000"}
           }).status == 302

    %{conn: conn, user: user}
  end

  defp reserve(conn, %Room{game_key: "snake-primitive"} = room),
    do:
      Juegamuchachon.GameFixtures.reserve_saved_snake(conn, room.id, %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
      })

  defp reserve(conn, room) do
    response =
      post(conn, "/salas/#{room.id}/entrar", %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
      })

    assert response.status == 302
    {:ok, response}
  end

  defp start_saved(conn, room) do
    players = for _ <- 1..2, do: funded(conn)
    for p <- players, do: assert({:ok, _} = reserve(p.conn, room))
    [first, second] = players

    {:ok, view, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
        "/salas/#{room.id}"
      )

    {:ok, _} = Rooms.connect(get_session(second.conn, :user_token), room.id)
    render(view)
    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    GenServer.stop(view.pid, :normal)
    {players, Repo.get!(Rooms.Match, match.id)}
  end

  defp snake,
    do: %{
      "max_active_rooms" => "2",
      "min_players" => "2",
      "max_players" => "6",
      "entry_amount" => "200",
      "fee_percent" => "20",
      "duration_seconds" => "60",
      "fee_version" => "snake-adaptive-fee-v1",
      "rules_version" => "snake-configured-feedback-rules-v1"
    }
end
