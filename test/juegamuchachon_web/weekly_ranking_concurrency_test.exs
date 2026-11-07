defmodule JuegamuchachonWeb.WeeklyRankingConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox

  alias Juegamuchachon.{
    Accounts,
    GameFixtures,
    Games,
    Rankings,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Accounts.Scope

  defmodule Clock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def set(time), do: Agent.update(__MODULE__, fn _ -> time end)
  end

  setup do
    :ok = Sandbox.mode(Repo, :auto)
    previous = Repo.get(Rooms.Settings, 1)
    previous_games = Repo.all(Rooms.GameSettings)

    old =
      Map.new([:clock, :snake_preview_enabled], &{&1, Application.fetch_env(:juegamuchachon, &1)})

    now = DateTime.utc_now() |> DateTime.truncate(:second)
    {:ok, clock} = Agent.start_link(fn -> DateTime.add(now, -300) end, name: Clock)
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    GameFixtures.runtime_setup()
    {:ok, room} = Rooms.open_snake_preview_room()
    users = for _ <- 1..2, do: user_fixture()

    for user <- users do
      scope = Scope.for_user(user)

      {:ok, _} =
        Wallets.recharge(scope, %{"amount" => "200", "operation_id" => Ecto.UUID.generate()})

      {:ok, _} =
        Rooms.join(scope, room.id, %{
          "operation_id" => Ecto.UUID.generate(),
          "quote_id" => room.id
        })

      token = Accounts.generate_user_session_token(user)
      {:ok, _} = Rooms.connect(token, room.id)
    end

    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    Clock.set(now)

    outcome = %{
      "version" => 1,
      "rules_version" => match.contract["rules_version"],
      "payout_version" => match.contract["payout_version"],
      "elapsed_ms" => match.contract["duration_ms"],
      "players" => Games.SnakeProfile.ranked(Enum.with_index(users, fn u, i -> {u.id, 1 - i} end))
    }

    {:ok, match} = Games.save_outcome(match.id, match.runtime_instance_id, outcome)
    # The settlement arrives two weeks after this saved finish. All selections
    # must still observe one old or new tuple attributed to the original period.
    Clock.set(DateTime.add(now, 14 * 86400, :second))
    ids = Enum.map(users, & &1.id)

    on_exit(fn ->
      Supervisor.terminate_child(Juegamuchachon.Supervisor, Juegamuchachon.GameRuntime.Supervisor)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Rooms.lock_gate!()
          Repo.delete_all(from r in Rooms.Room, where: r.id == ^room.id)
          Repo.delete_all(from o in Wallets.Operation, where: o.user_id in ^ids)
          Repo.delete_all(from w in Wallets.Wallet, where: w.user_id in ^ids)
          Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)

          if previous do
            attrs =
              previous
              |> Map.from_struct()
              |> Map.drop([:__meta__, :id, :inserted_at, :updated_at])
              |> Map.to_list()

            Repo.update_all(from(s in Rooms.Settings, where: s.id == 1), set: attrs)
          else
            Repo.delete_all(Rooms.Settings)
          end

          Repo.delete_all(Rooms.GameSettings)

          for row <- previous_games,
              do:
                Repo.insert!(
                  struct(Rooms.GameSettings, Map.delete(Map.from_struct(row), :__meta__))
                )

          {:ok, :cleaned}
        end)
      end)

      Enum.each(old, fn
        {k, {:ok, v}} -> Application.put_env(:juegamuchachon, k, v)
        {k, :error} -> Application.delete_env(:juegamuchachon, k)
      end)

      if Process.alive?(clock), do: Agent.stop(clock)
      :ok = Sandbox.mode(Repo, :manual)
    end)

    %{match: match, users: users}
  end

  test "uncommitted settlement cannot mix leaders, counts or own data from different snapshots",
       %{match: match, users: [winner, _]} do
    owner = self()
    handler = "weekly-ranking-settlement-#{Ecto.UUID.generate()}"

    :ok =
      :telemetry.attach(
        handler,
        [:juegamuchachon, :repo, :query],
        fn _, _, meta, _ ->
          if String.starts_with?(meta.query, "UPDATE \"matches\"") and
               String.contains?(meta.query, "\"financial_receipt\"") do
            send(owner, {:settlement_written, self()})

            receive do
              :commit -> :ok
            after
              10_000 -> raise "settlement barrier timeout"
            end
          end
        end,
        nil
      )

    task = Task.async(fn -> Sandbox.unboxed_run(Repo, fn -> Settlements.settle(match.id) end) end)

    try do
      assert_receive {:settlement_written, writer}, 5000
      assert writer == task.pid

      day = match.finished_at |> DateTime.add(-4 * 3600, :second) |> DateTime.to_date()
      selections = [{:weekly, day}, {:daily, day}, {:historical, nil}]

      for _ <- 1..3, {period, anchor} <- selections do
        result = Rankings.standings(period, Scope.for_user(winner), anchor)
        assert result.complete
        assert result.positive_count == 0
        assert result.eligible_count == 0
        assert result.top == []
        assert result.own == nil
      end

      send(writer, :commit)
      assert {:ok, %{status: "settled"}} = Task.await(task, 10_000)

      for {period, anchor} <- selections do
        result = Rankings.standings(period, Scope.for_user(winner), anchor)
        assert result.complete
        assert result.positive_count == 1
        assert result.eligible_count == 2
        assert [result.own |> Map.drop([:state, :outside_leaders])] == result.top
        assert result.own.net_minor == 2000
        assert result.history_starts_at == match.finished_at
        assert result.history_ends_at == match.finished_at
      end
    after
      send(task.pid, :commit)
      :telemetry.detach(handler)
      if Process.alive?(task.pid), do: Task.shutdown(task, :brutal_kill)
    end
  end
end
