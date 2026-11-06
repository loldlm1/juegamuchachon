defmodule JuegamuchachonWeb.RankingTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{GameFixtures, GameRuntime, Games, Repo, Rooms, Settlements}

  defmodule UnavailableMail do
    use Swoosh.Adapter
    def deliver(_email, _config), do: {:error, :delivery_failed}
  end

  defmodule WallClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def set(time), do: Agent.update(__MODULE__, fn _ -> time end)
  end

  defmodule LaunchClock do
    @behaviour Juegamuchachon.GameRuntime.Clock
    def monotonic_ms do
      # The runtime starts after the room transaction, not at room.started_at.
      if GameFixtures.Clock.monotonic_ms() == 0,
        do: WallClock.set(~U[2026-11-01 03:59:55Z])

      GameFixtures.Clock.monotonic_ms()
    end
  end

  setup do
    previous = Application.fetch_env(:juegamuchachon, :clock)
    previous_recovery = Application.fetch_env(:juegamuchachon, :game_recovery_enabled)
    previous_mail = Application.fetch_env!(:juegamuchachon, Juegamuchachon.Mailer)
    # A named clock is shared by HTTP, LiveView and the supervised runtime.
    {:ok, pid} = Agent.start_link(fn -> ~U[2026-11-04 12:00:00Z] end, name: WallClock)
    Application.put_env(:juegamuchachon, :clock, WallClock)

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :clock, value)
        :error -> Application.delete_env(:juegamuchachon, :clock)
      end

      case previous_recovery do
        {:ok, value} -> Application.put_env(:juegamuchachon, :game_recovery_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :game_recovery_enabled)
      end

      if Process.alive?(pid), do: Agent.stop(pid)
      Application.put_env(:juegamuchachon, Juegamuchachon.Mailer, previous_mail)
    end)

    GameFixtures.runtime_setup()
    :ok
  end

  test "actual finite runtime finish survives delayed persistence and settlement without using room start",
       %{conn: conn} do
    WallClock.set(~U[2026-11-01 03:59:40Z])
    Application.put_env(:juegamuchachon, :game_clock, LaunchClock)
    handler = "ranking-runtime-start-#{Ecto.UUID.generate()}"

    # Model a delayed roster read after the runtime's monotonic start. Observe
    # durable timing, without inspecting a session's private process state.
    :telemetry.attach(
      handler,
      [:juegamuchachon, :repo, :query],
      fn _, _, meta, _ ->
        if String.contains?(meta.query, ~s(FROM "room_participations")) and
             WallClock.utc_now() == ~U[2026-11-01 03:59:55Z],
           do: WallClock.set(~U[2026-11-01 04:00:20Z])
      end,
      nil
    )

    on_exit(fn -> :telemetry.detach(handler) end)
    fixture = GameFixtures.game_fixture()
    actor = hd(fixture.actors)
    running = Repo.get!(Rooms.Match, fixture.match.id)
    assert running.started_at == ~U[2026-11-01 03:59:40Z]
    assert Map.get(running, :runtime_started_at) == ~U[2026-11-01 03:59:55.000000Z]
    assert Map.get(running, :finished_at) == nil
    assert WallClock.utc_now() == ~U[2026-11-01 04:00:20Z]

    assert {:error, :not_launchable} =
             Games.start_runtime(running.id, Ecto.UUID.generate(), ~U[2026-11-02 00:00:00Z])

    assert {:error, :not_launchable} =
             Games.start_runtime(
               running.id,
               running.runtime_instance_id,
               ~U[2026-11-02 00:00:00Z]
             )

    assert {:error, :invalid_input} =
             GameRuntime.input(actor.identity, running.id, %{
               "seq" => 1,
               "action" => "right",
               "finished_at" => "2026-11-02T00:00:00Z"
             })

    WallClock.set(~U[2026-11-02 06:00:00Z])
    GameFixtures.Clock.advance(100_000)

    assert {:ok, %{"status" => "pending_settlement", "outcome" => outcome}} =
             GameRuntime.advance(fixture.match.id)

    saved = Repo.get!(Rooms.Match, fixture.match.id)
    assert Map.get(saved, :finished_at) == ~U[2026-11-01 04:00:05.000000Z]
    assert saved.outcome_saved_at == ~U[2026-11-02 06:00:00Z]
    WallClock.set(~U[2026-11-01 12:00:00Z])
    {:ok, pending, _} = live(conn, "/ranking?period=weekly")
    assert has_element?(pending, "#ranking-empty")
    WallClock.set(~U[2026-11-03 06:00:00Z])
    assert {:ok, settled} = Settlements.settle(saved.id)
    assert settled.finished_at == saved.finished_at
    assert {:ok, ^settled} = Games.save_outcome(saved.id, saved.runtime_instance_id, outcome)
    {:ok, current, _} = live(conn, "/ranking?period=weekly")
    assert has_element?(current, "#ranking-empty")
    WallClock.set(~U[2026-11-01 12:00:00Z])
    {:ok, previous, _} = live(conn, "/ranking")
    assert has_element?(previous, "#ranking-empty")
    refute has_element?(previous, "#ranking-top", actor.user.username)
  end

  test "ranking is read-only and excludes nonmatch activity, incomplete/refunded games and old results without finish provenance",
       %{conn: conn} do
    settled =
      saved_result(
        [user_fixture(%{username: "Historical"}), user_fixture()],
        ~U[2026-11-04 10:00:00Z]
      )

    Repo.update_all(from(m in Rooms.Match, where: m.id == ^settled.id),
      set: [runtime_started_at: nil, finished_at: nil]
    )

    pending =
      saved_result(
        [user_fixture(%{username: "Pending"}), user_fixture()],
        ~U[2026-11-04 10:00:00Z],
        settle: false
      )

    GameFixtures.restart()
    interrupted = GameFixtures.game_fixture()
    GameFixtures.restart()
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    assert {:ok, %{status: "refunded"}} = Juegamuchachon.Recovery.recover(interrupted.match.id)
    assert Repo.get!(Rooms.Match, interrupted.match.id).finished_at == nil
    Application.put_env(:juegamuchachon, :game_recovery_enabled, false)
    active = GameFixtures.game_fixture()
    user = user_fixture()
    scope = Juegamuchachon.Accounts.Scope.for_user(user)

    {:ok, _} =
      Juegamuchachon.Wallets.recharge(scope, %{
        "amount" => "100,00",
        "operation_id" => Ecto.UUID.generate()
      })

    {:ok, _} =
      Juegamuchachon.Payments.request_withdrawal(scope, %{
        "amount" => "1,00",
        "operation_id" => Ecto.UUID.generate()
      })

    before_wallets = Repo.all(from w in Juegamuchachon.Wallets.Wallet, order_by: w.user_id)
    before_ops = Repo.all(from o in Juegamuchachon.Wallets.Operation, order_by: o.id)
    WallClock.set(~U[2026-11-04 12:00:00Z])
    {:ok, view, _} = live(log_in_user(conn, user), "/ranking")
    assert has_element?(view, "#ranking-empty")

    assert has_element?(
             view,
             "#ranking-own-empty",
             "Aún no tienes partidas elegibles liquidadas en este período"
           )

    assert Repo.get!(Rooms.Match, active.match.id).status == "running"
    assert Repo.get!(Rooms.Match, pending.id).status == "pending_settlement"
    assert Repo.get!(Rooms.Match, settled.id).financial_receipt == settled.financial_receipt

    assert Repo.all(from w in Juegamuchachon.Wallets.Wallet, order_by: w.user_id) ==
             before_wallets

    assert Repo.all(from o in Juegamuchachon.Wallets.Operation, order_by: o.id) == before_ops
    assert html_response(get(log_in_user(conn, user), "/practica/integracion"), 200) =~ "Práctica"
    {:ok, after_practice, _} = live(conn, "/ranking")
    assert has_element?(after_practice, "#ranking-empty")
  end

  test "old running outcomes remain settleable and readable without fabricating finish provenance",
       %{conn: conn} do
    [user, other] = [user_fixture(), user_fixture()]
    settled = saved_result([user, other], ~U[2026-11-04 10:00:00Z], legacy_timing: true)
    assert settled.runtime_started_at == nil
    assert settled.finished_at == nil

    assert {:ok, ^settled} =
             Games.save_outcome(settled.id, settled.runtime_instance_id, settled.outcome)

    assert {:ok, ^settled} = Settlements.settle(settled.id)
    WallClock.set(~U[2026-11-04 12:00:00Z])
    {:ok, result, _} = live(log_in_user(conn, user), "/partidas/#{settled.id}/resultado")
    assert has_element?(result, "#match-prize", "8,50 chapitas")
    {:ok, ranking, _} = live(conn, "/ranking")
    assert has_element?(ranking, "#ranking-empty")
  end

  defp saved_result(users, finish, opts \\ []) do
    WallClock.set(DateTime.add(finish, -10, :second))
    fixture = GameFixtures.game_fixture(Keyword.merge(opts, users: users, max: length(users)))

    if Keyword.get(opts, :legacy_timing, false),
      do:
        Repo.update_all(from(m in Rooms.Match, where: m.id == ^fixture.match.id),
          set: [runtime_started_at: nil]
        )

    scores = Keyword.get(opts, :scores, %{})

    players =
      users
      |> Enum.sort_by(&{-Map.get(scores, &1.id, 0), &1.id})
      |> Enum.with_index(1)
      |> Enum.map(fn {user, rank} ->
        %{"user_id" => user.id, "score" => Map.get(scores, user.id, 0), "rank" => rank}
      end)

    outcome = %{
      "version" => 1,
      "rules_version" => fixture.match.contract["rules_version"],
      "payout_version" => fixture.match.contract["payout_version"],
      "elapsed_ms" => 10_000,
      "players" => players
    }

    WallClock.set(DateTime.add(finish, 60, :second))

    {:ok, saved} =
      Games.save_outcome(fixture.match.id, fixture.match.runtime_instance_id, outcome)

    if Keyword.get(opts, :settle, true) do
      {:ok, settled} = Settlements.settle(saved.id)
      settled
    else
      saved
    end
  end
end
