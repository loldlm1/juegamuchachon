defmodule JuegamuchachonWeb.BolasCombinedRoomsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures

  alias Juegamuchachon.{
    Accounts,
    Games,
    BolasFixtures,
    Repo,
    Rooms,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Match, Participation, Room}

  setup do
    BolasFixtures.setup()
    Application.put_env(:juegamuchachon, :rebulu_enabled, true)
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

  defp advance_connected(room, ms) do
    for _ <- 1..div(ms, 10_000) do
      BolasFixtures.Clock.advance(10_000)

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
            expires_at: DateTime.add(BolasFixtures.Clock.utc_now(), 30, :second)
          )
        )
      end
    end
  end

  test "six reservations reject seventh; duplicate tabs count one; only six connected auto-start" do
    actors = for _ <- 1..7, do: actor()
    assert {:ok, room} = Rooms.open_game_room("que-bolas")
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

  test "below two clears countdown, returning starts fresh, pending reservation blocks readiness but not deadline" do
    [a, b, pending] = for _ <- 1..3, do: actor()
    {:ok, room} = Rooms.open_game_room("que-bolas")
    for p <- [a, b, pending], do: assert({:ok, _} = join(p, room))
    ca = attach(a, room)
    cb = attach(b, room)
    original = Repo.get!(Room, room.id).countdown_deadline
    assert {:ok, _} = ready(a, ca)
    assert {:ok, _} = ready(b, cb)
    assert Repo.get!(Room, room.id).status == "waiting"
    BolasFixtures.Clock.advance(10_000)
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
end
