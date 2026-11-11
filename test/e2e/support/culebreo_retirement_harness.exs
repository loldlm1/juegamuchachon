# Owned local reader fixture: real admission/claim/saved outcome/settlement, no renderer.
defmodule Juegamuchachon.CulebreoRetirementBrowser do
  alias Juegamuchachon.{
    Accounts,
    AccountsFixtures,
    Games,
    GameRuntime,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope

  defmodule Clock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
  end

  def seed do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec117_i119"
    true = System.get_env("E2E_SNAKE_PREVIEW") == "1"
    true = System.get_env("E2E_RECOVERY") == "0"
    true = System.get_env("E2E_SETTLEMENT_WORKER") == "0"
    Logger.configure(level: :warning)
    now = DateTime.utc_now(:second)
    {:ok, _} = Agent.start_link(fn -> now end, name: Clock)
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :game_runtime_enabled, true)
    Application.put_env(:juegamuchachon, :game_runtime_auto_tick, false)
    :ok = Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
    {:ok, _} = Supervisor.restart_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 8)

    users =
      for side <- ["one", "two"] do
        AccountsFixtures.user_fixture(%{
          email: "retired-#{side}-#{suffix}@example.test",
          username: "retired_#{side}_#{suffix}",
          password: "synthetic player password 2026"
        })
      end

    {:ok, room} = Rooms.open_snake_preview_room()

    for {user, index} <- Enum.with_index(users) do
      scope = Scope.for_user(user)

      {:ok, _} =
        Wallets.recharge(scope, %{"amount" => "100", "operation_id" => Ecto.UUID.generate()})

      {:ok, _} =
        Rooms.join(scope, room.id, %{
          "operation_id" => Ecto.UUID.generate(),
          "quote_id" => room.id
        })

      if index == 1, do: Agent.update(Clock, fn _ -> DateTime.add(now, -301, :second) end)
      {:ok, _} = Rooms.connect(Accounts.generate_user_session_token(user), room.id)
    end

    match = Repo.get_by!(Rooms.Match, room_id: room.id)

    outcome = %{
      "version" => 1,
      "rules_version" => match.contract["rules_version"],
      "payout_version" => match.contract["payout_version"],
      "elapsed_ms" => match.contract["duration_ms"],
      "players" => Games.SnakeProfile.ranked(Enum.map(users, &{&1.id, 0}))
    }

    Agent.update(Clock, fn _ -> now end)
    {:ok, _} = Games.save_outcome(match.id, match.runtime_instance_id, outcome)
    {:ok, settled} = Settlements.settle(match.id)
    true = settled.contract["game_release"] == "0.1.0"

    IO.puts(
      "RETIREMENT_READER:" <> Jason.encode!(%{match: match.id, username: hd(users).username})
    )
  end
end
