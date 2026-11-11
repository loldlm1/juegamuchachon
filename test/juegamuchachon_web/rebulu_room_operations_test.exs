defmodule JuegamuchachonWeb.RebuluRoomOperationsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures

  alias Juegamuchachon.{
    Accounts,
    Admin,
    GameRuntime,
    Games,
    RebuluFixtures,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{GameSettings, Match, Participation, Room, Settings}

  setup do
    RebuluFixtures.setup()
    old = Application.fetch_env(:juegamuchachon, :rooms_capacity_limit)
    Application.delete_env(:juegamuchachon, :rooms_capacity_limit)

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :rooms_capacity_limit, value)
        :error -> Application.delete_env(:juegamuchachon, :rooms_capacity_limit)
      end
    end)

    :ok
  end

  defp actor do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"operation_id" => Ecto.UUID.generate(), "amount" => "1000"})

    token = Accounts.generate_user_session_token(user)
    {:ok, identity} = Games.authenticate(token)
    %{user: user, scope: scope, token: token, identity: identity}
  end

  defp join(a, room),
    do:
      Rooms.join(a.scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

  defp attach(a, room) do
    {:ok, data} = Rooms.connect(a.token, room.id)
    data.connection.id
  end

  defp ready(a, id), do: Rooms.ready(a.token, id, %{"ready" => "true"})
  defp wallet(a), do: Repo.get!(Wallets.Wallet, a.user.id)

  defp active_count,
    do: Repo.aggregate(from(r in Room, where: r.status in ["waiting", "running"]), :count)

  defp advance_connected(room, ms) do
    for _ <- 1..div(ms, 10_000) do
      RebuluFixtures.Clock.advance(10_000)

      for c <-
            Repo.all(
              from c in Rooms.Connection,
                join: p in Participation,
                on: c.participation_id == p.id,
                where: p.room_id == ^room.id,
                select: c
            ) do
        Repo.update!(
          Ecto.Changeset.change(c,
            expires_at: DateTime.add(RebuluFixtures.Clock.utc_now(), 30, :second)
          )
        )
      end
    end
  end

  test "new defaults are six seats, independent two per game and aggregate four" do
    assert %Settings{max_active_rooms: 4, max_players: 6} = %Settings{}
    assert Admin.RoomSettings.capacity_limit() == 4
    assert GameSettings.get("rebulu").max_active_rooms == 2
    assert GameSettings.get("internal-integration").max_active_rooms == 2
    refute Settings.future_changeset(%Settings{}, %{max_players: 7}).valid?
    refute GameSettings.changeset(GameSettings.get("snake-primitive"), %{max_players: 7}).valid?
    assert Settings.changeset(%Settings{}, %{max_players: 12}).valid?
  end

  test "bounded explicit Rebulú replenishment creates only two offers and never private or future games" do
    assert {:ok, offers} = Rooms.replenish_offers()
    assert length(offers) == 2
    assert Enum.all?(offers, &(&1.game_key == "rebulu" and &1.max_players == 6))
    assert active_count() == 2
    assert {:ok, []} = Rooms.replenish_offers()
    assert {:ok, _} = Rooms.cancel_fixture_room(hd(offers).id)
    assert {:ok, [replacement]} = Rooms.replenish_offers()
    assert replacement.id not in Enum.map(offers, & &1.id)
    Application.put_env(:juegamuchachon, :rebulu_enabled, false)
    assert {:ok, []} = Rooms.replenish_offers()
    assert active_count() == 2
  end

  test "private fixture and retired Snake flags alone never replenish public offers" do
    Application.put_env(:juegamuchachon, :rebulu_enabled, false)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    assert {:ok, []} = Rooms.replenish_offers()
    assert active_count() == 0
  end

  test "six reservations reject seventh; duplicate tabs count one; only six connected auto-start" do
    actors = for _ <- 1..7, do: actor()
    assert {:ok, room} = Rooms.open_game_room("rebulu")
    for a <- Enum.take(actors, 6), do: assert({:ok, _} = join(a, room))
    assert {:error, :room_full} = join(List.last(actors), room)
    assert Repo.get!(Room, room.id).status == "waiting"
    [first | rest] = Enum.take(actors, 6)
    _one = attach(first, room)
    _two = attach(first, room)
    assert Repo.get!(Room, room.id).countdown_deadline == nil
    for a <- rest, do: attach(a, room)
    match = Repo.get_by!(Match, room_id: room.id)
    assert length(Games.roster(match.id)) == 6
    assert Repo.get!(Room, room.id).status == "running"
    assert {:error, _} = join(List.last(actors), room)
    for a <- Enum.take(actors, 6), do: assert(wallet(a).reserved_minor == 0)

    assert Repo.aggregate(from(o in Wallets.Operation, where: o.kind == "room_commit"), :count) ==
             6

    assert {:ok, other} = Rooms.open_game_room("rebulu")
    assert {:error, :already_participating} = join(first, other)
  end

  for n <- 2..5 do
    test "actual #{n}-player connected roster shares a nonextending sixty-second deadline" do
      actors = for _ <- 1..unquote(n), do: actor()
      {:ok, room} = Rooms.open_game_room("rebulu")
      for a <- actors, do: assert({:ok, _} = join(a, room))
      [a, b | rest] = actors
      ca = attach(a, room)
      assert Repo.get!(Room, room.id).countdown_deadline == nil
      attach(b, room)
      deadline = Repo.get!(Room, room.id).countdown_deadline
      assert DateTime.diff(deadline, RebuluFixtures.Clock.utc_now()) == 60
      RebuluFixtures.Clock.advance(10_000)
      for p <- rest, do: attach(p, room)
      assert {:ok, _} = ready(a, ca)
      assert Repo.get!(Room, room.id).countdown_deadline == deadline
      advance_connected(room, 50_000)
      assert {:ok, _} = Rooms.tick(room.id)
      match = Repo.get_by!(Match, room_id: room.id)
      assert Games.roster(match.id) == Enum.sort(Enum.map(actors, & &1.user.id))
      for p <- actors, do: assert(wallet(p).reserved_minor == 0)
    end
  end

  test "below two clears countdown, returning starts fresh, pending reservation blocks readiness but not deadline" do
    [a, b, pending] = for _ <- 1..3, do: actor()
    {:ok, room} = Rooms.open_game_room("rebulu")
    for p <- [a, b, pending], do: assert({:ok, _} = join(p, room))
    ca = attach(a, room)
    cb = attach(b, room)
    original = Repo.get!(Room, room.id).countdown_deadline
    assert {:ok, _} = ready(a, ca)
    assert {:ok, _} = ready(b, cb)
    assert Repo.get!(Room, room.id).status == "waiting"
    RebuluFixtures.Clock.advance(10_000)
    assert {:ok, _} = Rooms.disconnect(cb)
    assert Repo.get!(Room, room.id).countdown_deadline == nil
    assert wallet(b).reserved_minor == 0
    assert {:ok, _} = join(b, room)
    attach(b, room)
    fresh = Repo.get!(Room, room.id).countdown_deadline
    assert DateTime.diff(fresh, original) == 10
    advance_connected(room, 60_000)
    assert {:ok, _} = Rooms.tick(room.id)
    match = Repo.get_by!(Match, room_id: room.id)
    assert Games.roster(match.id) == Enum.sort([a.user.id, b.user.id])
    assert wallet(pending).available_minor == 100_000
    assert wallet(pending).reserved_minor == 0
    assert Repo.get_by!(Participation, user_id: pending.user.id).status == "left"
    # Started disconnection never refunds or removes a frozen participant.
    assert {:ok, _} = Rooms.disconnect(ca)
    assert Games.roster(match.id) == Enum.sort([a.user.id, b.user.id])
    assert wallet(a).available_minor == 90_000
  end

  defp terms(count \\ "2", entry \\ "100", fee \\ "15") do
    %{
      "max_active_rooms" => count,
      "min_players" => "2",
      "max_players" => "6",
      "entry_amount" => entry,
      "fee_percent" => fee,
      "fee_version" => "rebulu-adaptive-fee-v1",
      "rules_version" => "rebulu-source-batches-fifo-v1"
    }
  end

  test "administrator sees and validates independent aggregate and operator boundaries", %{
    conn: conn
  } do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    page = get(owner.conn, "/admin/salas/configuracion?game=rebulu") |> html_response(200)
    doc = LazyHTML.from_document(page)
    assert LazyHTML.query(doc, "#aggregate-room-count") |> LazyHTML.attribute("value") == ["4"]
    assert LazyHTML.query(doc, "#maximum-players") |> LazyHTML.attribute("max") == ["6"]

    assert {:error, %Ecto.Changeset{}} =
             Admin.RoomSettings.update(owner.session, terms("3"), "rebulu")

    assert {:error, %Ecto.Changeset{}} =
             Admin.RoomSettings.update(owner.session, terms("5"), "rebulu")

    assert {:error, %Ecto.Changeset{}} =
             Admin.RoomSettings.update_admission(
               owner.session,
               %{
                 "competition_enabled" => "true",
                 "practice_enabled" => "true",
                 "max_active_rooms" => "2"
               }
             )

    assert {:error, %Ecto.Changeset{}} =
             Admin.RoomSettings.update_admission(
               owner.session,
               %{
                 "competition_enabled" => "true",
                 "practice_enabled" => "true",
                 "max_active_rooms" => "5"
               }
             )

    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 6)

    response =
      post(owner.conn, "/admin/salas/mantenimiento", %{
        "game" => "rebulu",
        "admission" => %{
          "competition_enabled" => "true",
          "practice_enabled" => "true",
          "max_active_rooms" => "5"
        }
      })

    assert response.status == 302
    assert {:ok, _} = Admin.RoomSettings.update(owner.session, terms("3"), "rebulu")
    assert {:ok, rooms} = Rooms.replenish_offers()
    assert length(rooms) == 3 and Enum.all?(rooms, &(&1.max_players == 6))

    assert {:error, _} =
             Admin.RoomSettings.update_admission(
               nil,
               %{
                 "competition_enabled" => "false",
                 "practice_enabled" => "false",
                 "max_active_rooms" => "1"
               }
             )

    assert Repo.get!(Settings, 1).max_active_rooms == 5
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 2)

    conflict =
      get(owner.conn, "/admin/salas/configuracion?game=rebulu")
      |> html_response(200)
      |> LazyHTML.from_document()

    assert LazyHTML.query(conflict, "#capacity-conflict") |> LazyHTML.text() =~ "5"
    assert Repo.get!(Settings, 1).max_active_rooms == 5
    assert GameSettings.get("rebulu").max_active_rooms == 3
    bad = terms() |> Map.put("max_players", "7")
    assert {:error, %Ecto.Changeset{}} = Admin.RoomSettings.update(owner.session, bad, "rebulu")

    assert {:error, :invalid_request} =
             Admin.RoomSettings.update_admission(owner.session, %{
               "max_active_rooms" => "5",
               "score" => "100"
             })
  end

  test "compatible waiting offers keep terms; genuinely incompatible saved waiting offers cancel and release",
       %{conn: conn} do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    {:ok, old} = Rooms.open_game_room("rebulu")
    a = actor()
    assert {:ok, _} = join(a, old)

    assert {:ok, _} =
             Admin.RoomSettings.update(owner.session, terms("2", "101", "15.55"), "rebulu")

    assert Repo.get!(Room, old.id) == old
    assert {:ok, [fresh]} = Rooms.replenish_offers()
    assert fresh.entry_minor == 10_100 and fresh.fee_basis_points == 1555
    # A saved old twelve-seat fixture is legitimate historical data, not a new ordinary offer.
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    {:ok, _} = Rooms.configure_legacy_fixture(%{"max_players" => 12})
    {:ok, legacy} = Rooms.open_legacy_fixture_room()
    assert {:ok, _} = join(actor(), legacy)
    assert {:ok, []} = Rooms.replenish_offers()
    assert Repo.get!(Room, legacy.id).status == "cancelled"
    assert Repo.get_by!(Participation, room_id: legacy.id).status == "cancelled"
    assert Repo.get!(Room, legacy.id).max_players == 12
    assert wallet(a).reserved_minor == 10_000
  end

  test "capability/runtime/modes and global draining prevent replacements while all games count occupancy",
       %{conn: conn} do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    boot = GameRuntime.boot_id()
    :persistent_term.erase({GameRuntime, :boot})
    assert {:ok, []} = Rooms.replenish_offers()
    :persistent_term.put({GameRuntime, :boot}, boot)

    assert {:ok, _} =
             Admin.RoomSettings.update_modes(
               owner.session,
               %{"competition_enabled" => "false", "practice_enabled" => "true"},
               "rebulu"
             )

    assert {:ok, []} = Rooms.replenish_offers()

    assert {:ok, _} =
             Admin.RoomSettings.update_modes(
               owner.session,
               %{"competition_enabled" => "true", "practice_enabled" => "true"},
               "rebulu"
             )

    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    {:ok, _} = Rooms.configure_fixture(%{"max_active_rooms" => 4, "max_players" => 2})

    fixture =
      for _ <- 1..4 do
        {:ok, room} = Rooms.open_fixture_room()
        room
      end

    assert {:ok, []} = Rooms.replenish_offers()
    assert active_count() == 4
    for r <- fixture, do: Repo.update!(Ecto.Changeset.change(r, status: "running"))

    Repo.update_all(from(g in GameSettings, where: g.game_key == "internal-integration"),
      set: [max_active_rooms: 1]
    )

    Repo.update!(Ecto.Changeset.change(List.last(fixture), status: "finished"))
    assert active_count() == 3
    assert Rooms.availability().draining
    assert {:ok, []} = Rooms.replenish_offers()

    assert {:ok, _} =
             Admin.RoomSettings.update_admission(owner.session, %{
               "competition_enabled" => "false",
               "practice_enabled" => "true"
             })

    assert {:ok, []} = Rooms.replenish_offers()
  end

  @prizes %{
    2 => [12_000, 5000],
    3 => [12_100, 8600, 4800],
    4 => [12_200, 9800, 7500, 4500],
    5 => [12_300, 10_300, 8900, 6700, 4300],
    6 => [12_400, 10_900, 9600, 8100, 6000, 4000]
  }

  defp start_roster(actors, room) do
    for a <- actors, do: assert({:ok, _} = join(a, room))
    connections = for a <- actors, do: {a, attach(a, room)}

    if length(actors) < 6,
      do: Enum.each(connections, fn {a, c} -> assert({:ok, _} = ready(a, c)) end)

    Repo.get_by!(Match, room_id: room.id)
  end

  defp legal_action(board) do
    alias Juegamuchachon.Games.Rebulu.Rules

    pair =
      Enum.find_value(for(r <- 0..8, c <- 0..6, do: {r, c}), fn {r, c} = a ->
        Enum.find_value([{r + 1, c}, {r, c + 1}], fn b ->
          if Rules.legal_swap?(board, a, b), do: {a, b}
        end)
      end)

    {{ar, ac}, {br, bc}} = pair

    %{
      "kind" => "swap",
      "from" => %{"row" => ar, "column" => ac},
      "to" => %{"row" => br, "column" => bc}
    }
  end

  defp exceed(a, match, previous, seq \\ 1) do
    {:ok, state} = GameRuntime.view(a.identity, match.id)

    if state["score"] > previous do
      state["score"]
    else
      assert seq <= 60
      RebuluFixtures.Clock.advance(1000)

      assert {:ok, _} =
               GameRuntime.input(a.identity, match.id, %{
                 "seq" => seq,
                 "action" => legal_action(state["board"])
               })

      exceed(a, match, previous, seq + 1)
    end
  end

  for n <- 2..6 do
    test "real #{n}-player distinct-score roster settles its exact adaptive pot once and then replenishes" do
      actors = for _ <- 1..unquote(n), do: actor()
      {:ok, room} = Rooms.open_game_room("rebulu")
      match = start_roster(actors, room)
      # Scores are earned by authorized legal actions on each actual private
      # server board. Neither outcomes nor points are injected by the client.
      Enum.reduce(actors, 0, fn a, previous -> exceed(a, match, previous) end)
      assert {:ok, [_]} = Rooms.replenish_offers()
      assert active_count() == 2
      saved_contract = match.contract
      RebuluFixtures.Clock.advance(180_000)
      assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
      assert Repo.get!(Room, room.id).status == "running"
      assert {:ok, []} = Rooms.replenish_offers()
      assert {:ok, final} = Settlements.settle(match.id)
      assert final.contract == saved_contract
      receipt = final.financial_receipt
      assert receipt["gross_minor"] == unquote(n) * 10_000
      assert receipt["fee_minor"] == unquote(n) * 1500
      assert receipt["pool_minor"] == unquote(n) * 8500

      ranked_ids =
        final.outcome["players"] |> Enum.sort_by(& &1["rank"]) |> Enum.map(& &1["user_id"])

      rows = for id <- ranked_ids, do: Enum.find(receipt["players"], &(&1["user_id"] == id))
      assert Enum.map(rows, & &1["prize_minor"]) == @prizes[unquote(n)]
      assert Enum.map(rows, & &1["net_minor"]) == Enum.map(@prizes[unquote(n)], &(&1 - 10_000))
      assert Enum.sum(Enum.map(rows, & &1["house_fee_minor"])) == unquote(n) * 1500

      for a <- actors do
        row = Enum.find(rows, &(&1["user_id"] == a.user.id))
        assert wallet(a).available_minor == 100_000 + row["net_minor"]
        assert wallet(a).reserved_minor == 0 and wallet(a).incoming_capacity_minor == 0
      end

      assert {:ok, replay} = Settlements.settle(match.id)
      assert replay.financial_receipt == receipt

      assert Repo.aggregate(
               from(o in Wallets.Operation, where: o.kind == "match_settlement"),
               :count
             ) == unquote(n)

      assert {:ok, [new]} = Rooms.replenish_offers()
      assert new.id != room.id
      assert {:ok, []} = Rooms.replenish_offers()
    end

    test "real #{n}-player all-zero tie splits the saved pool without changing exact signed losses" do
      actors = for _ <- 1..unquote(n), do: actor()
      {:ok, room} = Rooms.open_game_room("rebulu")
      match = start_roster(actors, room)
      RebuluFixtures.Clock.advance(180_000)
      assert {:ok, _} = GameRuntime.advance(match.id)
      assert {:ok, final} = Settlements.settle(match.id)
      assert Enum.all?(final.outcome["players"], &(&1["rank"] == 1 and &1["score"] == 0))

      assert Enum.all?(
               final.financial_receipt["players"],
               &(&1["prize_minor"] == 8500 and &1["net_minor"] == -1500)
             )
    end
  end

  test "fractional saved three-player tie retains residual cents and ignores later future-term edits",
       %{conn: conn} do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)

    assert {:ok, _} =
             Admin.RoomSettings.update(owner.session, terms("2", "101", "15.55"), "rebulu")

    actors = for _ <- 1..3, do: actor()
    {:ok, old} = Rooms.open_game_room("rebulu")
    assert {:ok, _} = Admin.RoomSettings.update(owner.session, terms("2", "200", "20"), "rebulu")
    assert Repo.get!(Room, old.id) == old
    match = start_roster(actors, old)
    assert match.contract["entry_minor"] == 10_100 and match.contract["fee_basis_points"] == 1555
    assert {:ok, [new]} = Rooms.replenish_offers()
    assert new.entry_minor == 20_000 and new.fee_basis_points == 2000
    RebuluFixtures.Clock.advance(180_000)
    assert {:ok, _} = GameRuntime.advance(match.id)
    assert {:ok, final} = Settlements.settle(match.id)
    receipt = final.financial_receipt

    assert {receipt["gross_minor"], receipt["fee_minor"], receipt["pool_minor"]} ==
             {30_300, 4711, 25_589}

    rows = Enum.sort_by(receipt["players"], & &1["user_id"])
    assert Enum.map(rows, & &1["prize_minor"]) == [8530, 8530, 8529]
    assert Enum.map(rows, & &1["net_minor"]) == [-1570, -1570, -1571]
    assert Repo.get!(Room, old.id).entry_minor == 10_100
  end

  test "malformed blank counts reject without arithmetic errors or writes", %{conn: conn} do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 6)

    assert {:ok, _} =
             Admin.RoomSettings.update_admission(
               owner.session,
               %{
                 "competition_enabled" => "true",
                 "practice_enabled" => "true",
                 "max_active_rooms" => "5"
               }
             )

    assert {:ok, _} = Admin.RoomSettings.update(owner.session, terms("3"), "rebulu")
    assert {:ok, offers} = Rooms.replenish_offers()
    a = actor()
    assert {:ok, _} = join(a, hd(offers))
    before = GameSettings.get("rebulu")
    held = wallet(a)
    saved_offers = Repo.all(from r in Room, order_by: r.id)

    for value <- ["", " ", "\t", "bad", "0", "101"] do
      assert {:error, %Ecto.Changeset{}} =
               Admin.RoomSettings.update(owner.session, terms(value), "rebulu")

      assert {:error, %Ecto.Changeset{}} =
               Admin.RoomSettings.update_admission(
                 owner.session,
                 %{
                   "competition_enabled" => "true",
                   "practice_enabled" => "true",
                   "max_active_rooms" => value
                 }
               )

      assert GameSettings.get("rebulu") == before
      assert Repo.get!(Settings, 1).max_active_rooms == 5
      assert Repo.all(from r in Room, order_by: r.id) == saved_offers
      assert wallet(a) == held
    end

    assert {:error, :invalid_request} = Admin.RoomSettings.update_admission(owner.session, nil)

    assert {:error, :invalid_request} =
             Admin.RoomSettings.update_admission(
               owner.session,
               %{
                 "competition_enabled" => "true",
                 "practice_enabled" => "true",
                 "max_active_rooms" => ["3"]
               }
             )
  end

  test "cancelling empty surplus waiting offers still notifies mounted lobbies after commit", %{
    conn: conn
  } do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 6)

    assert {:ok, _} =
             Admin.RoomSettings.update_admission(owner.session, %{
               "competition_enabled" => "true",
               "practice_enabled" => "true",
               "max_active_rooms" => "6"
             })

    assert {:ok, _} = Admin.RoomSettings.update(owner.session, terms("4"), "rebulu")
    assert {:ok, rooms} = Rooms.replenish_offers()
    assert length(rooms) == 4
    :ok = Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "rooms:integration")
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 2)
    assert {:ok, []} = Rooms.replenish_offers()
    assert active_count() == 2
    assert Repo.aggregate(from(r in Room, where: r.status == "cancelled"), :count) == 2
    assert_receive :rooms_updated
    # An unchanged subsequent poll sends no periodic redraw broadcast.
    assert {:ok, []} = Rooms.replenish_offers()
    refute_receive :rooms_updated
  end

  test "ordinary Snake offers stay six-seat while existing private operator context retains legacy twelve" do
    keys = [:benchmark_fixture_enabled, :payment_adapter, Juegamuchachon.Mailer, :environment]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)

    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        settings = GameSettings.ensure!("snake-primitive", gate)
        {:ok, Repo.update!(Ecto.Changeset.change(settings, max_players: 12))}
      end)

    assert {:error, :incompatible_offer} = Rooms.open_game_room("snake-primitive")
    Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true)
    assert {:error, :incompatible_offer} = Rooms.open_game_room("snake-primitive")
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    assert {:ok, saved} = Rooms.open_game_room("snake-primitive")
    assert saved.max_players == 12
    assert {:ok, _} = Games.Contracts.freeze(saved)
    Application.put_env(:juegamuchachon, Juegamuchachon.Mailer, adapter: Swoosh.Adapters.SMTP)
    assert {:error, :incompatible_offer} = Rooms.open_game_room("snake-primitive")
    Application.put_env(:juegamuchachon, Juegamuchachon.Mailer, adapter: Swoosh.Adapters.Test)
    Application.put_env(:juegamuchachon, :payment_adapter, __MODULE__)
    assert {:error, :incompatible_offer} = Rooms.open_game_room("snake-primitive")
    Application.put_env(:juegamuchachon, :payment_adapter, Juegamuchachon.Payments.Mock)
    Application.put_env(:juegamuchachon, :environment, :production)
    assert {:error, :preview_disabled} = Rooms.open_game_room("snake-primitive")
  end
end
