defmodule Juegamuchachon.RoomsRuntimeTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  alias Juegamuchachon.Repo
  alias Ecto.Adapters.SQL.Sandbox
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Rooms, Accounts, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Runtime, Participation}
  alias Juegamuchachon.Wallets.{Wallet, Operation}

  defmodule RuntimeClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def advance(seconds), do: Agent.update(__MODULE__, &DateTime.add(&1, seconds, :second))
  end

  setup do
    # Runtime fault injection owns real connections, never a shared test transaction.
    :ok = Sandbox.mode(Repo, :auto)

    start_supervised!(%{
      id: RuntimeClock,
      start: {Agent, :start_link, [fn -> DateTime.utc_now(:second) end, [name: RuntimeClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, RuntimeClock)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, true)
    :ok = Supervisor.terminate_child(Juegamuchachon.Supervisor, Runtime)
    {:ok, _} = Supervisor.restart_child(Juegamuchachon.Supervisor, Runtime)

    user = user_fixture()
    scope = Scope.for_user(user)

    receive do
      {:email, _} -> :ok
    after
      0 -> :ok
    end

    {:ok, _} =
      Wallets.recharge(scope, %{"operation_id" => Ecto.UUID.generate(), "amount" => "100,00"})

    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    on_exit(fn ->
      Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)
      Supervisor.terminate_child(Juegamuchachon.Supervisor, Runtime)
      Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^room.id)
      Repo.delete_all(from op in Operation, where: op.user_id == ^user.id)
      Repo.delete_all(from wallet in Wallet, where: wallet.user_id == ^user.id)
      Repo.delete!(Repo.get!(Accounts.User, user.id))
      Repo.delete_all(Juegamuchachon.Rooms.Settings)
      Supervisor.restart_child(Juegamuchachon.Supervisor, Runtime)
      Application.delete_env(:juegamuchachon, :rooms_runtime_enabled)
      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      Application.delete_env(:juegamuchachon, :clock)
      :ok = Sandbox.mode(Repo, :manual)
    end)

    %{user: user, scope: scope, token: Accounts.generate_user_session_token(user), room: room}
  end

  test "actual owned process monitors release only after the last tab disappears", %{
    token: token,
    room: room,
    user: user
  } do
    first = client(token, room.id)
    second = client(token, room.id)
    send(first, :stop)
    await(fn -> match?({:ok, [_]}, Rooms.connection_ids()) end)
    assert Repo.get!(Wallet, user.id).reserved_minor == 1000
    send(second, :stop)
    await(fn -> Repo.get!(Wallet, user.id).reserved_minor == 0 end)

    assert Repo.aggregate(
             from(op in Operation, where: op.user_id == ^user.id and op.kind == "room_release"),
             :count
           ) == 1
  end

  test "repeated tracking and a poll retain the active lease and one death monitor", %{
    token: token,
    room: room,
    user: user
  } do
    pid = client(token, room.id)
    [connection] = Repo.all(Rooms.Connection)
    before = Process.info(Process.whereis(Runtime), :monitors)
    assert :ok = Runtime.track(connection.id, pid)
    assert Process.info(Process.whereis(Runtime), :monitors) == before
    send(Runtime, :poll)
    _ = :sys.get_state(Runtime)
    assert monitored?(pid)
    assert {:ok, _} = Rooms.heartbeat(token, connection.id)
    assert Repo.get!(Wallet, user.id).reserved_minor == 1000
    send(pid, :stop)
    await(fn -> Repo.get!(Wallet, user.id).reserved_minor == 0 end)

    assert Repo.aggregate(
             from(o in Operation, where: o.user_id == ^user.id and o.kind == "room_release"),
             :count
           ) == 1
  end

  test "the supervised poller uses controlled time to expire abandoned HTTP admission", %{
    user: user
  } do
    RuntimeClock.advance(30)
    await(fn -> Repo.get!(Wallet, user.id).reserved_minor == 0 end)
  end

  test "a connection-manager crash restarts and releases waiting leases safely", %{
    token: token,
    room: room,
    user: user
  } do
    _client = client(token, room.id)
    old = Process.whereis(Runtime)
    Process.exit(old, :kill)

    await(fn ->
      is_pid(Process.whereis(Runtime)) and Process.whereis(Runtime) != old and
        Repo.get!(Wallet, user.id).reserved_minor == 0
    end)

    assert {:error, :not_participant} = Rooms.connect(token, room.id)

    assert Repo.aggregate(
             from(p in Participation, where: p.room_id == ^room.id and p.status == "waiting"),
             :count
           ) == 0
  end

  test "released connections lose their process monitor even while that page remains alive", %{
    token: token,
    room: room,
    scope: scope
  } do
    pid = client(token, room.id)
    assert monitored?(pid)
    {:ok, _} = Rooms.leave(scope, room.id, %{"operation_id" => Ecto.UUID.generate()})
    await(fn -> not monitored?(pid) end)
    assert Process.alive?(pid)
  end

  defp monitored?(pid) do
    case Process.info(Process.whereis(Runtime), :monitors) do
      {:monitors, monitors} -> {:process, pid} in monitors
      _ -> false
    end
  end

  defp client(token, room_id) do
    parent = self()

    pid =
      spawn(fn ->
        result = Rooms.connect(token, room_id)
        send(parent, {:connected, self(), result})

        receive do
          :stop -> :ok
        end
      end)

    on_exit(fn -> if Process.alive?(pid), do: Process.exit(pid, :kill) end)
    assert_receive {:connected, ^pid, {:ok, _}}, 5000
    pid
  end

  defp await(fun) do
    assert Enum.reduce_while(1..150, false, fn _, _ ->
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
