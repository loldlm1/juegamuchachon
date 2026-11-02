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

  test "public ranking defaults to today and selects the Monday week without an all-time view", %{
    conn: conn
  } do
    {:ok, view, html} = live(conn, "/ranking")
    assert html =~ "Ranking de ganancias"
    assert has_element?(view, "#ranking[data-period='daily']")

    assert has_element?(
             view,
             "#ranking-empty",
             "Todavía no hay partidas liquidadas en este período"
           )

    assert has_element?(view, "#ranking-period", "04/11/2026")
    refute html =~ "Histórico"
    view |> element("#ranking-weekly") |> render_click()
    assert_patch(view, "/ranking?period=weekly")
    assert has_element?(view, "#ranking[data-period='weekly']")
    assert has_element?(view, "#ranking-period", "02/11/2026")
    {:ok, invalid, _} = live(conn, "/ranking?period=all&user_id=1&environment=production")
    assert has_element?(invalid, "#ranking[data-period='daily']")
    refute has_element?(invalid, "#ranking-own")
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
    assert has_element?(previous, "#ranking-top", actor.user.username)
    assert has_element?(previous, "#ranking-top", "-1,50 chapitas")
  end

  test "Caracas days include midnight and exclude the following midnight; weeks begin Monday", %{
    conn: conn
  } do
    Repo.query!("SET LOCAL TIME ZONE 'Asia/Tokyo'")

    for {label, finish} <- [
          {"Before_Day", ~U[2026-11-04 03:59:59Z]},
          {"At_Day", ~U[2026-11-04 04:00:00Z]},
          {"After_Day", ~U[2026-11-05 04:00:00Z]},
          {"Before_Week", ~U[2026-11-02 03:59:59Z]},
          {"At_Week", ~U[2026-11-02 04:00:00Z]},
          {"After_Week", ~U[2026-11-09 04:00:00Z]}
        ] do
      saved_result([user_fixture(%{username: label}), user_fixture()], finish)
    end

    WallClock.set(~U[2026-11-04 12:00:00Z])
    {:ok, view, _} = live(conn, "/ranking")
    assert has_element?(view, "#ranking-top", "At_Day")

    for label <- ~w(Before_Day After_Day Before_Week At_Week After_Week),
        do: refute(has_element?(view, "#ranking-top", label))

    view |> element("#ranking-weekly") |> render_click()

    for label <- ~w(Before_Day At_Day After_Day At_Week),
        do: assert(has_element?(view, "#ranking-top", label))

    for label <- ~w(Before_Week After_Week),
        do: refute(has_element?(view, "#ranking-top", label))

    WallClock.set(~U[2026-11-02 03:59:59Z])
    {:ok, sunday, _} = live(conn, "/ranking?period=weekly")
    assert has_element?(sunday, "#ranking-period", "26/10/2026")
    assert has_element?(sunday, "#ranking-top", "Before_Week")
    refute has_element?(sunday, "#ranking-top", "At_Week")
  end

  test "net sums share ranks, retain exact cents, zero and negatives, and sort tied usernames", %{
    conn: conn
  } do
    [beta, alpha, zero, loser] =
      users = Enum.map(~w(Beta Alpha Zero Loser), &user_fixture(%{username: &1}))

    finish = ~U[2026-11-04 10:00:00Z]

    saved_result(users, finish,
      scores: %{alpha.id => 1, beta.id => 1},
      entry_minor: 1001,
      fee_basis_points: 0
    )

    saved_result([zero, loser], finish,
      scores: %{zero.id => 1},
      entry_minor: 1001,
      fee_basis_points: 0
    )

    WallClock.set(~U[2026-11-04 12:00:00Z])
    {:ok, view, html} = live(log_in_user(conn, zero), "/ranking")

    assert ranking_rows(view) == [
             {"1", "Alpha", "10,01 chapitas"},
             {"1", "Beta", "10,01 chapitas"},
             {"3", "Zero", "0 chapitas"},
             {"4", "Loser", "-20,02 chapitas"}
           ]

    assert has_element?(view, "#ranking-own", "Puesto 3")
    for user <- users, do: refute(html =~ user.email)
  end

  test "top ten is bounded and the authenticated own position cannot be selected by a query parameter",
       %{conn: conn} do
    users =
      for i <- 1..12,
          do: user_fixture(%{username: "Rank_#{String.pad_leading(to_string(i), 2, "0")}"})

    saved_result(users, ~U[2026-11-04 10:00:00Z])
    WallClock.set(~U[2026-11-04 12:00:00Z])
    own = List.last(users)

    {:ok, view, _} =
      live(log_in_user(conn, own), "/ranking?user_id=#{hd(users).id}&environment=other")

    assert length(ranking_rows(view)) == 10

    assert Enum.map(ranking_rows(view), &elem(&1, 1)) ==
             Enum.map(Enum.take(users, 10), & &1.username)

    refute has_element?(view, "#ranking-top", own.username)
    assert has_element?(view, "#ranking-own", own.username)
    assert has_element?(view, "#ranking-own", "Puesto 1")
    assert has_element?(view, "#ranking-own", "-1,50 chapitas")
    {:ok, anonymous, _} = live(conn, "/ranking?user_id=#{own.id}")
    refute has_element?(anonymous, "#ranking-own")
  end

  test "legacy username completion reveals only the chosen public name and never an email fallback",
       %{conn: conn} do
    user = user_fixture(%{username: "Future_Name"})
    saved_result([user, user_fixture()], ~U[2026-11-04 10:00:00Z])
    user = Repo.update!(Ecto.Changeset.change(user, username: nil))
    WallClock.set(~U[2026-11-04 12:00:00Z])
    conn = log_in_user(conn, user)
    {:ok, view, html} = live(conn, "/ranking")
    assert has_element?(view, "#ranking-complete-username a[href='/users/username']")
    refute html =~ user.email
    refute has_element?(view, "#ranking-top", "Future_Name")
    response = post(conn, "/users/username", %{"user" => %{"username" => "Chosen_Name"}})
    assert redirected_to(response) == "/"
    {:ok, completed, html} = live(recycle(response), "/ranking")
    assert has_element?(completed, "#ranking-own", "Chosen_Name")
    refute html =~ user.email
    refute has_element?(completed, "#ranking-complete-username")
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
             "Aún no tienes partidas liquidadas en este período"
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

  test "historical settled gains remain visible during mail outage and changed current eligibility",
       %{conn: conn} do
    user = user_fixture(%{username: "Durable_Result"})
    settled = saved_result([user, user_fixture()], ~U[2026-11-04 10:00:00Z])
    Application.put_env(:juegamuchachon, Juegamuchachon.Mailer, adapter: UnavailableMail)

    Repo.update!(
      Ecto.Changeset.change(user,
        email_verified_at: nil,
        email_verified_address: nil,
        email_verification_source: nil
      )
    )

    WallClock.set(~U[2026-11-04 12:00:00Z])
    {:ok, view, _} = live(conn, "/ranking")
    assert has_element?(view, "#ranking-top", "Durable_Result")
    assert Repo.get!(Rooms.Match, settled.id).financial_receipt == settled.financial_receipt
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

  test "unverified players may browse their empty position without creating a wallet", %{
    conn: conn
  } do
    user = unconfirmed_user_fixture()
    assert Repo.get(Juegamuchachon.Wallets.Wallet, user.id) == nil
    {:ok, view, _} = live(log_in_user(conn, user), "/ranking")
    assert has_element?(view, "#ranking-own-empty")
    assert Repo.get(Juegamuchachon.Wallets.Wallet, user.id) == nil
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

  defp ranking_rows(view) do
    view
    |> render()
    |> LazyHTML.from_document()
    |> LazyHTML.query("#ranking-top tbody tr")
    |> Enum.map(fn row ->
      [rank, username, net] =
        row |> LazyHTML.query("td") |> Enum.map(&(LazyHTML.text(&1) |> String.trim()))

      {rank, username, net}
    end)
  end
end
