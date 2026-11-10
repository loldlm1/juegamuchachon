defmodule JuegamuchachonWeb.BolasPlatformTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures

  alias Juegamuchachon.{
    Accounts,
    Admin,
    Catalog,
    GameRuntime,
    Games,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{GameSettings, Match, Participation, Room, Settings}

  setup context do
    if context[:manual_recovery] do
      :ok = :sys.suspend(Juegamuchachon.Recovery.Worker)

      on_exit(fn ->
        :sys.resume(Juegamuchachon.Recovery.Worker)
        :sys.get_state(Juegamuchachon.Recovery.Worker)
      end)
    end

    Juegamuchachon.BolasFixtures.setup()
    old = Application.fetch_env(:juegamuchachon, :rooms_capacity_limit)
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 4)

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :rooms_capacity_limit, value)
        :error -> Application.delete_env(:juegamuchachon, :rooms_capacity_limit)
      end
    end)

    :ok
  end

  defp terms(count) do
    %{
      "max_active_rooms" => count,
      "min_players" => "2",
      "max_players" => "6",
      "entry_amount" => "100",
      "fee_percent" => "15",
      "fee_version" => "rebulu-adaptive-fee-v1",
      "rules_version" => "rebulu-source-batches-fifo-v1"
    }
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

  defp wallet(a), do: Repo.get!(Wallets.Wallet, a.user.id)

  test "registered Bolas owns two real public allocations alongside Rebulú" do
    assert GameSettings.public_keys() == ["rebulu", "que-bolas"]
    assert GameSettings.supported?("que-bolas")
    assert GameSettings.title("que-bolas") == "¡Qué Bolas!"
    settings = GameSettings.get("que-bolas")
    assert settings.max_active_rooms == 2
    assert settings.max_players == 6
    assert settings.entry_minor == 10_000
    assert settings.fee_basis_points == 1500
    assert settings.duration_seconds == 180
    assert settings.rules_version == "bolas-source-logical-drop-groups-finite-pressure-v1"
    assert settings.fee_version == "bolas-adaptive-fee-v1"
    assert GameSettings.changeset(settings, %{}).valid?
    refute GameSettings.changeset(settings, %{max_players: 7}).valid?
    refute GameSettings.changeset(settings, %{duration_seconds: 179}).valid?
    assert {:ok, "que-bolas"} = Games.Integration.catalog_key(Catalog.que_bolas())

    assert Admin.RoomSettings.capacity_status(%Settings{}) ==
             %{allocated: 4, aggregate: 4, operator: 4, conflict: false}
  end

  test "Rebulú three plus Bolas two requires both aggregate and operator five", %{conn: conn} do
    owner = Juegamuchachon.AdminFixtures.mfa_owner(conn)

    assert {:error, %Ecto.Changeset{}} =
             Admin.RoomSettings.update(owner.session, terms("3"), "rebulu")

    assert GameSettings.get("rebulu").max_active_rooms == 2
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 5)

    assert {:ok, gate} =
             Admin.RoomSettings.update_admission(owner.session, %{
               "max_active_rooms" => "5",
               "competition_enabled" => "true",
               "practice_enabled" => "true"
             })

    assert gate.max_active_rooms == 5
    assert {:ok, _} = Admin.RoomSettings.update(owner.session, terms("3"), "rebulu")

    assert Admin.RoomSettings.capacity_status(gate) == %{
             allocated: 5,
             aggregate: 5,
             operator: 5,
             conflict: false
           }

    assert {:error, %Ecto.Changeset{}} =
             Admin.RoomSettings.update_admission(owner.session, %{
               "max_active_rooms" => "4",
               "competition_enabled" => "true",
               "practice_enabled" => "true"
             })

    assert Repo.get!(Settings, 1).max_active_rooms == 5
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 4)
    assert Admin.RoomSettings.capacity_status(gate).conflict
    assert GameSettings.get("rebulu").max_active_rooms == 3
    assert GameSettings.get("que-bolas").max_active_rooms == 2
    # Preserved explicit policies are reported, not rewritten or auto-expanded.
    Repo.update!(Ecto.Changeset.change(GameSettings.get("rebulu"), max_active_rooms: 2))

    assert {:error, %Ecto.Changeset{}} =
             Admin.RoomSettings.update(owner.session, terms("3"), "rebulu")

    assert GameSettings.get("rebulu").max_active_rooms == 2
    assert Admin.RoomSettings.capacity_limit() == 4
  end

  test "Bolas alone replenishes only its two immutable offers and obeys its capability" do
    assert Games.Integration.enabled?("que-bolas")
    refute Games.Integration.enabled?("rebulu")
    assert Catalog.available?(Catalog.que_bolas(), :competition)
    assert {:ok, offers} = Rooms.replenish_offers()
    assert length(offers) == 2

    assert Enum.all?(
             offers,
             &(&1.game_key == "que-bolas" and &1.game_release == "0.1.0" and
                 &1.duration_seconds == 180)
           )

    assert {:ok, []} = Rooms.replenish_offers()
    assert {:ok, _} = Rooms.cancel_fixture_room(hd(offers).id)
    assert {:ok, [replacement]} = Rooms.replenish_offers()
    assert replacement.id not in Enum.map(offers, & &1.id)
    Application.put_env(:juegamuchachon, :bolas_enabled, false)
    refute Catalog.available?(Catalog.que_bolas(), :competition)
    assert {:ok, []} = Rooms.replenish_offers()
  end

  @tag :manual_recovery
  test "connected-only Bolas deadline releases pending reservations and interruption refunds once" do
    [a, b, pending] = for _ <- 1..3, do: actor()
    {:ok, room} = Rooms.open_game_room("que-bolas")
    for p <- [a, b, pending], do: assert({:ok, _} = join(p, room))
    ca = attach(a, room)
    cb = attach(b, room)
    assert {:ok, _} = Rooms.ready(a.token, ca, %{"ready" => "true"})
    assert {:ok, _} = Rooms.ready(b.token, cb, %{"ready" => "true"})
    assert Repo.get!(Room, room.id).status == "waiting"

    assert DateTime.diff(
             Repo.get!(Room, room.id).countdown_deadline,
             Juegamuchachon.BolasFixtures.Clock.utc_now()
           ) == 60

    for _ <- 1..6 do
      Juegamuchachon.BolasFixtures.Clock.advance(10_000)

      for c <- Repo.all(from c in Rooms.Connection, where: c.id in ^[ca, cb]) do
        Repo.update!(
          Ecto.Changeset.change(c,
            expires_at: DateTime.add(Juegamuchachon.BolasFixtures.Clock.utc_now(), 30, :second)
          )
        )
      end
    end

    assert {:ok, _} = Rooms.tick(room.id)
    match = Repo.get_by!(Match, room_id: room.id)
    assert Games.roster(match.id) == Enum.sort([a.user.id, b.user.id])
    assert match.contract["adapter"] == "bolas-authoritative-v1"
    assert wallet(pending).available_minor == 100_000
    assert wallet(pending).reserved_minor == 0

    assert Repo.get_by!(Participation, room_id: room.id, user_id: pending.user.id).status ==
             "left"

    assert wallet(a).available_minor == 90_000
    assert wallet(b).available_minor == 90_000
    assert {:ok, other} = Rooms.open_game_room("que-bolas")
    assert {:error, :already_participating} = join(a, other)
    assert {:error, :room_unavailable} = join(pending, room)
    pid = GameRuntime.pid(match.id)
    assert is_pid(pid)
    Process.exit(pid, :kill)

    assert Enum.reduce_while(1..100, false, fn _, _ ->
             if Repo.get!(Match, match.id).status == "interrupted",
               do: {:halt, true},
               else:
                 (
                   Process.sleep(10)
                   {:cont, false}
                 )
           end)

    assert {:ok, refunded} = Juegamuchachon.Recovery.recover(match.id)
    assert refunded.status == "refunded"
    assert refunded.financial_receipt["game_key"] == "que-bolas"
    assert refunded.financial_receipt["game_release"] == "0.1.0"
    assert refunded.financial_receipt["fee_minor"] == 0
    assert refunded.financial_receipt["refund_minor"] == 20_000

    assert {:ok, %{"status" => "refunded"} = refunded_wire} =
             GameRuntime.view(a.identity, match.id)

    assert Map.keys(refunded_wire) == ["status"]
    assert wallet(a).available_minor == 100_000
    assert wallet(b).available_minor == 100_000
    assert {:ok, _} = Juegamuchachon.Recovery.recover(match.id)

    assert Repo.aggregate(from(o in Wallets.Operation, where: o.kind == "match_refund"), :count) ==
             2

    assert Repo.aggregate(
             from(o in Wallets.Operation, where: o.kind == "match_settlement"),
             :count
           ) ==
             0

    Application.put_env(:juegamuchachon, :bolas_enabled, false)
    assert {:ok, result} = Settlements.Standings.read(a.token, match.id)
    assert result.finality == :refunded
  end

  @tag :manual_recovery
  test "actual Bolas deadline saves independent result and exact once tied settlement survives disabled readers" do
    [a, b] = for _ <- 1..2, do: actor()
    {:ok, room} = Rooms.open_game_room("que-bolas")
    for p <- [a, b], do: assert({:ok, _} = join(p, room))
    ca = attach(a, room)
    cb = attach(b, room)
    assert {:ok, _} = Rooms.ready(a.token, ca, %{"ready" => "true"})
    assert {:ok, _} = Rooms.ready(b.token, cb, %{"ready" => "true"})
    match = Repo.get_by!(Match, room_id: room.id)
    assert {:ok, Juegamuchachon.Games.BolasProfile} = Games.Integration.profile(room)

    assert {:ok, Juegamuchachon.Games.BolasProfile} =
             Games.Integration.contract_profile(match.contract)

    assert {:ok, Juegamuchachon.Games.Bolas} = Games.Integration.adapter(match.contract)
    refute Games.Contracts.valid?(Map.put(match.contract, "game_release", "unsupported"), room)
    Juegamuchachon.BolasFixtures.Clock.advance(180_000)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
    saved = Repo.get!(Match, match.id)
    assert saved.outcome_saved_at
    assert saved.outcome["rules_version"] == "bolas-source-logical-drop-groups-finite-pressure-v1"
    assert saved.outcome["payout_version"] == "bolas-adaptive-v1"
    assert Enum.map(saved.outcome["players"], & &1["score"]) == [0, 0]
    assert {:ok, settled} = Settlements.settle(match.id)
    assert settled.status == "settled"
    assert settled.financial_receipt["game_key"] == "que-bolas"
    assert settled.financial_receipt["game_release"] == "0.1.0"
    assert settled.financial_receipt["gross_minor"] == 20_000
    assert settled.financial_receipt["fee_minor"] == 3000
    assert settled.financial_receipt["pool_minor"] == 17_000

    for p <- [a, b] do
      assert wallet(p).available_minor == 98_500
      participation = Repo.get_by!(Participation, match_id: match.id, user_id: p.user.id)
      assert participation.prize_minor == 8500
      assert participation.net_minor == -1500
    end

    assert {:ok, _} = Settlements.settle(match.id)
    assert {:ok, _} = Juegamuchachon.Recovery.recover(match.id)

    assert Repo.aggregate(
             from(o in Wallets.Operation, where: o.kind == "match_settlement"),
             :count
           ) ==
             2

    assert Repo.aggregate(from(o in Wallets.Operation, where: o.kind == "match_refund"), :count) ==
             0

    Application.put_env(:juegamuchachon, :bolas_enabled, false)
    assert {:ok, projection} = Settlements.Standings.read(a.token, match.id)
    assert projection.finality == :settled
    assert projection.game_key == "que-bolas"

    assert Enum.all?(
             projection.players,
             &(&1.score == 0 and &1.prize_minor == 8500 and &1.net_minor == -1500)
           )

    assert {:error, :ineligible} = Settlements.Standings.read(nil, match.id)
  end

  test "persisted Bolas bounds reject unsupported release/rules/seat/clock terms without weakening old contracts" do
    {:ok, room} = Rooms.open_game_room("que-bolas")

    for attrs <- [
          %{game_release: "0.1.1"},
          %{rules_version: "rebulu-source-batches-fifo-v1"},
          %{fee_version: "rebulu-adaptive-fee-v1"},
          %{max_players: 7},
          %{duration_seconds: 181},
          %{start_after_seconds: 180},
          %{game_release: nil}
        ] do
      changeset =
        room
        |> Ecto.Changeset.change(attrs)
        |> Ecto.Changeset.check_constraint(:rules_version, name: :room_quote_bounds)

      assert {:error, _} = Repo.update(changeset, mode: :savepoint)
      assert Repo.get!(Room, room.id) == room
    end

    {:ok, settings} =
      Repo.transact(fn ->
        {:ok, GameSettings.ensure!("que-bolas", Rooms.lock_gate!())}
      end)

    changeset =
      settings
      |> Ecto.Changeset.change(max_players: 7)
      |> Ecto.Changeset.check_constraint(:max_players, name: :game_room_settings_bounds)

    assert {:error, _} = Repo.update(changeset, mode: :savepoint)
    assert Repo.get!(GameSettings, "que-bolas").max_players == 6
  end

  test "registering Bolas preserves exact supported historical contract dispatch with all other capabilities disabled" do
    alias Juegamuchachon.Games.{Contracts, Integration, SnakeConfiguredProfile}
    assert {:error, :unsupported_game} = Integration.catalog_key(%Catalog.Game{slug: "foreign"})
    assert {:error, :unsupported_contract} = Integration.profile(%{game_key: "foreign"})

    assert {:error, :unsupported_contract} =
             Integration.contract_profile(%{"adapter" => "foreign"})

    assert {:error, :unsupported_contract} = Integration.adapter(%{"adapter" => "foreign"})
    refute Integration.enabled?("foreign")

    legacy = [
      {Juegamuchachon.Games.FixtureProfile,
       Juegamuchachon.Games.InternalFixture.quote(%Settings{})},
      {Juegamuchachon.Games.SnakeProfile, Juegamuchachon.Games.SnakePreview.quote()}
    ]

    quoted =
      for profile <- [
            Juegamuchachon.Games.SnakeAdaptiveProfile,
            Juegamuchachon.Games.SnakeComebackProfile,
            Juegamuchachon.Games.SnakeContactProfile,
            Juegamuchachon.Games.SnakeSteeringProfile,
            Juegamuchachon.Games.SnakeImpulsoProfile,
            Juegamuchachon.Games.SnakeCoilingProfile,
            Juegamuchachon.Games.SnakeFeedbackProfile,
            Juegamuchachon.Games.SnakeCameraProfile,
            Juegamuchachon.Games.SnakeDisplayProfile,
            Juegamuchachon.Games.RebuluProfile,
            Juegamuchachon.Games.BolasProfile
          ] do
        {:ok, quote} = profile.quote()
        {profile, quote}
      end

    configured =
      for rule <- [
            "snake-configured-rules-v1",
            "snake-configured-comeback-rules-v1",
            "snake-configured-contact-rules-v1"
          ] do
        {:ok, quote} = SnakeConfiguredProfile.quote()
        {SnakeConfiguredProfile, %{quote | rules_version: rule}}
      end

    for {profile, quote} <- legacy ++ quoted ++ configured do
      assert {:ok, ^profile} = Integration.profile(quote)
      assert {:ok, contract} = Contracts.freeze(quote)
      assert {:ok, ^profile} = Integration.contract_profile(contract)
      assert {:ok, adapter} = Integration.adapter(contract)
      assert {:module, ^adapter} = Code.ensure_loaded(adapter)
      assert function_exported?(adapter, :init, 3)
      assert Contracts.valid?(contract, quote)

      assert {:error, :unsupported_contract} =
               Integration.adapter(Map.put(contract, "duration_ms", -1))

      assert Contracts.freeze(quote) == {:ok, contract}
    end
  end
end
