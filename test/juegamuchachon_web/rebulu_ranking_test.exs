defmodule JuegamuchachonWeb.RebuluRankingTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Games, Rankings, RebuluFixtures, Repo, Rooms, Settlements, Wallets}
  alias Juegamuchachon.Accounts.Scope

  setup do
    RebuluFixtures.setup()
    set_time(~U[2026-11-04 12:00:00Z])
    :ok
  end

  test "explicit allowlisted game scopes cannot fall back to another game" do
    assert Rankings.game(nil) == "snake-primitive"
    assert Rankings.game("snake-primitive") == "snake-primitive"
    assert Rankings.game("rebulu") == "rebulu"

    for invalid <- ["bolas", "internal-integration", "Rebulú", "", :rebulu, %{}] do
      assert Rankings.game(invalid) == nil
      assert Rankings.read(:weekly, nil, nil, invalid) == {:error, :unsupported_game}
    end

    assert {:ok, %{game_key: "rebulu", top: [], eligible_count: 0}} =
             Rankings.read(:weekly, nil, nil, "rebulu")

    assert {:ok, %{game_key: "snake-primitive", top: []}} = Rankings.read(:weekly, nil)
  end

  test "validated Rebulú saved results remain scoped and readable when current play is disabled",
       %{conn: conn} do
    [a, b] = users(~w(Rebulu_Winner Rebulu_Loser))
    saved_result(conn, [a, b])
    set_time(~U[2026-11-04 12:00:00Z])
    Application.put_env(:juegamuchachon, :rebulu_enabled, false)

    result = Rankings.standings(:weekly, Scope.for_user(a), nil, "rebulu")
    assert result.game_key == "rebulu"
    assert result.eligibility == "saved-rebulu-settlement-v1"
    assert result.eligible_count == 2
    assert result.positive_count == 1
    assert Enum.map(result.top, &{&1.username, &1.net_minor}) == [{a.username, 2000}]
    assert result.own.net_minor == 2000
    assert Rankings.standings(:historical, nil).eligible_count == 0
    assert Rankings.standings(:daily, Scope.for_user(b), nil, "rebulu").own.net_minor == -5000
    assert Rankings.standings(:historical, nil, nil, "rebulu").own == nil
    assert result.read_at && result.snapshot && result.complete
  end

  @tag timeout: 120_000
  test "signed Rebulú totals precede positive filtering and own zero loss or outside-ten remains private",
       %{conn: conn} do
    sink = user_fixture(%{username: "Rebulu_Sink"})

    winners =
      for i <- 1..11,
          do:
            user_fixture(%{username: "Rebulu_Leader_#{String.pad_leading(to_string(i), 2, "0")}"})

    for winner <- winners, do: saved_result(conn, [winner, sink])

    [mixed, other, zero, zero_other] =
      users(~w(Rebulu_Mixed Rebulu_Other Rebulu_Zero Rebulu_Zero_Other))

    saved_result(conn, [mixed, sink])
    saved_result(conn, [other, mixed])
    # This separately validated no-fee saved contract gives an independently
    # expected zero; it is not the actual-runtime authority proof.
    saved_result(conn, [zero, zero_other], fee_basis_points: 0, tie: true)
    set_time(~U[2026-11-04 12:00:00Z])
    outside = Rankings.standings(:weekly, Scope.for_user(List.last(winners)), nil, "rebulu")
    assert outside.positive_count == 12 and outside.eligible_count == 16
    assert length(outside.top) == 10 and Enum.all?(outside.top, &(&1.net_minor > 0))

    assert outside.own.net_minor == 2000 and outside.own.position == 1 and
             outside.own.outside_leaders

    assert Rankings.standings(:weekly, Scope.for_user(mixed), nil, "rebulu").own.net_minor ==
             -3000

    assert Rankings.standings(:weekly, Scope.for_user(mixed), nil, "rebulu").own.state == :loss
    assert Rankings.standings(:weekly, Scope.for_user(zero), nil, "rebulu").own.state == :zero
    assert Rankings.standings(:weekly, Scope.for_user(zero), nil, "rebulu").own.position == nil
    assert Rankings.standings(:weekly, Scope.for_user(user_fixture()), nil, "rebulu").own == nil
    assert Rankings.standings(:weekly, nil, nil, "rebulu").own == nil

    assert Rankings.standings(:historical, Scope.for_user(sink), nil, "rebulu").own.net_minor ==
             -60_000
  end

  test "Caracas day and Monday week use finish time and delayed settlement revises the earlier period",
       %{conn: conn} do
    Repo.query!("SET LOCAL TIME ZONE 'Asia/Tokyo'")

    for {name, finish} <- [
          {"Before", ~U[2026-11-02 03:59:59Z]},
          {"Monday", ~U[2026-11-02 04:00:00Z]},
          {"Midnight", ~U[2026-11-04 04:00:00Z]}
        ] do
      saved_result(conn, [user_fixture(%{username: "Rebulu_#{name}"}), user_fixture()],
        finish: finish
      )
    end

    delayed =
      saved_result(conn, [user_fixture(%{username: "Rebulu_Delayed"}), user_fixture()],
        finish: ~U[2026-11-01 05:00:00Z],
        settle: false
      )

    set_time(~U[2026-11-04 12:00:00Z])
    weekly = Rankings.standings(:weekly, nil, nil, "rebulu")
    assert Enum.sort(Enum.map(weekly.top, & &1.username)) == ~w(Rebulu_Midnight Rebulu_Monday)
    assert weekly.starts_at == ~U[2026-11-02 04:00:00.000000Z]
    assert weekly.ends_at == ~U[2026-11-09 04:00:00.000000Z]
    before = Rankings.standings(:daily, nil, ~D[2026-11-01], "rebulu")
    assert Enum.map(before.top, & &1.username) == ["Rebulu_Before"]
    assert {:ok, _} = Settlements.settle(delayed.id)
    revised = Rankings.standings(:daily, nil, ~D[2026-11-01], "rebulu")
    assert Enum.sort(Enum.map(revised.top, & &1.username)) == ~w(Rebulu_Before Rebulu_Delayed)
    assert revised.first_day == ~D[2026-11-01] and revised.next_day == ~D[2026-11-02]

    assert Enum.map(Rankings.standings(:daily, nil, nil, "rebulu").top, & &1.username) == [
             "Rebulu_Midnight"
           ]

    history = Rankings.standings(:historical, nil, nil, "rebulu")
    assert history.eligible_count == 8 and history.history_first_day == ~D[2026-11-01]
    assert Rankings.standings(:weekly, nil, ~D[1900-01-01], "rebulu").first_day == ~D[2026-10-26]
    assert Rankings.standings(:daily, nil, ~D[2099-01-01], "rebulu").first_day == ~D[2026-11-04]

    {:ok, daily_view, _} = live(conn, "/ranking?game=rebulu&period=daily&day=2026-11-02")

    assert has_element?(
             daily_view,
             "#ranking-previous[href='/ranking?day=2026-11-01&game=rebulu&period=daily']"
           )

    assert has_element?(
             daily_view,
             "#ranking-next[href='/ranking?day=2026-11-03&game=rebulu&period=daily']"
           )

    daily_view |> element("#ranking-previous") |> render_click()
    assert has_element?(daily_view, "#ranking[data-game='rebulu'][data-period='daily']")
    assert has_element?(daily_view, "#ranking-top", "Rebulu_Delayed")

    assert has_element?(
             daily_view,
             "#ranking-next[href='/ranking?day=2026-11-02&game=rebulu&period=daily']"
           )

    daily_view |> element("#ranking-next") |> render_click()
    assert has_element?(daily_view, "#ranking-top", "Rebulu_Monday")

    {:ok, weekly_view, _} = live(conn, "/ranking?game=rebulu")

    assert has_element?(
             weekly_view,
             "#ranking-previous[href='/ranking?day=2026-10-26&game=rebulu&period=weekly']"
           )

    weekly_view |> element("#ranking-previous") |> render_click()
    assert has_element?(weekly_view, "#ranking[data-game='rebulu'][data-period='weekly']")

    assert has_element?(
             weekly_view,
             "#ranking-next[href='/ranking?day=2026-11-02&game=rebulu&period=weekly']"
           )
  end

  test "pending refunded unsupported corrupted chronology receipt operations and live balances never qualify",
       %{conn: conn} do
    [a, b] = users(~w(Rebulu_Excluded_A Rebulu_Excluded_B))

    corruptions = [
      :receipt_game,
      :outcome,
      :finish,
      :save_time,
      :boot,
      :contract,
      :operation,
      :net,
      :pending,
      :refund
    ]

    # Finish fixture funding/admission before intentionally breaking saved
    # evidence; unrelated wallet-history rendering is outside this read seam.
    matches = for _ <- corruptions, do: saved_result(conn, [a, b])

    for {corruption, match} <- Enum.zip(corruptions, matches) do
      changes =
        case corruption do
          :receipt_game ->
            [financial_receipt: Map.put(match.financial_receipt, "game_key", "snake-primitive")]

          :outcome ->
            [outcome: Map.put(match.outcome, "version", 999)]

          :finish ->
            [finished_at: DateTime.add(match.finished_at, 1)]

          :save_time ->
            [outcome_saved_at: DateTime.add(match.finished_at, -1) |> DateTime.truncate(:second)]

          :boot ->
            [runtime_boot_id: nil]

          :contract ->
            [contract: Map.put(match.contract, "game_release", "unsupported")]

          :pending ->
            [status: "pending_settlement", financial_receipt: nil, settled_at: nil]

          :refund ->
            [
              status: "refunded",
              settled_at: nil,
              refunded_at: Juegamuchachon.Clock.utc_now(),
              financial_receipt: Map.put(match.financial_receipt, "decision", "refunded")
            ]

          _ ->
            []
        end

      Repo.update!(Ecto.Changeset.change(match, changes))
      p = Repo.get_by!(Rooms.Participation, match_id: match.id, user_id: a.id)

      case corruption do
        :operation ->
          Repo.get!(Wallets.Operation, p.settlement_operation_id)
          |> Ecto.Changeset.change(status: "failed")
          |> Repo.update!()

        :net ->
          Repo.update!(Ecto.Changeset.change(p, net_minor: p.net_minor + 1))

        _ ->
          :ok
      end
    end

    # Deposits above, and a pending valid outcome, do not create ranking gains.
    saved_result(conn, users(~w(Rebulu_Pending_A Rebulu_Pending_B)), settle: false)
    set_time(~U[2026-11-04 12:00:00Z])
    before = Repo.aggregate(Wallets.Operation, :count)

    assert %{top: [], own: nil, eligible_count: 0, history_starts_at: nil} =
             Rankings.standings(:historical, Scope.for_user(a), nil, "rebulu")

    assert Repo.aggregate(Wallets.Operation, :count) == before
  end

  defp users(names), do: Enum.map(names, &user_fixture(%{username: &1}))

  defp set_time(time), do: Agent.update(RebuluFixtures.Clock, fn _ -> {time, 0} end)

  # Controlled, validated saved-result fixtures for independent ranking sums
  # and period examples. Actual rules/input/runtime authority is proved by the
  # separate Rebulú recovery journey, not by these supplied terminal scores.
  defp saved_result(conn, users, opts \\ []) do
    finish = Keyword.get(opts, :finish, ~U[2026-11-04 10:00:00Z])
    set_time(DateTime.add(finish, -180, :second))

    Repo.transact(fn ->
      gate = Rooms.lock_gate!()
      settings = Rooms.GameSettings.ensure!("rebulu", gate)

      Repo.update!(
        Ecto.Changeset.change(settings,
          fee_basis_points: Keyword.get(opts, :fee_basis_points, 1500)
        )
      )

      {:ok, :configured}
    end)

    {:ok, room} = Rooms.open_game_room("rebulu")

    views =
      for user <- users do
        actor = log_in_user(conn, user)

        assert post(actor, "/saldo/recargas", %{
                 "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "300"}
               }).status == 302

        assert post(actor, "/salas/#{room.id}/entrar", %{
                 "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
               }).status == 302

        {:ok, view, _} = live(actor, "/salas/#{room.id}")
        view
      end

    for view <- views, do: render_click(view, "ready", %{"ready" => "true"})
    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    Enum.each(views, &GenServer.stop(&1.pid))

    outcome = %{
      "version" => 1,
      "rules_version" => match.contract["rules_version"],
      "payout_version" => match.contract["payout_version"],
      "elapsed_ms" => 180_000,
      "players" =>
        Games.RebuluProfile.ranked(
          Enum.with_index(users, fn u, i ->
            {u.id, if(Keyword.get(opts, :tie), do: 0, else: length(users) - i - 1)}
          end)
        )
    }

    set_time(DateTime.add(finish, 60, :second))
    {:ok, saved} = Games.save_outcome(match.id, match.runtime_instance_id, outcome)

    if Keyword.get(opts, :settle, true) do
      {:ok, settled} = Settlements.settle(saved.id)
      settled
    else
      saved
    end
  end
end
