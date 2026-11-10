defmodule JuegamuchachonWeb.ParticipantStandingsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Accounts, GameFixtures, GameRuntime, Recovery, Repo, Rooms, Settlements}
  alias Juegamuchachon.Settlements.Standings
  alias Juegamuchachon.Wallets.{Entry, Operation, Wallet}

  setup do
    GameFixtures.runtime_setup()
    old = Application.fetch_env(:juegamuchachon, :game_recovery_enabled)

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :game_recovery_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :game_recovery_enabled)
      end
    end)

    :ok
  end

  test "participant result changes from running to saved points to exact settled standings without read authority",
       %{conn: conn} do
    %{match: match, actors: [a, b]} = GameFixtures.game_fixture()
    conn = log_in_user(conn, a.user)
    {:ok, view, _} = live(conn, "/partidas/#{match.id}/resultado")
    assert has_element?(view, "#result-status", "Partida en curso")
    refute has_element?(view, "#result-players [data-result-row]")
    assert {:ok, _} = GameRuntime.input(a.identity, match.id, %{"seq" => 1, "action" => "right"})
    finish(match)
    assert has_element?(view, "#result-players [data-result-row]", a.user.username)
    assert has_element?(view, "#result-players [data-result-row]", b.user.username)
    assert has_element?(view, "#result-players [data-prize]", "Sin confirmar")
    before = facts()
    for _ <- 1..3, do: view |> element("#result-refresh") |> render_click()
    assert facts() == before
    assert Repo.get!(Rooms.Match, match.id).status == "pending_settlement"
    {:ok, settled} = Settlements.settle(match.id)
    assert has_element?(view, "#match-result[data-finality='settled']")
    assert has_element?(view, "#result-players [data-prize]", "17 chapitas")
    assert has_element?(view, "#result-players [data-net]", "7 chapitas")
    assert has_element?(view, "#result-players [data-net]", "Pérdida neta: -10 chapitas")
    assert {:ok, data} = Standings.read(a.token, match.id)

    assert Enum.sort(Map.keys(data)) ==
             Enum.sort(
               ~w(owner_id game_key match_id status finality points_state players entry_minor gross_minor fee_minor fee_basis_points payout_version rules_version fee_version own refund_minor read_at)a
             )

    assert length(data.players) == 2

    for row <- data.players do
      assert Enum.sort(Map.keys(row)) ==
               Enum.sort(~w(username score rank prize_minor net_minor own)a)

      actor = Enum.find([a, b], &(&1.user.username == row.username))
      receipt = Enum.find(settled.financial_receipt["players"], &(&1["user_id"] == actor.user.id))
      assert row.prize_minor == receipt["prize_minor"]
      assert row.net_minor == receipt["net_minor"]
      assert row.prize_minor == credited(receipt["operation_id"], actor.user.id)
      assert row.net_minor == row.prize_minor - data.entry_minor
    end

    for actor <- [a, b] do
      refute render(view) =~ actor.user.email
      receipt = Settlements.owner_receipt(settled, actor.user.id)
      refute render(view) =~ receipt["operation_id"]
      refute inspect(data) =~ receipt["operation_id"]
    end

    before = facts()

    for _ <- 1..3 do
      assert {:ok, ^data} = Standings.read(a.token, match.id) |> same_read_time(data)
      view |> element("#result-refresh") |> render_click()
      assert get(conn, "/partidas/#{match.id}/resultado") |> html_response(200) =~ "17 chapitas"
    end

    assert facts() == before
  end

  test "ties and remainder hundredths come from the actual persisted receipts with partial recovery losses",
       %{conn: conn} do
    %{match: match, actors: [a | _] = actors} =
      GameFixtures.game_fixture(count: 3, max: 3, entry_minor: 1001, fee_basis_points: 1502)

    finish(match)
    {:ok, settled} = Settlements.settle(match.id)
    {:ok, data} = Standings.read(a.token, match.id)
    assert data.fee_minor == 451
    assert Enum.sort(Enum.map(data.players, & &1.prize_minor)) == [850, 851, 851]
    assert Enum.all?(data.players, &(&1.net_minor in [-150, -151] && &1.score == 0))

    assert Enum.sum(Enum.map(data.players, & &1.prize_minor)) ==
             settled.financial_receipt["pool_minor"]

    for {actor, prize} <- Enum.zip(Enum.sort_by(actors, & &1.user.id), [851, 851, 850]) do
      row = Enum.find(data.players, &(&1.username == actor.user.username))
      receipt = Settlements.owner_receipt(settled, actor.user.id)
      assert row.prize_minor == prize
      assert row.net_minor == prize - 1001
      assert credited(receipt["operation_id"], actor.user.id) == prize
    end

    {:ok, view, _} = live(log_in_user(conn, a.user), "/partidas/#{match.id}/resultado")
    assert has_element?(view, "#result-players [data-net]", "Pérdida neta: -1,50 chapitas")
    assert has_element?(view, "#match-net", "chapitas")
  end

  test "zero fee and a real split remainder retain exact zero and signed results" do
    %{match: match, actors: [a | _]} =
      GameFixtures.game_fixture(count: 3, max: 3, entry_minor: 1001, fee_basis_points: 1)

    finish(match)
    {:ok, _} = Settlements.settle(match.id)
    {:ok, data} = Standings.read(a.token, match.id)
    assert data.fee_minor == 0
    assert Enum.all?(data.players, &(&1.prize_minor == 1001 && &1.net_minor == 0))
  end

  test "a reviewed saved result preserves points but no monetary promise; valid recovery settles exactly once",
       %{conn: conn} do
    %{match: match, actors: [a | _]} = GameFixtures.game_fixture()
    finish(match)
    saved = Repo.get!(Rooms.Match, match.id)
    {:ok, view, _} = live(log_in_user(conn, a.user), "/partidas/#{match.id}/resultado")
    wallet = Repo.get!(Wallet, a.user.id)
    Repo.update!(Ecto.Changeset.change(wallet, incoming_capacity_minor: 0))
    assert {:error, :invalid_capacity} = Settlements.settle(match.id)
    assert has_element?(view, "#match-result[data-finality='review']")
    assert has_element?(view, "#result-players [data-result-row]", "puntos 0")
    assert has_element?(view, "#result-players [data-prize]", "Sin confirmar")

    Repo.update!(
      Ecto.Changeset.change(Repo.get!(Wallet, a.user.id),
        incoming_capacity_minor: wallet.incoming_capacity_minor
      )
    )

    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    assert has_element?(view, "#match-result[data-finality='settled']")
    settled = Repo.get!(Rooms.Match, match.id)
    assert settled.outcome == saved.outcome
    before = facts()
    for _ <- 1..3, do: assert({:ok, ^settled} = Recovery.recover(match.id))

    changed =
      Map.update!(saved.outcome, "players", fn [first | rest] ->
        [Map.put(first, "score", 1) | rest]
      end)

    assert {:error, :outcome_conflict} =
             Juegamuchachon.Games.save_outcome(match.id, saved.runtime_instance_id, changed)

    assert facts() == before
    assert Repo.aggregate(from(o in Operation, where: o.kind == "match_refund"), :count) == 0
  end

  test "unfinished interruption restores the full entry and invents no final points ranks or prizes",
       %{conn: conn} do
    %{match: match, actors: [a | _]} = GameFixtures.game_fixture()
    {:ok, view, _} = live(log_in_user(conn, a.user), "/partidas/#{match.id}/resultado")
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    assert has_element?(view, "#match-result[data-finality='refunded']")
    refute has_element?(view, "#result-players [data-result-row]")
    assert has_element?(view, "#result-points-status", "Sin resultado final")
    assert has_element?(view, "#match-refund", "10 chapitas")
    assert has_element?(view, "#match-prize", "No corresponde")
    assert has_element?(view, "#match-net", "0 chapitas")
    assert has_element?(view, "#match-fee", "0,00% · 0 chapitas")
    {:ok, data} = Standings.read(a.token, match.id)
    assert data.players == []
    assert data.refund_minor == 1000
    assert data.points_state == :unavailable
    before = facts()
    for _ <- 1..3, do: view |> element("#result-refresh") |> render_click()
    assert {:error, :not_settleable} = Settlements.settle(match.id)
    assert facts() == before
  end

  test "outsider foreign malformed and revoked-session reads are denied, including a connected retry",
       %{conn: conn} do
    %{match: match, actors: [a | _]} = GameFixtures.game_fixture()
    finish(match)
    outsider = user_fixture()
    token = Accounts.generate_user_session_token(outsider)
    assert {:error, :not_found} = Standings.read(token, match.id)
    foreign = GameFixtures.game_fixture()
    assert {:error, :not_found} = Standings.read(a.token, foreign.match.id)
    assert {:error, :not_found} = Standings.read(a.token, Ecto.UUID.generate())
    assert {:error, :not_found} = Standings.read(a.token, "no-id")
    assert {:error, :ineligible} = Standings.read(nil, match.id)

    assert {:error, :ineligible} =
             Standings.read(Juegamuchachon.Accounts.Scope.for_user(a.user), match.id)

    assert {:error, {:redirect, %{to: "/"}}} =
             live(log_in_user(conn, outsider), "/partidas/#{match.id}/resultado")

    conn = log_in_user(build_conn(), a.user)
    {:ok, view, _} = live(conn, "/partidas/#{match.id}/resultado")
    Accounts.delete_user_session_token(get_session(conn, :user_token))
    view |> element("#result-refresh") |> render_click()
    assert_redirect(view, "/users/log-in")
    Accounts.delete_user_session_token(a.token)
    assert {:error, :ineligible} = Standings.read(a.token, match.id)
  end

  test "a persisted revocation or eligibility change denies the next match notification", %{
    conn: conn
  } do
    %{match: match, actors: [a, b]} = GameFixtures.game_fixture()
    finish(match)

    for {actor, mode} <- [{a, :revoke}, {b, :eligibility}] do
      conn = log_in_user(conn, actor.user)
      {:ok, view, _} = live(conn, "/partidas/#{match.id}/resultado")

      if mode == :revoke,
        do: Accounts.delete_user_session_token(get_session(conn, :user_token)),
        else:
          Repo.update!(
            Ecto.Changeset.change(actor.user,
              email_verified_at: nil,
              email_verified_address: nil,
              email_verification_source: nil
            )
          )

      send(view.pid, :match_updated)
      assert_redirect(view, "/users/log-in")
    end
  end

  test "update and initial read failures retain the same match and truthful stale state without finance writes",
       %{conn: conn} do
    %{match: match, actors: [a | _]} = GameFixtures.game_fixture()
    finish(match)
    conn = log_in_user(conn, a.user)
    {:ok, view, _} = live(conn, "/partidas/#{match.id}/resultado")
    Repo.query!("ALTER TABLE matches RENAME TO standings_unavailable")
    send(view.pid, :match_updated)
    assert has_element?(view, "#result-read-error", "Últimos datos confirmados")

    assert has_element?(
             view,
             "#match-result[data-match-id='#{match.id}'][data-read-state='stale']"
           )

    {:ok, unknown, _} = live(conn, "/partidas/#{match.id}/resultado")
    assert has_element?(unknown, "#result-read-error", "Sin confirmar")
    refute has_element?(unknown, "#result-players [data-result-row]")
    Repo.query!("ALTER TABLE standings_unavailable RENAME TO matches")
    before = facts()

    for live <- [view, unknown] do
      live |> element("#result-refresh") |> render_click(%{"id" => Ecto.UUID.generate()})
      assert has_element?(live, "#result-read-error")
      live |> element("#result-refresh") |> render_click()
      refute has_element?(live, "#result-read-error")

      assert has_element?(
               live,
               "#match-result[data-match-id='#{match.id}'][data-finality='pending']"
             )
    end

    assert facts() == before
  end

  test "untrusted saved points or corrupt settled receipt never certify standings" do
    %{match: match, actors: [a | _]} = GameFixtures.game_fixture()
    finish(match)
    {:ok, settled} = Settlements.settle(match.id)
    bad = put_in(settled.financial_receipt, ["players", Access.at(0), "prize_minor"], 999_999)
    Repo.update!(Ecto.Changeset.change(settled, financial_receipt: bad))
    {:ok, reviewed} = Standings.read(a.token, match.id)
    assert reviewed.finality == :review
    assert reviewed.points_state == :saved
    assert Enum.all?(reviewed.players, &(is_nil(&1.prize_minor) && is_nil(&1.net_minor)))
    Repo.update!(Ecto.Changeset.change(settled, outcome: Map.put(settled.outcome, "version", -1)))
    {:ok, unknown} = Standings.read(a.token, match.id)
    assert unknown.points_state == :unavailable
    assert unknown.players == []
    assert unknown.finality == :review
  end

  test "review notifications follow committed error changes while ordinary retries stay financially idempotent",
       %{conn: conn} do
    %{match: match, actors: [actor | _]} = GameFixtures.game_fixture()
    finish(match)
    {:ok, view, _} = live(log_in_user(conn, actor.user), "/partidas/#{match.id}/resultado")
    Phoenix.PubSub.subscribe(Juegamuchachon.PubSub, "match:#{match.id}")
    wallet = Repo.get!(Wallet, actor.user.id)
    Repo.update!(Ecto.Changeset.change(wallet, incoming_capacity_minor: 0))
    before = facts()

    assert {:error, :invalid_capacity} = Settlements.settle(match.id)
    assert_receive :match_updated
    assert has_element?(view, "#match-result[data-finality='review']")
    first = Repo.get!(Rooms.Match, match.id)
    assert first.settlement_error == "invalid_capacity"

    for _ <- 1..2 do
      assert {:error, :invalid_capacity} = Settlements.settle(match.id)
      refute_receive :match_updated, 100
    end

    retried = Repo.get!(Rooms.Match, match.id)

    assert DateTime.compare(retried.settlement_last_attempt_at, first.settlement_last_attempt_at) ==
             :gt

    assert facts() == before
    saved = retried.outcome
    Repo.update!(Ecto.Changeset.change(retried, outcome: Map.put(saved, "version", -1)))
    assert {:error, :invalid_outcome} = Settlements.settle(match.id)
    assert_receive :match_updated
    assert has_element?(view, "#result-points-status", "Sin resultado final")
    assert {:error, :invalid_outcome} = Settlements.settle(match.id)
    refute_receive :match_updated, 100
    assert facts() == before

    Repo.update!(Ecto.Changeset.change(Repo.get!(Rooms.Match, match.id), outcome: saved))

    Repo.update!(
      Ecto.Changeset.change(Repo.get!(Wallet, actor.user.id),
        incoming_capacity_minor: wallet.incoming_capacity_minor
      )
    )

    assert {:ok, %{status: "settled"}} = Settlements.settle(match.id)
    assert_receive :match_updated
    assert has_element?(view, "#match-result[data-finality='settled']")
    assert has_element?(view, "#match-prize", "8,50 chapitas")
    assert Repo.aggregate(from(o in Operation, where: o.kind == "match_settlement"), :count) == 2
    assert Repo.aggregate(from(o in Operation, where: o.kind == "match_refund"), :count) == 0
  end

  defp finish(match) do
    GameFixtures.Clock.advance(10_000)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
  end

  defp facts do
    {Repo.all(from w in Wallet, order_by: w.user_id),
     Repo.all(from o in Operation, order_by: o.id), Repo.all(from e in Entry, order_by: e.id),
     Repo.all(from p in Rooms.Participation, order_by: p.id)}
  end

  defp same_read_time({:ok, current}, previous), do: {:ok, %{current | read_at: previous.read_at}}

  defp credited(operation, id),
    do:
      Repo.one(
        from e in Entry,
          where: e.operation_id == ^operation and e.account == ^"user:#{id}:available",
          select: fragment("COALESCE(SUM(?),0)::bigint", e.delta_minor)
      )
end
