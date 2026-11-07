# Explicit local-only persisted ranking data, loaded by the owned browser command.
# Every result goes through admission, runtime claim, saved outcome and settlement.
defmodule Juegamuchachon.RankingBrowserHarness do
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Games, GameRuntime, Repo, Rooms, Settlements, Wallets}
  alias Juegamuchachon.Accounts.Scope

  defmodule Clock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def set(time), do: Agent.update(__MODULE__, fn _ -> time end)
  end

  def seed do
    Logger.configure(level: :warning)
    users = users!()
    now = DateTime.utc_now() |> DateTime.truncate(:second)
    {:ok, _} = Agent.start_link(fn -> now end, name: Clock)
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :game_runtime_enabled, true)
    Application.put_env(:juegamuchachon, :game_runtime_auto_tick, false)
    :ok = Supervisor.terminate_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
    {:ok, _} = Supervisor.restart_child(Juegamuchachon.Supervisor, GameRuntime.Supervisor)
    finish = DateTime.add(now, -1, :second)
    for _ <- 1..3, do: result(users, DateTime.add(finish, -14 * 86400, :second))
    result(Enum.reverse(users), finish)
    IO.puts("RANKING_BROWSER_SEEDED")
  end

  def cleanup do
    Logger.configure(level: :warning)
    users = users!()
    ids = Enum.map(users, & &1.id)

    {:ok, :clean} =
      Repo.transact(fn ->
        Rooms.lock_gate!()

        room_ids =
          Repo.all(from p in Rooms.Participation, where: p.user_id in ^ids, select: p.room_id)

        Repo.delete_all(from r in Rooms.Room, where: r.id in ^room_ids)
        Repo.delete_all(from o in Wallets.Operation, where: o.user_id in ^ids)
        Repo.delete_all(from w in Wallets.Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
        {:ok, :clean}
      end)
  end

  defp users! do
    true = System.get_env("E2E_SNAKE_PREVIEW") == "1"

    true =
      System.get_env("E2E_RECOVERY") == "0" and System.get_env("E2E_SETTLEMENT_WORKER") == "0"

    true =
      String.match?(System.fetch_env!("PGDATABASE"), ~r/^juegamuchachon_e2e_spec97_[a-z0-9_]+$/)

    emails = System.fetch_env!("RANKING_BROWSER_EMAILS") |> String.split("\n", trim: true)
    true = length(emails) == 2 and length(Enum.uniq(emails)) == 2

    true =
      Enum.all?(emails, &String.match?(&1, ~r/^ranking-(one|two)-[0-9a-f-]{36}@example\.test$/))

    Enum.map(emails, &Repo.get_by!(Accounts.User, email: &1))
  end

  defp result(users, finish) do
    # Offers/connections are created at current time, so the other server's
    # ordinary room poller cannot expire a historical-looking waiting offer.
    # Only the final connection's atomic start captures the controlled past
    # runtime clock. Outcome persistence/settlement then occur at current time.
    Clock.set(DateTime.utc_now() |> DateTime.truncate(:second))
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

      if index == length(users) - 1, do: Clock.set(DateTime.add(finish, -300, :second))
      token = Accounts.generate_user_session_token(user)
      {:ok, _} = Rooms.connect(token, room.id)
    end

    match = Repo.get_by!(Rooms.Match, room_id: room.id)

    outcome = %{
      "version" => 1,
      "rules_version" => match.contract["rules_version"],
      "payout_version" => match.contract["payout_version"],
      "elapsed_ms" => match.contract["duration_ms"],
      "players" => Games.SnakeProfile.ranked(Enum.with_index(users, fn u, i -> {u.id, 1 - i} end))
    }

    Clock.set(DateTime.utc_now() |> DateTime.truncate(:second))
    {:ok, _} = Games.save_outcome(match.id, match.runtime_instance_id, outcome)
    {:ok, _} = Settlements.settle(match.id)
  end
end
