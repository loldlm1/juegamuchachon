defmodule Juegamuchachon.GameFixtures do
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Rooms, Wallets, Repo, GameRuntime}
  alias Juegamuchachon.Accounts.Scope

  defmodule Clock do
    @behaviour Juegamuchachon.GameRuntime.Clock
    def monotonic_ms, do: Agent.get(__MODULE__, & &1)
    def advance(ms), do: Agent.update(__MODULE__, &(&1 + ms))
  end

  def runtime_setup do
    keys = [
      rooms_fixture_enabled: true,
      rooms_runtime_enabled: false,
      game_runtime_enabled: true,
      game_runtime_auto_tick: false,
      game_clock: Clock
    ]

    old = Map.new(keys, fn {k, _} -> {k, Application.fetch_env(:juegamuchachon, k)} end)
    Enum.each(keys, fn {k, v} -> Application.put_env(:juegamuchachon, k, v) end)
    {:ok, clock} = Agent.start_link(fn -> 0 end, name: Clock)
    restart()

    ExUnit.Callbacks.on_exit(fn ->
      Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)

      Enum.each(old, fn {k, v} ->
        case v do
          {:ok, v} -> Application.put_env(:juegamuchachon, k, v)
          :error -> Application.delete_env(:juegamuchachon, k)
        end
      end)

      if Process.alive?(clock), do: Agent.stop(clock)
      Supervisor.restart_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
    end)

    :ok
  end

  # Explicit retained-mechanics seams. Public Culebreo admission/mounts are retired;
  # these fixtures still exercise the real wallet, admission, lease and runtime code.
  def reserve_saved_snake(conn, room_id, %{"join" => attrs}) do
    %Rooms.Room{game_key: "snake-primitive"} = Repo.get!(Rooms.Room, room_id)
    {user, _} = Accounts.get_user_by_session_token(Plug.Conn.get_session(conn, :user_token))
    Rooms.join(Scope.for_user(user), room_id, attrs)
  end

  def connect_saved_snake(conn, room_id) do
    token = Plug.Conn.get_session(conn, :user_token)
    {:ok, data} = Rooms.snapshot(token, room_id)

    case data do
      %{room: %{game_key: "snake-primitive"}, participation: %{status: status}}
      when status in ["waiting", "running"] ->
        {:ok, _} = Rooms.connect(token, room_id)

      _ ->
        :ok
    end

    conn
  end

  def ready_saved_snake(conn, room_id, params \\ %{"ready" => "true"}) do
    token = Plug.Conn.get_session(conn, :user_token)
    {:ok, data} = Rooms.snapshot(token, room_id)
    connection = Repo.get_by!(Rooms.Connection, participation_id: data.participation.id)
    Rooms.ready(token, connection.id, params)
  end

  def restart do
    :ok = Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
    {:ok, _} = Supervisor.restart_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
  end

  def game_fixture(opts \\ []) do
    users =
      Keyword.get_lazy(opts, :users, fn ->
        for _ <- 1..Keyword.get(opts, :count, 2), do: user_fixture()
      end)

    {:ok, _} =
      Rooms.configure_legacy_fixture(%{
        "max_players" => Keyword.get(opts, :max, 2),
        "rules_version" => Keyword.get(opts, :rules, "fixture-rules-short-v1"),
        "entry_minor" => Keyword.get(opts, :entry_minor, 1000),
        "fee_basis_points" => Keyword.get(opts, :fee_basis_points, 1500)
      })

    {:ok, room} = Rooms.open_legacy_fixture_room()

    actors =
      for user <- users do
        scope = Scope.for_user(user)

        {:ok, _} =
          Wallets.recharge(scope, %{
            "operation_id" => Ecto.UUID.generate(),
            "amount" => Keyword.get(opts, :balance, "100,00")
          })

        {:ok, _} =
          Rooms.join(scope, room.id, %{
            "operation_id" => Ecto.UUID.generate(),
            "quote_id" => room.id
          })

        token = Accounts.generate_user_session_token(user)

        unless Keyword.get(opts, :pending_last, false) and user == List.last(users),
          do: {:ok, _} = Rooms.connect(token, room.id)

        {:ok, identity} = Juegamuchachon.Games.authenticate(token)
        %{user: user, token: token, identity: identity}
      end

    if Keyword.get(opts, :ready_all, false) do
      for actor <- actors do
        p = Repo.get_by!(Rooms.Participation, room_id: room.id, user_id: actor.user.id)
        c = Repo.get_by!(Rooms.Connection, participation_id: p.id)
        {:ok, _} = Rooms.ready(actor.token, c.id, %{"ready" => "true"})
      end
    end

    %{actors: actors, match: Repo.get_by!(Rooms.Match, room_id: room.id), room: room}
  end
end
