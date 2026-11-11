defmodule Juegamuchachon.RoomsTest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Rooms, Wallets, Money}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.Wallet

  setup do
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      Application.put_env(:juegamuchachon, :environment, :test)
    end)

    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100,00", "operation_id" => Ecto.UUID.generate()})

    receive do
      {:email, _} -> :ok
    after
      0 -> :ok
    end

    %{scope: scope}
  end

  test "recharge preserves headroom held in reserved balances", %{scope: scope} do
    Repo.get!(Wallet, scope.user.id)
    |> Ecto.Changeset.change(available_minor: Money.max_minor() - 100, reserved_minor: 100)
    |> Repo.update!()

    assert {:error, :invalid_amount} =
             Wallets.recharge(scope, %{"amount" => "1", "operation_id" => Ecto.UUID.generate()})
  end

  test "fixture is disabled in production for every role", %{scope: scope} do
    Application.put_env(:juegamuchachon, :environment, :production)
    assert {:error, :fixture_disabled} = Rooms.open_fixture_room()
    assert {:error, :fixture_disabled} = Rooms.lobby(scope)
    admin = %{scope | user: %{scope.user | role: :admin}}
    assert {:error, :fixture_disabled} = Rooms.lobby(admin)
  end

  test "room settings freeze quotes and enforce explicit two-room fixture limit", %{scope: scope} do
    assert {:ok, _} =
             Rooms.configure_fixture(%{
               "max_active_rooms" => 2,
               "max_players" => 2,
               "entry_minor" => 1000
             })

    assert {:ok, first} = Rooms.open_fixture_room()

    assert {:ok, _} =
             Rooms.configure_fixture(%{
               "entry_minor" => 2000,
               "rules_version" => "fixture-rules-v2"
             })

    assert {:ok, second} = Rooms.open_fixture_room()
    assert first.entry_minor == 1000 and second.entry_minor == 2000
    assert first.rules_version != second.rules_version
    assert first.start_after_seconds == 180
    assert {:error, :room_capacity} = Rooms.open_fixture_room()
    assert {:ok, %{room: quoted, occupancy: 0, quote_id: quote_id}} = Rooms.quote(scope, first.id)
    assert quoted.entry_minor == 1000 and quote_id == first.id
  end

  test "join and leave reserve/release seat, Entrada and incoming award capacity once", %{
    scope: scope
  } do
    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 2, "entry_minor" => 1000})
    {:ok, room} = Rooms.open_fixture_room()
    id = Ecto.UUID.generate()
    attrs = %{"operation_id" => id, "quote_id" => room.id}

    assert {:ok, %{participation: participation, wallet: wallet}} =
             Rooms.join(scope, room.id, attrs)

    assert participation.status == "waiting" and participation.user_id == scope.user.id

    assert {wallet.available_minor, wallet.reserved_minor, wallet.incoming_capacity_minor} ==
             {9000, 1000, 1000}

    assert {:ok, %{participation: repeated}} = Rooms.join(scope, room.id, attrs)
    assert repeated.id == participation.id

    assert {:error, :already_participating} =
             Rooms.join(scope, room.id, %{attrs | "operation_id" => Ecto.UUID.generate()})

    leave = %{"operation_id" => Ecto.UUID.generate()}
    assert {:ok, %{wallet: released}} = Rooms.leave(scope, room.id, leave)

    assert {released.available_minor, released.reserved_minor, released.incoming_capacity_minor} ==
             {10000, 0, 0}

    assert {:ok, _} = Rooms.leave(scope, room.id, leave)
    assert {:ok, %{participation: old}} = Rooms.join(scope, room.id, attrs)
    assert old.status == "left"
  end

  test "only eligible owners may participate and client awards are rejected", %{scope: scope} do
    {:ok, room} = Rooms.open_fixture_room()
    attrs = %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
    assert {:error, :ineligible} = Rooms.join(nil, room.id, attrs)
    unconfirmed = unconfirmed_user_fixture() |> Scope.for_user()
    assert {:error, :ineligible} = Rooms.join(unconfirmed, room.id, attrs)

    assert {:error, :invalid_request} =
             Rooms.join(scope, room.id, Map.put(attrs, "award_minor", 999_999))

    assert {:error, :quote_mismatch} =
             Rooms.join(scope, room.id, %{attrs | "quote_id" => Ecto.UUID.generate()})

    assert {:ok, %{participation: participation}} = Rooms.join(scope, room.id, attrs)
    other = user_fixture() |> Scope.for_user()
    assert {:error, :operation_conflict} = Rooms.join(other, room.id, attrs)

    assert {:error, :not_participant} =
             Rooms.leave(other, room.id, %{"operation_id" => Ecto.UUID.generate()})

    assert participation.user_id == scope.user.id
  end

  test "insufficient funds and prize headroom reject without holding a seat", %{scope: scope} do
    {:ok, room} = Rooms.open_fixture_room()
    wallet = Repo.get!(Wallet, scope.user.id)
    Repo.update!(Ecto.Changeset.change(wallet, available_minor: 1))
    attrs = %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
    assert {:error, :insufficient_funds} = Rooms.join(scope, room.id, attrs)
    Repo.update!(Ecto.Changeset.change(wallet, available_minor: Money.max_minor()))
    assert {:error, :insufficient_capacity} = Rooms.join(scope, room.id, attrs)
    assert {:ok, %{occupancy: 0}} = Rooms.quote(scope, room.id)
  end

  test "a second tab is rejected while active and only accepted identities replay", %{
    scope: scope
  } do
    {:ok, room} = Rooms.open_fixture_room()
    first = %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
    second = %{first | "operation_id" => Ecto.UUID.generate()}
    {:ok, %{participation: original}} = Rooms.join(scope, room.id, first)
    assert {:error, :already_participating} = Rooms.join(scope, room.id, second)
    leave_id = Ecto.UUID.generate()
    {:ok, _} = Rooms.leave(scope, room.id, %{"operation_id" => leave_id})

    assert {:error, :already_left} =
             Rooms.leave(scope, room.id, %{"operation_id" => Ecto.UUID.generate()})

    assert {:ok, _} = Rooms.leave(scope, room.id, %{"operation_id" => leave_id})
    assert {:ok, %{participation: newly_accepted}} = Rooms.join(scope, room.id, second)
    assert newly_accepted.id != original.id
    assert {:ok, %{participation: replayed}} = Rooms.join(scope, room.id, first)
    assert replayed.id == original.id and replayed.status == "left"
  end

  test "leaving after a rejoin releases the active participation instead of older history", %{
    scope: scope
  } do
    {:ok, room} = Rooms.open_fixture_room()

    {:ok, %{participation: old}} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    {:ok, _} = Rooms.leave(scope, room.id, %{"operation_id" => Ecto.UUID.generate()})

    Repo.update!(
      Ecto.Changeset.change(old,
        status: "left",
        inserted_at: DateTime.add(old.inserted_at, 1, :second)
      )
    )

    {:ok, %{participation: fresh}} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    assert fresh.sequence > old.sequence

    assert {:ok, %{wallet: wallet}} =
             Rooms.leave(scope, room.id, %{"operation_id" => Ecto.UUID.generate()})

    assert wallet.reserved_minor == 0
  end

  test "room phase blocks pre-start releases even if participant phase is stale", %{scope: scope} do
    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    Repo.update!(Ecto.Changeset.change(room, status: "running"))

    assert {:error, :already_started} =
             Rooms.leave(scope, room.id, %{"operation_id" => Ecto.UUID.generate()})
  end

  test "cancellation refreshes each affected owner's wallet", %{scope: scope} do
    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "wallet:#{scope.user.id}")
    {:ok, _} = Rooms.cancel_fixture_room(room.id)
    assert_receive :wallet_updated
  end

  test "initial fixture quotes use the accepted fifteen-percent fee and fixed two-player minimum" do
    {:ok, room} = Rooms.open_fixture_room()
    assert room.fee_basis_points == 1500
    assert room.min_players == 2
    assert {:error, %Ecto.Changeset{}} = Rooms.configure_fixture(%{"min_players" => 3})
  end

  test "settings reject unsupported bounds and cancellation releases reservations", %{
    scope: scope
  } do
    for attrs <- [
          %{"min_players" => 1},
          %{"max_players" => 13},
          %{"entry_minor" => -1},
          %{"fee_basis_points" => 10001}
        ] do
      assert {:error, %Ecto.Changeset{}} = Rooms.configure_fixture(attrs)
    end

    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    assert {:ok, %{status: "cancelled"}} = Rooms.cancel_fixture_room(room.id)
    assert {:ok, %{status: "cancelled"}} = Rooms.cancel_fixture_room(room.id)
    {:ok, %{wallet: wallet}} = Wallets.overview(scope)

    assert {wallet.available_minor, wallet.reserved_minor, wallet.incoming_capacity_minor} ==
             {10000, 0, 0}

    assert {:error, :room_unavailable} =
             Rooms.join(scope, room.id, %{
               "operation_id" => Ecto.UUID.generate(),
               "quote_id" => room.id
             })
  end

  test "database enforces award headroom even when bypassing context validation", %{scope: scope} do
    for incoming <- [-1, Money.max_minor()] do
      assert {:error, %Postgrex.Error{postgres: %{constraint: "wallet_total_capacity"}}} =
               Repo.query("UPDATE wallets SET incoming_capacity_minor=$1 WHERE user_id=$2", [
                 incoming,
                 scope.user.id
               ])
    end

    assert Repo.get!(Wallet, scope.user.id).incoming_capacity_minor == 0
  end
end
