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

  def restart do
    :ok = Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
    {:ok, _} = Supervisor.restart_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
  end

  def game_fixture(opts \\ []) do
    users = for _ <- 1..Keyword.get(opts, :count, 2), do: user_fixture()

    {:ok, _} =
      Rooms.configure_fixture(%{
        "max_players" => Keyword.get(opts, :max, 2),
        "rules_version" => Keyword.get(opts, :rules, "fixture-rules-short-v1")
      })

    {:ok, room} = Rooms.open_fixture_room()

    actors =
      for user <- users do
        scope = Scope.for_user(user)

        {:ok, _} =
          Wallets.recharge(scope, %{"operation_id" => Ecto.UUID.generate(), "amount" => "100,00"})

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

    %{actors: actors, match: Repo.get_by!(Rooms.Match, room_id: room.id), room: room}
  end
end
