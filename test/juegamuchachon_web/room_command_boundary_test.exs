defmodule JuegamuchachonWeb.RoomCommandBoundaryTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Money, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.Participation
  alias Juegamuchachon.Wallets.{Entry, Operation, Wallet}

  setup %{conn: conn} do
    old = Application.fetch_env(:juegamuchachon, :rooms_fixture_enabled)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :rooms_fixture_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      end
    end)

    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100,00", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_fixture_room()
    %{conn: log_in_user(conn, user), scope: scope, room: room}
  end

  test "malformed commands and absent rooms never reserve or release funds", context do
    %{conn: conn, room: room} = context
    before = financial_state()
    assert post(conn, "/salas/#{room.id}/entrar", %{}).status == 422
    assert post(conn, "/salas/#{room.id}/salir", %{}).status == 422

    for id <- ["invalid-uuid", Ecto.UUID.generate()] do
      assert redirected_to(post(conn, "/salas/#{id}/entrar", join_attrs(id))) == "/salas"
    end

    assert redirected_to(post(conn, "/salas/#{room.id}/entrar", join_attrs(Ecto.UUID.generate()))) ==
             "/salas"

    assert redirected_to(
             post(conn, "/salas/#{room.id}/entrar", %{
               "join" => %{"operation_id" => "invalid", "quote_id" => room.id}
             })
           ) == "/salas"

    assert financial_state() == before
  end

  test "insufficient available funds and prize headroom preserve the complete financial state", %{
    conn: conn,
    scope: scope,
    room: room
  } do
    for available <- [1, Money.max_minor()] do
      Repo.get!(Wallet, scope.user.id)
      |> Ecto.Changeset.change(available_minor: available)
      |> Repo.update!()

      before = financial_state()

      assert redirected_to(post(conn, "/salas/#{room.id}/entrar", join_attrs(room.id))) ==
               "/salas"

      assert financial_state() == before
      assert {:ok, %{occupancy: 0}} = Rooms.quote(scope, room.id)
    end
  end

  test "a full room cannot charge a third player or create another participation", %{
    conn: conn,
    scope: scope,
    room: room
  } do
    for _ <- 1..room.max_players do
      other = user_fixture() |> Scope.for_user()

      {:ok, _} =
        Wallets.recharge(other, %{"amount" => "100,00", "operation_id" => Ecto.UUID.generate()})

      {:ok, _} = Rooms.join(other, room.id, join_attrs(room.id)["join"])
    end

    before = financial_state()
    assert redirected_to(post(conn, "/salas/#{room.id}/entrar", join_attrs(room.id))) == "/salas"
    assert financial_state() == before
    assert {:ok, %{occupancy: occupancy}} = Rooms.quote(scope, room.id)
    assert occupancy == room.max_players
  end

  test "foreign and already released reservations cannot cause a second release", %{
    conn: conn,
    scope: scope,
    room: room
  } do
    before = financial_state()
    assert redirected_to(post(conn, "/salas/#{room.id}/salir", leave_attrs())) == "/salas"
    assert financial_state() == before
    {:ok, _} = Rooms.join(scope, room.id, join_attrs(room.id)["join"])
    assert redirected_to(post(conn, "/salas/#{room.id}/salir", leave_attrs())) == "/salas"
    after_release = financial_state()
    assert redirected_to(post(conn, "/salas/#{room.id}/salir", leave_attrs())) == "/salas"
    assert financial_state() == after_release
    assert %{reserved_minor: 0, available_minor: 10000} = Repo.get!(Wallet, scope.user.id)
  end

  test "a running room refuses release even when the reservation still says waiting", %{
    conn: conn,
    scope: scope,
    room: room
  } do
    {:ok, _} = Rooms.join(scope, room.id, join_attrs(room.id)["join"])
    Repo.update!(Ecto.Changeset.change(room, status: "running"))
    before = financial_state()
    assert redirected_to(post(conn, "/salas/#{room.id}/salir", leave_attrs())) == "/salas"
    assert financial_state() == before
    assert %{reserved_minor: reserved} = Repo.get!(Wallet, scope.user.id)
    assert reserved == room.entry_minor
  end

  defp join_attrs(id),
    do: %{"join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => id}}

  defp leave_attrs, do: %{"leave" => %{"operation_id" => Ecto.UUID.generate()}}

  defp financial_state do
    {Repo.all(Wallet) |> Enum.sort_by(& &1.user_id), Repo.aggregate(Operation, :count),
     Repo.aggregate(Entry, :count), Repo.aggregate(Participation, :count)}
  end
end
