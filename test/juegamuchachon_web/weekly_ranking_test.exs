defmodule JuegamuchachonWeb.WeeklyRankingTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{GameFixtures, Games, Rankings, Repo, Rooms, Settlements}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.Match

  defmodule Clock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def set(time), do: Agent.update(__MODULE__, fn _ -> time end)
  end

  setup do
    old =
      Map.new([:clock, :snake_preview_enabled], &{&1, Application.fetch_env(:juegamuchachon, &1)})

    {:ok, clock} = Agent.start_link(fn -> ~U[2026-11-04 12:00:00Z] end, name: Clock)
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      Enum.each(old, fn
        {k, {:ok, v}} -> Application.put_env(:juegamuchachon, k, v)
        {k, :error} -> Application.delete_env(:juegamuchachon, k)
      end)

      if Process.alive?(clock), do: Agent.stop(clock)
    end)

    :ok
  end

  @tag timeout: 120_000
  test "weekly Culebreo sums all signed results before filtering, with complete distinct counts and outside-ten own",
       %{conn: conn} do
    sink = user_fixture(%{username: "Repeated_Loss"})

    winners =
      for i <- 1..12,
          do: user_fixture(%{username: "Leader_#{String.pad_leading(to_string(i), 2, "0")}"})

    for winner <- winners, do: saved_result(conn, [winner, sink])
    [gain_loss, other] = for name <- ~w(Gain_Then_Loss Other), do: user_fixture(%{username: name})
    saved_result(conn, [gain_loss, sink])
    saved_result(conn, [other, gain_loss])
    saved_result(conn, [other, gain_loss])
    [zero, zero_other] = for name <- ~w(Zero Zero_Other), do: user_fixture(%{username: name})
    saved_result(conn, [zero, zero_other], tie: true, release: :adaptive)
    Clock.set(~U[2026-11-04 12:00:00Z])
    own = List.last(winners)
    handler = "ranking-query-cost-#{Ecto.UUID.generate()}"
    owner = self()

    :telemetry.attach(
      handler,
      [:juegamuchachon, :repo, :query],
      fn _, measurements, meta, _ ->
        if String.contains?(meta.query, "pg_current_snapshot"),
          do: send(owner, {:ranking_query, meta.query, meta.params, measurements})
      end,
      nil
    )

    result =
      try do
        Rankings.standings(:weekly, Scope.for_user(own))
      after
        :telemetry.detach(handler)
      end

    assert_receive {:ranking_query, sql, params, measurements}
    refute_receive {:ranking_query, _, _, _}
    %{rows: [[[plan]]]} = Repo.query!("EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) " <> sql, params)

    IO.puts(
      "WEEKLY_RANKING_QUERY_COST " <>
        Jason.encode!(%{
          accounts: 17,
          matches: 16,
          evidence_rows: plan["Plan"]["Actual Rows"],
          sql_ms: System.convert_time_unit(measurements.total_time, :native, :microsecond) / 1000,
          planning_ms: plan["Planning Time"],
          execution_ms: plan["Execution Time"],
          shared_hit_blocks: plan["Plan"]["Shared Hit Blocks"]
        })
    )

    assert result.game_key == "snake-primitive"
    assert result.cohort == "simulated-chapitas-v1"
    assert result.positive_count == 13
    assert result.eligible_count == 17
    assert length(result.top) == 10
    assert Enum.all?(result.top, &(&1.net_minor > 0))
    assert result.own.net_minor == 2000
    assert result.own.position == 2
    assert result.own.state == :positive
    assert result.own.outside_leaders
    assert result.complete
    assert result.cutoff == ~U[2026-11-04 12:00:00Z]
    assert result.starts_at == ~U[2026-11-02 04:00:00.000000Z]
    assert result.ends_at == ~U[2026-11-09 04:00:00.000000Z]
    assert is_binary(result.snapshot)
    assert result.history_starts_at == ~U[2026-11-04 10:00:00.000000Z]

    historical = Rankings.standings(:historical, Scope.for_user(own))
    assert historical.positive_count == 13
    assert historical.eligible_count == 17
    assert length(historical.top) == 10
    assert historical.own.net_minor == 2000
    assert historical.own.outside_leaders

    assert Rankings.standings(:weekly, Scope.for_user(gain_loss)).own == %{
             user_id: gain_loss.id,
             username: gain_loss.username,
             net_minor: -8000,
             position: nil,
             order: nil,
             state: :loss,
             outside_leaders: false
           }

    assert Rankings.standings(:weekly, Scope.for_user(zero)).own.state == :zero
    assert Rankings.standings(:weekly, Scope.for_user(zero)).own.position == nil
    {:ok, zero_view, _} = live(log_in_user(conn, zero), "/ranking")
    assert has_element?(zero_view, "#ranking-own", "Sin beneficio ni pérdida")
    refute has_element?(zero_view, "#ranking-own", "Puesto")
    assert Rankings.standings(:weekly, Scope.for_user(user_fixture())).own == nil

    {:ok, view, html} =
      live(log_in_user(conn, own), "/ranking?user_id=#{sink.id}&game=internal-integration")

    assert has_element?(view, "#ranking[data-game='snake-primitive'][data-period='weekly']")
    assert has_element?(view, "#ranking-counts", "13 de 17")
    assert has_element?(view, "#ranking-own", own.username)
    assert has_element?(view, "#ranking-own", "Fuera de los diez primeros")
    refute html =~ sink.email
    assert view |> element("#ranking-refresh") |> render_click() =~ "Última lectura completa"
    {:ok, anonymous, _} = live(conn, "/ranking?user_id=#{own.id}")
    refute has_element?(anonymous, "#ranking-own")
    authenticated = log_in_user(conn, own)
    Juegamuchachon.Accounts.delete_user_session_token(get_session(authenticated, :user_token))
    {:ok, revoked, _} = live(authenticated, "/ranking?user_id=#{own.id}")
    refute has_element?(revoked, "#ranking-own")
  end

  test "supported old and current releases share identity and saved eligibility survives current verification changes",
       %{conn: conn} do
    a = user_fixture(%{username: "Historical_Culebreo"})
    b = user_fixture()
    saved_result(conn, [a, b], release: :legacy)
    saved_result(conn, [a, b], release: :current)

    Repo.update!(
      Ecto.Changeset.change(a,
        email_verified_at: nil,
        email_verified_address: nil,
        email_verification_source: nil
      )
    )

    Clock.set(~U[2026-11-04 12:00:00Z])
    result = Rankings.standings(:weekly, Scope.for_user(a))
    assert result.positive_count == 1
    assert result.eligible_count == 2
    assert result.own.net_minor > 2000
    assert Enum.map(result.top, & &1.username) == [a.username]
  end

  test "Caracas Monday bounds, signed daily reuse and later settlement attribute the saved finish",
       %{conn: conn} do
    Repo.query!("SET LOCAL TIME ZONE 'Asia/Tokyo'")

    for {name, finish} <- [
          {"Before", ~U[2026-11-02 03:59:59Z]},
          {"Monday", ~U[2026-11-02 04:00:00Z]},
          {"Midnight", ~U[2026-11-04 04:00:00Z]},
          {"Next", ~U[2026-11-09 04:00:00Z]}
        ] do
      saved_result(conn, [user_fixture(%{username: name}), user_fixture()], finish: finish)
    end

    pending =
      saved_result(conn, [user_fixture(%{username: "Delayed"}), user_fixture()],
        finish: ~U[2026-11-03 05:00:00Z],
        settle: false
      )

    Clock.set(~U[2026-11-04 12:00:00Z])
    before = Rankings.standings(:weekly, nil)
    assert Enum.sort(Enum.map(before.top, & &1.username)) == ~w(Midnight Monday)
    assert before.eligible_count == 4
    assert {:ok, _} = Settlements.settle(pending.id)
    after_settlement = Rankings.standings(:weekly, nil)
    assert Enum.sort(Enum.map(after_settlement.top, & &1.username)) == ~w(Delayed Midnight Monday)
    assert after_settlement.eligible_count == 6
    assert Enum.map(Rankings.standings(:daily, nil).top, & &1.username) == ["Midnight"]
  end

  test "fixtures, pending, review, refunds, missing outcomes and untrustworthy finish or financial facts never qualify",
       %{conn: conn} do
    fixture = GameFixtures.game_fixture()
    GameFixtures.Clock.advance(10_000)
    assert {:ok, _} = Juegamuchachon.GameRuntime.advance(fixture.match.id)
    assert {:ok, _} = Settlements.settle(fixture.match.id)

    for corruption <- [
          :outcome,
          :finished_at,
          :runtime_started_at,
          :financial_receipt,
          :contract,
          :review
        ] do
      match = saved_result(conn, [user_fixture(), user_fixture()])

      change =
        case corruption do
          :review -> [status: "pending_settlement", financial_receipt: nil, settled_at: nil]
          :contract -> [contract: Map.put(match.contract, "game_release", "unproven")]
          :finished_at -> [finished_at: DateTime.add(match.finished_at, 1)]
          :outcome -> [outcome: Map.put(match.outcome, "version", 999)]
          :runtime_started_at -> [runtime_started_at: nil, finished_at: nil]
          :financial_receipt -> [financial_receipt: %{"decision" => "settled"}]
        end

      Repo.update!(Ecto.Changeset.change(match, change))
    end

    saved_result(conn, [user_fixture(), user_fixture()], settle: false)
    Clock.set(~U[2026-11-04 12:00:00Z])
    result = Rankings.standings(:weekly, nil)
    assert result.top == []
    assert result.eligible_count == 0
    assert result.history_starts_at == nil
  end

  test "ordinary public view distinguishes no eligible and no positive, zero, loss, absence and read-only refresh",
       %{conn: conn} do
    {:ok, empty, _} = live(conn, "/ranking")
    assert has_element?(empty, "#ranking-empty", "No hay partidas elegibles")
    [a, b] = for _ <- 1..2, do: user_fixture()
    saved_result(conn, [a, b], tie: true)
    Clock.set(~U[2026-11-04 12:00:00Z])
    before_wallets = Repo.all(from w in Juegamuchachon.Wallets.Wallet, order_by: w.user_id)
    before_ops = Repo.all(from o in Juegamuchachon.Wallets.Operation, order_by: o.id)
    {:ok, loss, _} = live(log_in_user(conn, a), "/ranking")
    assert has_element?(loss, "#ranking-empty", "No hay cuentas con beneficio positivo")
    assert has_element?(loss, "#ranking-own", "Pérdida neta acumulada")
    refute has_element?(loss, "#ranking-own", "Puesto")
    for _ <- 1..3, do: loss |> element("#ranking-refresh") |> render_click()

    assert Repo.all(from w in Juegamuchachon.Wallets.Wallet, order_by: w.user_id) ==
             before_wallets

    assert Repo.all(from o in Juegamuchachon.Wallets.Operation, order_by: o.id) == before_ops
    unverified = unconfirmed_user_fixture()
    {:ok, absent, _} = live(log_in_user(conn, unverified), "/ranking?period=unknown")
    assert has_element?(absent, "#ranking-own-empty")
    assert has_element?(absent, "#ranking[data-period='weekly']")
    assert Repo.get(Juegamuchachon.Wallets.Wallet, unverified.id) == nil
  end

  test "fractional shared prizes retain exact signed hundredths and stable tied public names", %{
    conn: conn
  } do
    [beta, alpha, loser] =
      for name <- ~w(Beta Alpha Cent_Loss), do: user_fixture(%{username: name})

    saved_result(conn, [beta, alpha, loser], release: :adaptive_cents, scores: [1, 1, 0])
    Clock.set(~U[2026-11-04 12:00:00Z])
    result = Rankings.standings(:weekly, Scope.for_user(alpha))
    assert result.positive_count == 2
    assert result.eligible_count == 3

    assert Enum.map(result.top, &{&1.username, &1.position, &1.net_minor}) == [
             {"Alpha", 1, 350},
             {"Beta", 1, 350}
           ]

    {:ok, view, _} = live(log_in_user(conn, alpha), "/ranking")
    assert has_element?(view, "#ranking-top", "3,50 chapitas")
    assert has_element?(view, "#ranking-own", "Puesto 1")
    assert Rankings.standings(:weekly, Scope.for_user(loser)).own.net_minor == -5200
  end

  test "untrustworthy operation or participant net excludes the whole result and a valid saved repair revises the read",
       %{conn: conn} do
    [a, b] = for _ <- 1..2, do: user_fixture()
    match = saved_result(conn, [a, b])
    p = Repo.get_by!(Rooms.Participation, match_id: match.id, user_id: a.id)
    operation = Repo.get!(Juegamuchachon.Wallets.Operation, p.settlement_operation_id)
    Clock.set(~U[2026-11-04 12:00:00Z])
    assert Rankings.standings(:weekly, nil).eligible_count == 2
    Repo.update!(Ecto.Changeset.change(operation, status: "failed"))
    assert Rankings.standings(:weekly, nil).eligible_count == 0
    Repo.update!(Ecto.Changeset.change(Repo.reload!(operation), status: "completed"))
    Repo.update!(Ecto.Changeset.change(p, net_minor: p.net_minor + 1))
    assert Rankings.standings(:weekly, nil).eligible_count == 0
    # Only the fixture repairs the authoritative saved fact; ranking reads issue
    # no repair, award or settlement command and discover the next valid snapshot.
    Repo.update!(Ecto.Changeset.change(Repo.reload!(p), net_minor: p.net_minor))
    result = Rankings.standings(:weekly, Scope.for_user(a))
    assert result.eligible_count == 2
    assert result.positive_count == 1
    assert result.own.net_minor == 2000
  end

  test "actual finite Culebreo runtime output qualifies only after its saved finish and settlement",
       %{conn: conn} do
    [a, b] = for _ <- 1..2, do: user_fixture()
    match = saved_result(conn, [a, b], actual_runtime: true)
    Clock.set(~U[2026-11-04 12:00:00Z])
    result = Rankings.standings(:weekly, Scope.for_user(a))
    participation = Repo.get_by!(Rooms.Participation, match_id: match.id, user_id: a.id)
    assert result.eligible_count == 2
    assert result.own.net_minor == participation.net_minor
    assert result.own.net_minor == participation.prize_minor - match.contract["entry_minor"]
    assert match.outcome["elapsed_ms"] == 300_000
  end

  test "database read failure retains only a complete same-period result and retry recovers", %{
    conn: conn
  } do
    saved_result(conn, [user_fixture(), user_fixture()])
    Clock.set(~U[2026-11-04 12:00:00Z])
    {:ok, view, _} = live(conn, "/ranking")
    assert has_element?(view, "#ranking[data-state='complete']")
    complete_rows = view |> element("#ranking-top") |> render()
    Repo.query!("ALTER TABLE matches RENAME TO ranking_temporarily_unavailable")
    view |> element("#ranking-refresh") |> render_click()
    assert has_element?(view, "#ranking[data-state='stale']")
    assert has_element?(view, "#ranking-stale")
    assert view |> element("#ranking-top") |> render() == complete_rows
    {:ok, unavailable, _} = live(conn, "/ranking?period=daily")
    assert has_element?(unavailable, "#ranking-unavailable")
    refute has_element?(unavailable, "#ranking-counts")
    refute has_element?(unavailable, "#ranking-empty")
    view |> element("#ranking-daily") |> render_click()
    assert has_element?(view, "#ranking-unavailable")
    refute has_element?(view, "#ranking-top")
    Repo.query!("ALTER TABLE ranking_temporarily_unavailable RENAME TO matches")
    view |> element("#ranking-refresh") |> render_click()
    assert has_element?(view, "#ranking-recovered")
    assert has_element?(view, "#ranking-counts", "1 de 2")
  end

  @tag :ticket101
  test "Historico discloses only validated available history and reuses full signed own semantics",
       %{conn: conn} do
    [a, b, zero, other] =
      for name <- ~w(History_Gain History_Loss History_Zero History_Other),
          do: user_fixture(%{username: name})

    earliest = ~U[2026-10-12 04:00:00.000000Z]
    invalid = saved_result(conn, [a, b], finish: ~U[2026-10-05 04:00:00Z])
    saved_result(conn, [a, b], finish: earliest, release: :legacy)
    saved_result(conn, [b, a], finish: ~U[2026-11-04 10:00:00Z], release: :current)
    saved_result(conn, [b, a], finish: ~U[2026-11-04 10:00:00Z])

    saved_result(conn, [zero, other],
      finish: ~U[2026-10-19 04:00:00Z],
      release: :adaptive,
      tie: true
    )

    saved_result(conn, [user_fixture(), user_fixture()],
      finish: ~U[2026-09-01 10:00:00Z],
      settle: false
    )

    saved_result(conn, [a, b], finish: ~U[2026-11-09 10:00:00Z])
    Repo.update!(Ecto.Changeset.change(invalid, financial_receipt: %{"decision" => "settled"}))
    Clock.set(~U[2026-11-04 12:00:00Z])

    history = Rankings.standings(:historical, Scope.for_user(a))
    assert history.period == :historical
    assert history.starts_at == earliest
    assert history.ends_at == history.cutoff
    assert history.history_starts_at == earliest
    assert history.history_ends_at == ~U[2026-11-04 10:00:00.000000Z]
    assert history.first_day == ~D[2026-10-12]
    assert history.last_day == ~D[2026-11-04]
    assert history.positive_count == 0
    assert history.eligible_count == 4
    assert history.top == []
    assert history.own.net_minor == -8000
    assert history.own.state == :loss
    assert history.own.position == nil
    assert Rankings.standings(:historical, Scope.for_user(zero)).own.state == :zero
    assert Rankings.standings(:historical, Scope.for_user(user_fixture())).own == nil

    {:ok, view, html} = live(log_in_user(conn, a), "/ranking?period=historical&user_id=#{b.id}")
    assert has_element?(view, "#ranking[data-period='historical']")
    assert has_element?(view, "#ranking-historical[aria-current='page']")
    assert has_element?(view, "#ranking-history", "12/10/2026")
    assert has_element?(view, "#ranking-history", "04/11/2026")
    assert has_element?(view, "#ranking-history", "No acredita una historia completa anterior")
    assert has_element?(view, "#ranking-counts", "0 de 4")
    assert has_element?(view, "#ranking-own", "History_Gain")
    assert has_element?(view, "#ranking-own", "Pérdida neta acumulada")
    refute html =~ a.email
    refute html =~ b.email
    {:ok, anonymous, _} = live(conn, "/ranking?period=historical&user_id=#{a.id}")
    refute has_element?(anonymous, "#ranking-own")
  end

  @tag :ticket101
  test "an earlier Caracas day and Monday week refresh after later settlement and valid saved correction",
       %{conn: conn} do
    Repo.query!("SET LOCAL TIME ZONE 'Asia/Tokyo'")

    [before, monday, midnight, delayed, sink] =
      for name <- ~w(Old_Sunday Exact_Monday Exact_Midnight Delayed_Old Loss_Sink),
          do: user_fixture(%{username: name})

    saved_result(conn, [before, sink], finish: ~U[2026-11-02 03:59:59Z])
    saved_result(conn, [monday, sink], finish: ~U[2026-11-02 04:00:00Z])
    saved_result(conn, [midnight, sink], finish: ~U[2026-11-04 04:00:00Z])
    pending = saved_result(conn, [delayed, sink], finish: ~U[2026-11-01 12:00:00Z], settle: false)
    Clock.set(~U[2026-11-04 12:00:00Z])
    {:ok, view, _} = live(log_in_user(conn, delayed), "/ranking?period=daily&day=2026-11-01")
    assert has_element?(view, "#ranking-period", "01/11/2026")
    assert has_element?(view, "#ranking-counts", "1 de 2")
    assert has_element?(view, "#ranking-own-empty")
    Clock.set(~U[2026-11-09 04:00:00Z])
    assert {:ok, _} = Settlements.settle(pending.id)
    view |> element("#ranking-refresh") |> render_click()
    assert has_element?(view, "#ranking-period", "01/11/2026")
    assert has_element?(view, "#ranking-counts", "2 de 3")
    assert has_element?(view, "#ranking-own", "Delayed_Old")
    assert has_element?(view, "#ranking-own", "20 chapitas")
    assert Rankings.standings(:daily, nil).eligible_count == 0
    old_week = Rankings.standings(:weekly, Scope.for_user(delayed), ~D[2026-11-01])
    assert old_week.first_day == ~D[2026-10-26]
    assert old_week.last_day == ~D[2026-11-01]
    assert old_week.starts_at == ~U[2026-10-26 04:00:00.000000Z]
    assert old_week.ends_at == ~U[2026-11-02 04:00:00.000000Z]
    assert old_week.own.net_minor == 2000
    assert Enum.sort(Enum.map(old_week.top, & &1.username)) == ~w(Delayed_Old Old_Sunday)

    assert Rankings.standings(:daily, nil, ~D[2026-11-02]).top |> Enum.map(& &1.username) == [
             "Exact_Monday"
           ]

    assert Rankings.standings(:daily, nil, ~D[2026-11-04]).top |> Enum.map(& &1.username) == [
             "Exact_Midnight"
           ]

    p = Repo.get_by!(Rooms.Participation, match_id: pending.id, user_id: delayed.id)
    Repo.update!(Ecto.Changeset.change(p, net_minor: p.net_minor + 1))
    view |> element("#ranking-refresh") |> render_click()
    assert has_element?(view, "#ranking-counts", "1 de 2")
    assert has_element?(view, "#ranking-own-empty")
    # The controlled fixture repairs stored evidence; the reader never repairs money.
    Repo.update!(Ecto.Changeset.change(Repo.reload!(p), net_minor: p.net_minor))
    before_reads = financial_facts()
    view |> element("#ranking-refresh") |> render_click()
    assert has_element?(view, "#ranking-counts", "2 de 3")
    assert has_element?(view, "#ranking-period", "01/11/2026")
    assert financial_facts() == before_reads
  end

  @tag :ticket101
  test "selection bounds are canonical and history is unknown when no qualifying record exists",
       %{conn: conn} do
    empty = Rankings.standings(:historical, nil)
    assert empty.first_day == nil
    assert empty.last_day == nil
    assert empty.starts_at == nil
    assert empty.history_starts_at == nil
    assert empty.history_ends_at == nil
    {:ok, empty_view, _} = live(conn, "/ranking?period=historical")
    assert has_element?(empty_view, "#ranking-history", "No hay historial elegible disponible")
    refute has_element?(empty_view, "#ranking-previous")
    refute has_element?(empty_view, "#ranking-next")

    saved_result(conn, [user_fixture(), user_fixture()], finish: ~U[2026-10-14 04:00:00Z])
    Clock.set(~U[2026-11-04 12:00:00Z])
    assert Rankings.anchor("nonsense") == nil
    assert Rankings.anchor("2026-02-30") == nil
    assert Rankings.anchor(%{"injected" => "day"}) == nil
    assert Rankings.standings(:daily, nil, Rankings.anchor("invalid")).first_day == ~D[2026-11-04]
    assert Rankings.standings(:daily, nil, ~D[2099-01-01]).first_day == ~D[2026-11-04]
    assert Rankings.standings(:weekly, nil, ~D[2026-01-01]).first_day == ~D[2026-10-12]
    assert Rankings.standings(:daily, nil, ~D[2026-01-01]).first_day == ~D[2026-10-14]
    {:ok, oldest, _} = live(conn, "/ranking?period=weekly&day=2026-01-01")
    assert has_element?(oldest, "#ranking-period", "12/10/2026")
    refute has_element?(oldest, "#ranking-previous")
    assert has_element?(oldest, "#ranking-next[href*='2026-10-19']")
    oldest |> element("#ranking-next") |> render_click()
    assert has_element?(oldest, "#ranking-period", "19/10/2026")
    assert has_element?(oldest, "#ranking-counts", "0 de 0")

    for selector <- ~w(historical daily weekly historical) do
      oldest |> element("#ranking-#{selector}") |> render_click()
      assert has_element?(oldest, "#ranking[data-period='#{selector}'][data-state='complete']")
    end

    assert has_element?(oldest, "#ranking-counts", "1 de 2")
    assert has_element?(oldest, "#ranking-history", "14/10/2026")
  end

  @tag :ticket101
  test "historical failure keeps only its exact selected complete data and scope changes discard it",
       %{conn: conn} do
    saved_result(conn, [user_fixture(%{username: "Old_Leader"}), user_fixture()],
      finish: ~U[2026-10-14 04:00:00Z]
    )

    Clock.set(~U[2026-11-04 12:00:00Z])
    {:ok, view, _} = live(conn, "/ranking?period=historical")
    old_rows = view |> element("#ranking-top") |> render()
    old_freshness = view |> element("#ranking-freshness") |> render()
    Repo.query!("ALTER TABLE matches RENAME TO ranking_temporarily_unavailable")
    view |> element("#ranking-refresh") |> render_click()
    assert has_element?(view, "#ranking-stale")
    assert view |> element("#ranking-top") |> render() == old_rows
    assert view |> element("#ranking-freshness") |> render() == old_freshness
    view |> element("#ranking-daily") |> render_click()
    assert has_element?(view, "#ranking-unavailable")
    refute has_element?(view, "#ranking-counts")
    refute has_element?(view, "#ranking-history")
    view |> element("#ranking-historical") |> render_click()
    assert has_element?(view, "#ranking-unavailable")
    refute has_element?(view, "#ranking-top")
    Repo.query!("ALTER TABLE ranking_temporarily_unavailable RENAME TO matches")
    view |> element("#ranking-refresh") |> render_click()
    assert has_element?(view, "#ranking-recovered")
    assert view |> element("#ranking-top") |> render() == old_rows
    view |> element("#ranking-daily") |> render_click()
    assert has_element?(view, "#ranking-empty", "No hay partidas elegibles")
    assert has_element?(view, "#ranking[data-period='daily'][data-state='complete']")
    refute has_element?(view, "#ranking-top")
  end

  @tag :ticket101
  @tag timeout: 180_000
  test "weekly and full-history query costs disclose the same single-query provenance workload",
       %{conn: conn} do
    sinks = for i <- 1..2, do: user_fixture(%{username: "Cost_Sink_#{i}"})
    winners = for week <- 0..6, do: user_fixture(%{username: "Cost_Week_#{week}"})

    for {winner, week} <- Enum.with_index(winners), repetition <- 1..4 do
      sink = Enum.at(sinks, rem(repetition, 2))

      saved_result(conn, [winner, sink],
        finish: DateTime.add(~U[2026-11-04 10:00:00Z], -week * 7 * 86400, :second)
      )
    end

    Clock.set(~U[2026-11-04 12:00:00Z])

    for period <- [:weekly, :historical] do
      handler = "ranking-101-cost-#{Ecto.UUID.generate()}"
      owner = self()

      :telemetry.attach(
        handler,
        [:juegamuchachon, :repo, :query],
        fn _, measurements, meta, _ ->
          if String.contains?(meta.query, "pg_current_snapshot"),
            do: send(owner, {:ranking_101_query, meta.query, meta.params, measurements})
        end,
        nil
      )

      result =
        try do
          Rankings.standings(period, Scope.for_user(hd(winners)))
        after
          :telemetry.detach(handler)
        end

      assert_receive {:ranking_101_query, sql, params, measurements}
      refute_receive {:ranking_101_query, _, _, _}
      %{rows: [[[plan]]]} = Repo.query!("EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) " <> sql, params)

      IO.puts(
        "RANKING_101_QUERY_COST " <>
          Jason.encode!(%{
            period: period,
            accounts: 9,
            matches: 28,
            weeks: 7,
            evidence_rows: plan["Plan"]["Actual Rows"],
            sql_ms:
              System.convert_time_unit(measurements.total_time, :native, :microsecond) / 1000,
            planning_ms: plan["Planning Time"],
            execution_ms: plan["Execution Time"],
            shared_hit_blocks: plan["Plan"]["Shared Hit Blocks"]
          })
      )

      assert result.eligible_count == if(period == :weekly, do: 3, else: 9)
      assert result.positive_count == if(period == :weekly, do: 1, else: 7)
      assert result.own.net_minor == 8000
    end
  end

  defp financial_facts do
    for module <- [
          Juegamuchachon.Wallets.Wallet,
          Juegamuchachon.Wallets.Operation,
          Juegamuchachon.Wallets.Entry,
          Rooms.Participation,
          Rooms.Match
        ],
        into: %{} do
      keys = module.__schema__(:primary_key)
      {module, Repo.all(from row in module, order_by: ^keys)}
    end
  end

  defp saved_result(conn, users, opts \\ []) do
    finish = Keyword.get(opts, :finish, ~U[2026-11-04 10:00:00Z]) |> DateTime.truncate(:second)
    Clock.set(DateTime.add(finish, -300, :second))

    {:ok, room} =
      case Keyword.get(opts, :release, :legacy) do
        :legacy ->
          Rooms.open_snake_preview_room()

        :adaptive ->
          Rooms.open_snake_adaptive_room(%{entry_minor: 100, fee_basis_points: 0, max_players: 2})

        :adaptive_cents ->
          Rooms.open_snake_adaptive_room(%{max_players: 3})

        :current ->
          Repo.transact(fn ->
            gate = Rooms.lock_gate!()
            settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
            Repo.update!(Ecto.Changeset.change(settings, max_players: 2))
            {:ok, :configured}
          end)

          Rooms.open_game_room("snake-primitive")
      end

    players =
      for user <- users do
        player = log_in_user(conn, user)

        assert post(player, "/saldo/recargas", %{
                 "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "300"}
               })
               |> redirected_to() == "/saldo"

        assert {:ok, _} =
                 Juegamuchachon.GameFixtures.reserve_saved_snake(player, room.id, %{
                   "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
                 })

        player
      end

    views =
      for player <- players do
        {:ok, view, _} =
          live(
            Juegamuchachon.GameFixtures.connect_saved_snake(player, room.id),
            "/salas/#{room.id}"
          )

        view
      end

    match = Repo.get_by!(Match, room_id: room.id)

    Enum.each(views, &GenServer.stop(&1.pid))

    outcome = %{
      "version" => 1,
      "rules_version" => match.contract["rules_version"],
      "payout_version" => match.contract["payout_version"],
      "elapsed_ms" => match.contract["duration_ms"],
      "players" =>
        Juegamuchachon.Games.SnakeProfile.ranked(
          Enum.with_index(users, fn u, i ->
            score =
              cond do
                Keyword.has_key?(opts, :scores) -> Enum.at(opts[:scores], i)
                Keyword.get(opts, :tie) -> 0
                true -> length(users) - i - 1
              end

            {u.id, score}
          end)
        )
    }

    Clock.set(DateTime.add(finish, 60, :second))

    saved =
      if Keyword.get(opts, :actual_runtime, false) do
        token = get_session(hd(players), :user_token)
        {:ok, identity} = Games.authenticate(token)

        assert {:ok, _} =
                 Juegamuchachon.GameRuntime.input(identity, match.id, %{
                   "seq" => 1,
                   "angle" => 0.0
                 })

        Juegamuchachon.GameFixtures.Clock.advance(300_000)

        assert {:ok, %{"status" => "pending_settlement"}} =
                 Juegamuchachon.GameRuntime.advance(match.id)

        Repo.get!(Match, match.id)
      else
        {:ok, saved} = Games.save_outcome(match.id, match.runtime_instance_id, outcome)
        saved
      end

    if Keyword.get(opts, :settle, true) do
      {:ok, settled} = Settlements.settle(saved.id)
      settled
    else
      saved
    end
  end
end
