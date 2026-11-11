defmodule JuegamuchachonWeb.RoomsConcurrencyTest do
  use ExUnit.Case, async: false
  import Phoenix.ConnTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  import JuegamuchachonWeb.ConnCase, only: [log_in_user: 2]
  alias Juegamuchachon.{Repo, Rooms, Wallets, Accounts, Money}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Room, Participation, Settings}
  alias Juegamuchachon.Wallets.{Wallet, Operation}
  alias Ecto.Adapters.SQL.Sandbox
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)

    {:ok, _} =
      Rooms.configure_fixture(%{
        "max_active_rooms" => 2,
        "max_players" => 2,
        "entry_minor" => 1000
      })

    users = for _ <- 1..4, do: user_fixture()
    ids = Enum.map(users, & &1.id)
    connections = Enum.map(users, &log_in_user(build_conn(), &1))
    for user <- users, do: fund(user, 1000)

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.delete_all(Room)
        Repo.delete_all(Settings)
        Repo.delete_all(from op in Operation, where: op.user_id in ^ids)
        Repo.delete_all(from w in Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
      end)
    end)

    %{users: users, connections: connections, ids: ids}
  end

  test "duplicate HTTP admission and release identities hold and release exactly once", %{
    users: [user | _],
    connections: [conn | _]
  } do
    {:ok, room} = Rooms.open_fixture_room()
    id = Ecto.UUID.generate()

    assert race(for _ <- 1..4, do: fn -> request_join(conn, room, id).status end) == [
             302,
             302,
             302,
             302
           ]

    assert Repo.aggregate(from(p in Participation, where: p.room_id == ^room.id), :count) == 1

    assert %{available_minor: 0, reserved_minor: 1000, incoming_capacity_minor: 1000} =
             Repo.get!(Wallet, user.id)

    leave_id = Ecto.UUID.generate()

    assert race(
             for _ <- 1..4,
                 do: fn ->
                   post(conn, "/salas/#{room.id}/salir", %{
                     "leave" => %{"operation_id" => leave_id}
                   }).status
                 end
           ) == [302, 302, 302, 302]

    assert %{available_minor: 1000, reserved_minor: 0, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, user.id)

    assert Repo.aggregate(
             from(op in Operation,
               where: op.user_id == ^user.id and op.kind in ["room_reservation", "room_release"]
             ),
             :count
           ) == 2
  end

  test "independent owners racing the last seat cannot overfill the room", %{
    connections: [first | others],
    ids: ids
  } do
    {:ok, room} = Rooms.open_fixture_room()
    assert request_join(first, room).status == 302

    assert race(Enum.map(others, fn conn -> fn -> request_join(conn, room).status end end)) == [
             302,
             302,
             302
           ]

    assert Repo.aggregate(
             from(p in Participation, where: p.room_id == ^room.id and p.status == "waiting"),
             :count
           ) == 2

    wallets = Repo.all(from(w in Wallet, where: w.user_id in ^ids))
    assert Enum.sum(Enum.map(wallets, & &1.reserved_minor)) == 2000
    assert Enum.sum(Enum.map(wallets, & &1.incoming_capacity_minor)) == 2000
    assert Enum.sum(Enum.map(wallets, & &1.available_minor)) == 2000
  end

  test "one account racing two rooms obtains only one competitive participation", %{
    connections: [conn | _],
    users: [user | _]
  } do
    {:ok, first} = Rooms.open_fixture_room()
    {:ok, second} = Rooms.open_fixture_room()

    assert race(for room <- [first, second], do: fn -> request_join(conn, room).status end) == [
             302,
             302
           ]

    assert Repo.aggregate(
             from(p in Participation, where: p.user_id == ^user.id and p.status == "waiting"),
             :count
           ) == 1

    assert %{available_minor: 0, reserved_minor: 1000} = Repo.get!(Wallet, user.id)
  end

  test "new join versus leave resolves to a whole seat and whole reservation", %{
    connections: [conn | _],
    users: [user | _]
  } do
    {:ok, room} = Rooms.open_fixture_room()
    assert request_join(conn, room).status == 302

    assert race([
             fn -> request_join(conn, room).status end,
             fn ->
               post(conn, "/salas/#{room.id}/salir", %{
                 "leave" => %{"operation_id" => Ecto.UUID.generate()}
               }).status
             end
           ]) == [302, 302]

    count =
      Repo.aggregate(
        from(p in Participation, where: p.user_id == ^user.id and p.status == "waiting"),
        :count
      )

    assert count in [0, 1]
    wallet = Repo.get!(Wallet, user.id)

    assert {wallet.available_minor, wallet.reserved_minor, wallet.incoming_capacity_minor} ==
             {1000 - count * 1000, count * 1000, count * 1000}
  end

  test "cancellation versus admission releases every accepted participant", %{
    connections: [first, second | _],
    ids: ids
  } do
    {:ok, room} = Rooms.open_fixture_room()
    assert request_join(first, room).status == 302

    results =
      race([
        fn -> Rooms.cancel_fixture_room(room.id) end,
        fn -> request_join(second, room).status end
      ])

    assert match?([{:ok, _}, 302], results)
    assert Repo.get!(Room, room.id).status == "cancelled"

    assert Repo.aggregate(
             from(p in Participation, where: p.room_id == ^room.id and p.status == "waiting"),
             :count
           ) == 0

    for wallet <- Repo.all(from(w in Wallet, where: w.user_id in ^ids)) do
      assert {wallet.available_minor, wallet.reserved_minor, wallet.incoming_capacity_minor} ==
               {1000, 0, 0}
    end
  end

  test "room creation capacity remains two under simultaneous internal integration requests" do
    results = race(for _ <- 1..4, do: fn -> Rooms.open_fixture_room() end)
    assert Enum.count(results, &match?({:ok, _}, &1)) == 2
    assert Enum.count(results, &(&1 == {:error, :room_capacity})) == 2
  end

  test "a concurrent free credit cannot consume capacity promised to an accepted award", %{
    users: [user | _],
    connections: [conn | _]
  } do
    # Use the supported issuance workflow to reach the boundary exactly.
    extra = Money.max_minor() - 2000
    fund(user, extra)
    {:ok, room} = Rooms.open_fixture_room()
    credit_id = Ecto.UUID.generate()

    results =
      race([
        fn -> request_join(conn, room).status end,
        fn ->
          post(conn, "/saldo/recargas", %{
            "recharge" => %{"operation_id" => credit_id, "amount" => "1"}
          }).status
        end
      ])

    assert results == [302, 302]

    holds =
      Repo.aggregate(
        from(p in Participation, where: p.user_id == ^user.id and p.status == "waiting"),
        :count
      )

    credit = if Repo.get(Operation, credit_id), do: 1, else: 0
    assert holds + credit == 1
    wallet = Repo.get!(Wallet, user.id)

    assert wallet.available_minor + wallet.reserved_minor + wallet.incoming_capacity_minor <=
             Money.max_minor()
  end

  test "a room reservation and foreign recharge cannot share an accepted identity", %{
    connections: [first, second | _],
    users: [owner | _]
  } do
    {:ok, room} = Rooms.open_fixture_room()
    id = Ecto.UUID.generate()

    assert race([
             fn -> request_join(first, room, id).status end,
             fn ->
               post(second, "/saldo/recargas", %{
                 "recharge" => %{"operation_id" => id, "amount" => "1,00"}
               }).status
             end
           ]) == [302, 302]

    assert Repo.aggregate(from(op in Operation, where: op.id == ^id), :count) == 1
    assert Repo.get!(Operation, id).kind in ["recharge", "room_reservation"]
    count = Repo.aggregate(from(p in Participation, where: p.user_id == ^owner.id), :count)
    assert count == if(Repo.get!(Operation, id).kind == "room_reservation", do: 1, else: 0)
  end

  defp request_join(conn, room, id \\ Ecto.UUID.generate()),
    do:
      post(conn, "/salas/#{room.id}/entrar", %{
        "join" => %{"operation_id" => id, "quote_id" => room.id}
      })

  defp fund(user, amount) do
    value =
      "#{div(amount, 100)},#{String.pad_leading(Integer.to_string(rem(amount, 100)), 2, "0")}"

    {:ok, _} =
      Wallets.recharge(Scope.for_user(user), %{
        "amount" => value,
        "operation_id" => Ecto.UUID.generate()
      })
  end

  defp race(functions) do
    parent = self()

    tasks =
      Enum.map(functions, fn fun ->
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go -> :ok
            after
              5000 -> raise "race barrier timed out"
            end

            fun.()
          end)
        end)
      end)

    ready =
      for _ <- functions do
        assert_receive {:ready, pid, backend}, 5000
        {pid, backend}
      end

    assert length(Enum.uniq(Enum.map(ready, &elem(&1, 1)))) == length(functions)
    Enum.each(ready, fn {pid, _} -> send(pid, :go) end)
    Enum.map(tasks, &Task.await(&1, 15000))
  end
end
