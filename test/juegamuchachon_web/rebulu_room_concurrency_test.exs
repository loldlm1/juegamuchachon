defmodule JuegamuchachonWeb.RebuluRoomConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Phoenix.ConnTest
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox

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
    :ok = Sandbox.mode(Repo, :auto)
    on_exit(fn -> Sandbox.mode(Repo, :manual) end)
    RebuluFixtures.setup()
    users = for _ <- 1..7, do: user_fixture()

    actors =
      for user <- users do
        scope = Scope.for_user(user)

        {:ok, _} =
          Wallets.recharge(scope, %{"operation_id" => Ecto.UUID.generate(), "amount" => "300"})

        %{user: user, scope: scope, token: Accounts.generate_user_session_token(user)}
      end

    ids = Enum.map(users, & &1.id)

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.delete_all(Room)
        Repo.delete_all(Settings)
        Repo.delete_all(from o in Wallets.Operation, where: o.user_id in ^ids)
        Repo.delete_all(from w in Wallets.Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
      end)
    end)

    %{actors: actors}
  end

  defp reserve(a, room),
    do:
      Rooms.join(a.scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

  defp attach(a, room) do
    {:ok, %{connection: c}} = Rooms.connect(a.token, room.id)
    c
  end

  defp active_count,
    do: Repo.aggregate(from(r in Room, where: r.status in ["waiting", "running"]), :count)

  # Same real-checkout barrier as existing readiness/settlement seams. Distinct
  # PostgreSQL backends are asserted, so these are not shared-sandbox races.
  defp race(functions) do
    parent = self()

    tasks =
      for fun <- functions do
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            Repo.query!("SET statement_timeout = '12s'")
            send(parent, {:ready, self(), backend})

            receive do
              :go -> :ok
            after
              5000 -> raise "barrier timeout"
            end

            try do
              fun.()
            after
              Repo.query!("RESET statement_timeout")
            end
          end)
        end)
      end

    backends =
      for _ <- functions do
        assert_receive {:ready, pid, backend}, 5000
        {pid, backend}
      end

    assert length(Enum.uniq_by(backends, &elem(&1, 1))) == length(functions)
    Enum.each(tasks, &send(&1.pid, :go))
    Enum.map(tasks, &Task.await(&1, 15_000))
  end

  test "actual sixth admission race rejects seventh and only full connected roster starts once",
       %{actors: actors} do
    {:ok, room} = Rooms.open_game_room("rebulu")
    for a <- Enum.take(actors, 5), do: assert({:ok, _} = reserve(a, room))
    contenders = Enum.drop(actors, 5)
    results = race(for a <- contenders, do: fn -> reserve(a, room) end)
    assert Enum.count(results, &match?({:ok, _}, &1)) == 1
    assert {:error, :room_full} in results
    ps = Repo.all(from p in Participation, where: p.room_id == ^room.id and p.status == "waiting")
    assert length(ps) == 6

    for p <- ps do
      a = Enum.find(actors, &(&1.user.id == p.user_id))
      attach(a, room)
    end

    match = Repo.get_by!(Match, room_id: room.id)
    assert length(Games.roster(match.id)) == 6

    assert Repo.aggregate(from(o in Wallets.Operation, where: o.kind == "room_commit"), :count) ==
             6

    assert {:ok, _} = Rooms.tick(room.id)
    assert Repo.aggregate(Match, :count) == 1
  end

  test "deadline, ready, leave, late join and connection races freeze one connected roster and release pending once",
       %{actors: [a, b, pending, late | _]} do
    {:ok, room} = Rooms.open_game_room("rebulu")
    for actor <- [a, b, pending], do: assert({:ok, _} = reserve(actor, room))
    ca = attach(a, room)
    cb = attach(b, room)
    assert {:ok, _} = Rooms.ready(a.token, ca.id, %{"ready" => "true"})

    Repo.update_all(Rooms.Connection,
      set: [expires_at: DateTime.add(RebuluFixtures.Clock.utc_now(), 120, :second)]
    )

    RebuluFixtures.Clock.advance(60_000)

    results =
      race([
        fn -> Rooms.tick(room.id) end,
        fn -> Rooms.ready(b.token, cb.id, %{"ready" => "true"}) end,
        fn -> Rooms.leave(pending.scope, room.id, %{"operation_id" => Ecto.UUID.generate()}) end,
        fn -> Rooms.connect(pending.token, room.id) end
      ])

    assert Enum.all?(results, &(match?({:ok, _}, &1) or match?({:error, _}, &1)))
    assert {:ok, _} = Rooms.tick(room.id)
    assert {:error, :room_unavailable} = reserve(late, room)
    [match] = Repo.all(from m in Match, where: m.room_id == ^room.id)
    assert Games.roster(match.id) == Enum.sort([a.user.id, b.user.id])

    assert Repo.aggregate(from(o in Wallets.Operation, where: o.kind == "room_commit"), :count) ==
             2

    assert Repo.aggregate(
             from(o in Wallets.Operation,
               where: o.user_id == ^pending.user.id and o.kind == "room_release"
             ),
             :count
           ) == 1

    assert Repo.get!(Wallets.Wallet, pending.user.id).available_minor == 30_000
    assert {:ok, _} = Rooms.disconnect(ca.id)
    assert Games.roster(match.id) == Enum.sort([a.user.id, b.user.id])
    assert Repo.get!(Wallets.Wallet, a.user.id).available_minor == 20_000
  end

  test "pending settlement retains capacity; settlement and concurrent poll/cancel/admin cannot overlap replacements",
       %{actors: [a, b | _]} do
    {:ok, room} = Rooms.open_game_room("rebulu")
    for actor <- [a, b], do: assert({:ok, _} = reserve(actor, room))

    for actor <- [a, b] do
      c = attach(actor, room)
      assert {:ok, _} = Rooms.ready(actor.token, c.id, %{"ready" => "true"})
    end

    match = Repo.get_by!(Match, room_id: room.id)
    assert {:ok, [waiting]} = Rooms.replenish_offers()
    RebuluFixtures.Clock.advance(180_000)
    assert {:ok, _} = GameRuntime.advance(match.id)
    wallet = Repo.get!(Wallets.Wallet, a.user.id)
    Repo.update!(Ecto.Changeset.change(wallet, incoming_capacity_minor: 0))
    assert {:error, :invalid_capacity} = Settlements.settle(match.id)
    assert Repo.get!(Room, room.id).status == "running"
    assert {:ok, []} = Rooms.replenish_offers()

    Repo.update!(
      Ecto.Changeset.change(Repo.get!(Wallets.Wallet, a.user.id),
        incoming_capacity_minor: match.capacity_minor
      )
    )

    owner = Juegamuchachon.AdminFixtures.mfa_owner(build_conn())

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn -> Repo.delete!(Repo.get!(Accounts.User, owner.user.id)) end)
    end)

    results =
      race([
        fn -> Settlements.settle(match.id) end,
        fn -> Rooms.replenish_offers() end,
        fn -> Rooms.cancel_fixture_room(waiting.id) end,
        fn ->
          Admin.RoomSettings.update(
            owner.session,
            %{
              "max_active_rooms" => "2",
              "min_players" => "2",
              "max_players" => "6",
              "entry_amount" => "200",
              "fee_percent" => "20",
              "fee_version" => "rebulu-adaptive-fee-v1",
              "rules_version" => "rebulu-source-batches-fifo-v1"
            },
            "rebulu"
          )
        end
      ])

    assert Enum.all?(results, &match?({:ok, _}, &1))

    assert Enum.all?(
             race([
               fn -> Settlements.settle(match.id) end,
               fn -> Settlements.settle(match.id) end,
               fn -> Rooms.replenish_offers() end,
               fn -> Rooms.replenish_offers() end
             ]),
             &match?({:ok, _}, &1)
           )

    assert {:ok, _} = Rooms.replenish_offers()
    assert active_count() == 2
    assert Repo.get!(Match, match.id).status == "settled"
    assert Repo.get!(Room, waiting.id).status == "cancelled"

    assert Repo.aggregate(
             from(o in Wallets.Operation, where: o.kind == "match_settlement"),
             :count
           ) == 2

    assert Repo.get!(Room, room.id).entry_minor == 10_000

    for r <- Repo.all(from r in Room, where: r.status == "waiting") do
      assert r.max_players == 6
      assert {r.entry_minor, r.fee_basis_points} in [{10_000, 1500}, {20_000, 2000}]
    end

    assert GameSettings.get("rebulu").entry_minor == 20_000
  end

  test "existing supervised one-second room poll replenishes after cancellation without enabling other games" do
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, true)
    on_exit(fn -> Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false) end)
    send(Rooms.Runtime, :poll)
    await(fn -> active_count() == 2 end)
    rooms = Repo.all(from r in Room, where: r.status == "waiting")
    assert Enum.all?(rooms, &(&1.game_key == "rebulu"))
    assert {:ok, _} = Rooms.cancel_fixture_room(hd(rooms).id)
    await(fn -> active_count() == 2 end)
    assert Repo.get!(Room, hd(rooms).id).status == "cancelled"
  end

  defp await(fun) do
    assert Enum.reduce_while(1..100, false, fn _, _ ->
             if fun.(),
               do: {:halt, true},
               else:
                 (
                   receive do
                   after
                     20 -> :ok
                   end

                   {:cont, false}
                 )
           end)
  end
end
