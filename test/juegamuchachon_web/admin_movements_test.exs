defmodule JuegamuchachonWeb.AdminMovementsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  import Juegamuchachon.AdminFixtures

  alias Juegamuchachon.{
    GameFixtures,
    GameRuntime,
    Games,
    Payments,
    Recovery,
    Repo,
    Rooms,
    Settlements
  }

  alias Juegamuchachon.Accounts.{User, UserToken}
  alias Juegamuchachon.Admin.Credential
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  setup do
    GameFixtures.runtime_setup()
    :ok
  end

  test "payment stages show actual wallet effects, status, time and linked original requests", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    target = user_fixture()
    player = log_in_user(build_conn(), target)
    credit = payment(player, target, "recharge", "100", 10000, "completed")
    pending = payment(player, target, "recharge", "900", 90000, "pending")
    failed_credit = payment(player, target, "recharge", "7", 700, "failed")
    debit = payment(player, target, "withdrawal", "20", 2000, "completed")
    {:ok, _} = Payments.process(debit)
    failed = payment(player, target, "withdrawal", "5", 500, "failed")
    {:ok, _} = Payments.process(failed)
    hold = payment(player, target, "withdrawal", "3", 300, "pending")
    completion = Repo.get_by!(Operation, parent_id: debit)
    release = Repo.get_by!(Operation, parent_id: failed)
    before = snapshot()
    {:ok, view, _} = live(owner.conn, detail(target))
    assert has_element?(view, "#user-available", "77 chapitas")
    assert has_element?(view, "#user-reserved", "3 chapitas")
    assert has_element?(view, "#movement-#{credit}", "Recarga")
    assert has_element?(view, "#movement-#{credit} .movement-available", "+100 chapitas")
    assert has_element?(view, "#movement-#{pending}", "Pendiente")
    assert has_element?(view, "#movement-#{pending} .movement-available", "0 chapitas")
    assert has_element?(view, "#movement-#{failed_credit}", "Fallida")
    assert has_element?(view, "#movement-#{failed_credit} .movement-available", "0 chapitas")
    assert has_element?(view, "#movement-#{hold} .movement-reserved", "+3 chapitas")
    assert has_element?(view, "#movement-#{completion.id}", "Retiro completado")
    assert has_element?(view, "#movement-#{completion.id} .movement-available", "0 chapitas")
    assert has_element?(view, "#movement-#{completion.id} .movement-reserved", "-20 chapitas")
    assert has_element?(view, "#movement-#{release.id}", "Liberación de retiro")
    assert has_element?(view, "#movement-#{release.id} .movement-available", "+5 chapitas")

    assert has_element?(
             view,
             "#movement-#{release.id} a[href='#{movement(target, failed)}']",
             "Origen"
           )

    assert has_element?(view, "#movement-#{credit} time[datetime]")
    assert render(view) =~ "Las reservas, compromisos y liquidaciones son etapas"
    {:ok, source, _} = live(owner.conn, movement(target, failed))
    assert has_element?(source, "#operation-detail", "Reserva para retiro")

    assert has_element?(
             source,
             "a[href='#{movement(target, release.id)}']",
             "Liberación de retiro"
           )

    render_click(source, "refresh")
    assert snapshot() == before
  end

  test "actual winner and loser receipts distinguish entry prize net and allocated house fee", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    fixture = GameFixtures.game_fixture()
    [winner, loser] = fixture.actors

    {:ok, _} =
      GameRuntime.input(winner.identity, fixture.match.id, %{"seq" => 1, "action" => "right"})

    GameFixtures.Clock.advance(10000)
    {:ok, _} = GameRuntime.advance(fixture.match.id)
    {:ok, match} = Settlements.settle(fixture.match.id)
    before = snapshot()

    for {actor, prize, net} <- [
          {winner, "17 chapitas", "7 chapitas"},
          {loser, "0 chapitas", "-10 chapitas"}
        ] do
      p = Repo.get_by!(Rooms.Participation, match_id: match.id, user_id: actor.user.id)
      {:ok, history, _} = live(owner.conn, detail(actor.user))
      assert has_element?(history, "#movement-#{p.join_operation_id}", "Reserva de entrada")
      assert has_element?(history, "#movement-#{p.commit_operation_id}", "Entrada comprometida")

      assert has_element?(
               history,
               "#movement-#{p.commit_operation_id} a[href='#{movement(actor.user, p.join_operation_id)}']"
             )

      assert has_element?(history, "#movement-#{p.settlement_operation_id}", "Premio #{prize}")

      assert has_element?(
               history,
               "#movement-#{p.settlement_operation_id}",
               "Beneficio neto #{net}"
             )

      assert has_element?(
               history,
               "#movement-#{p.settlement_operation_id}",
               "Comisión asignada 1,50 chapitas"
             )

      assert has_element?(
               history,
               "#movement-#{p.settlement_operation_id} a[href='#{result(actor.user, match.id)}']"
             )

      {:ok, source, _} = live(owner.conn, movement(actor.user, p.settlement_operation_id))
      assert has_element?(source, "#operation-detail", "Entrada de referencia 10 chapitas")
      {:ok, receipt, body} = live(owner.conn, result(actor.user, match.id))
      assert has_element?(receipt, "#result-entry", "10 chapitas")
      assert has_element?(receipt, "#result-prize", prize)
      assert has_element?(receipt, "#result-net", net)
      assert has_element?(receipt, "#result-house-fee", "1,50 chapitas")
      assert has_element?(receipt, "#result-total-fee", "3 chapitas")
      assert body =~ "fixture-highest-score-v1"
      assert has_element?(receipt, "#receipt-version", "2")
      other = Enum.find(match.financial_receipt["players"], &(&1["user_id"] != actor.user.id))
      refute body =~ other["operation_id"]
    end

    assert snapshot() == before
  end

  test "preserved v1 equal receipt is readable without rewriting its fee or contract", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    fixture = GameFixtures.game_fixture()
    actor = hd(fixture.actors)
    contract = Map.put(fixture.match.contract, "payout_version", "fixture-equal-v1")
    match = Repo.update!(Ecto.Changeset.change(fixture.match, contract: contract))

    outcome =
      Games.FiniteFixture.init(Games.roster(match.id), contract, 0)
      |> Games.FiniteFixture.input(actor.user.id, "right", 0)
      |> Games.FiniteFixture.tick(10000)
      |> Games.FiniteFixture.outcome()

    {:ok, _} = Games.save_outcome(match.id, match.runtime_instance_id, outcome)
    {:ok, settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["version"] == 1
    before = snapshot()
    {:ok, receipt, _} = live(owner.conn, result(actor.user, match.id))
    assert has_element?(receipt, "#result-prize", "8,50 chapitas")
    assert has_element?(receipt, "#result-net", "-1,50 chapitas")
    assert has_element?(receipt, "#result-house-fee", "1,50 chapitas")
    assert has_element?(receipt, "#receipt-version", "1")
    assert render(receipt) =~ "fixture-equal-v1"
    render_click(receipt, "refresh")
    assert snapshot() == before
  end

  test "interrupted entries are refunds and never prizes or net gains", %{conn: conn} do
    owner = mfa_owner(conn)
    fixture = GameFixtures.game_fixture()
    actor = hd(fixture.actors)
    previous = Application.get_env(:juegamuchachon, :game_recovery_enabled, false)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    on_exit(fn -> Application.put_env(:juegamuchachon, :game_recovery_enabled, previous) end)
    GameFixtures.restart()
    {:ok, match} = Recovery.recover(fixture.match.id)
    assert match.status == "refunded"
    p = Repo.get_by!(Rooms.Participation, match_id: match.id, user_id: actor.user.id)
    before = snapshot()
    {:ok, history, _} = live(owner.conn, detail(actor.user))

    assert has_element?(
             history,
             "#movement-#{p.settlement_operation_id}",
             "Devolución de entrada"
           )

    assert has_element?(
             history,
             "#movement-#{p.settlement_operation_id}",
             "Devolución 10 chapitas"
           )

    refute has_element?(history, "#movement-#{p.settlement_operation_id}", "Premio 10 chapitas")
    {:ok, receipt, _} = live(owner.conn, result(actor.user, match.id))
    assert has_element?(receipt, "#result-refund", "10 chapitas")
    assert has_element?(receipt, "#result-prize", "0 chapitas")
    assert has_element?(receipt, "#result-net", "0 chapitas")
    assert has_element?(receipt, "#result-house-fee", "0 chapitas")
    assert has_element?(receipt, "#result-status", "Anulada")
    assert snapshot() == before
  end

  test "a released room reservation links its original stage without counting a committed entry",
       %{conn: conn} do
    owner = mfa_owner(conn)
    target = user_fixture()
    player = log_in_user(build_conn(), target)
    payment(player, target, "recharge", "100", 10000, "completed")
    {:ok, room} = Rooms.open_fixture_room()
    join = Ecto.UUID.generate()
    leave = Ecto.UUID.generate()

    joined =
      post(player, "/salas/#{room.id}/entrar", %{
        "join" => %{"operation_id" => join, "quote_id" => room.id}
      })

    assert redirected_to(joined) == "/salas/#{room.id}"

    assert post(player, "/salas/#{room.id}/salir", %{"leave" => %{"operation_id" => leave}})
           |> redirected_to() == "/salas"

    {:ok, view, _} = live(owner.conn, detail(target))
    assert has_element?(view, "#movement-#{leave}", "Liberación de entrada")
    assert has_element?(view, "#movement-#{leave} a[href='#{movement(target, join)}']")
    refute has_element?(view, "#movement-#{leave}", "Entrada comprometida")
  end

  test "history has bounded stable pages and validated type/status filters", %{conn: conn} do
    owner = mfa_owner(conn)
    target = user_fixture()
    player = log_in_user(build_conn(), target)
    for _ <- 1..20, do: payment(player, target, "recharge", "1", 100, "completed")
    debit = payment(player, target, "withdrawal", "1", 100, "completed")
    {:ok, _} = Payments.process(debit)
    payment(player, target, "withdrawal", "1", 100, "pending")
    {:ok, view, _} = live(owner.conn, detail(target))
    first = movement_ids(view)
    assert length(first) == 20
    view |> element("#movements-next") |> render_click()
    second = movement_ids(view)
    assert length(second) == 3
    assert MapSet.disjoint?(MapSet.new(first), MapSet.new(second))
    refute has_element?(view, "#movements-next")
    view |> element("#movements-first") |> render_click()
    assert movement_ids(view) == first

    view
    |> form("#movement-filters", %{"kind" => "match_refund", "status" => "pending"})
    |> render_submit()

    assert has_element?(view, "#movements-empty")

    view
    |> form("#movement-filters", %{"kind" => "recharge", "status" => "completed"})
    |> render_submit()

    assert length(movement_ids(view)) == 20
    before = snapshot()

    for params <- [
          %{"kind" => "' OR 1=1"},
          %{"status" => ["pending"]},
          %{"before" => "bad"},
          %{"before" => String.duplicate("a", 1000)},
          %{"kind" => "recharge" <> <<0>>}
        ] do
      {:ok, invalid, _} =
        live(owner.conn, detail(target) <> "?" <> Plug.Conn.Query.encode(params))

      assert has_element?(invalid, "#movements-error")
      assert movement_ids(invalid) == []
    end

    # Invalid UTF-8 is rejected by the real HTTP parser, before an inspection query.
    assert_error_sent 400, fn -> get(owner.conn, detail(target) <> "?kind=%FF") end
    render_submit(view, "filter", %{"kind" => "recharge" <> <<0>>, "status" => ""})
    assert has_element?(view, "#movements-error")
    assert snapshot() == before
  end

  test "missing wallet, pending result and foreign or malformed sources remain read-only", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    target = user_fixture()
    fixture = GameFixtures.game_fixture()
    actor = hd(fixture.actors)
    GameFixtures.Clock.advance(10000)
    {:ok, _} = GameRuntime.advance(fixture.match.id)
    p = Repo.get_by!(Rooms.Participation, match_id: fixture.match.id, user_id: actor.user.id)
    before = snapshot()
    {:ok, empty, _} = live(owner.conn, detail(target))
    assert has_element?(empty, "#movements-empty")
    assert has_element?(empty, "#user-wallet", "Sin saldo creado")
    {:ok, pending, _} = live(owner.conn, result(actor.user, fixture.match.id))
    assert has_element?(pending, "#result-status", "Liquidación pendiente")
    assert has_element?(pending, "#result-prize", "Pendiente")
    render_click(pending, "refresh")
    assert render_click(pending, "settle", %{"winner" => actor.user.id}) =~ "Solicitud inválida"

    for path <- [
          movement(target, p.commit_operation_id),
          result(target, fixture.match.id),
          movement(target, "bad"),
          result(target, Ecto.UUID.generate()),
          movement(target, String.duplicate("x", 1000))
        ] do
      {:ok, missing, _} = live(owner.conn, path)
      assert has_element?(missing, "#source-not-found")
      refute has_element?(missing, "#operation-detail")
      refute has_element?(missing, "#admin-result")
    end

    assert snapshot() == before
    assert Repo.get(Wallet, target.id) == nil
  end

  test "all financial source pages require owner MFA and private cache policy", %{conn: conn} do
    owner = mfa_owner(conn)
    target = user_fixture()
    player = log_in_user(build_conn(), target)
    pending = log_in_user(build_conn(), owner.user)

    for path <- [movement(target, Ecto.UUID.generate()), result(target, Ecto.UUID.generate())] do
      assert get(conn, path) |> redirected_to() == "/users/log-in"
      assert get(player, path) |> html_response(403) =~ "No tienes acceso"
      assert get(pending, path) |> redirected_to() == "/admin/mfa/challenge"
    end

    response = get(owner.conn, movement(target, Ecto.UUID.generate()))
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    assert get_resp_header(response, "referrer-policy") == ["no-referrer"]
  end

  for {revocation, destination} <- [
        role: "/",
        session: "/users/log-in",
        credential: "/admin/mfa/challenge"
      ] do
    @revocation revocation
    @destination destination
    test "#{revocation} revocation denies connected movement filters, source refresh and result navigation",
         %{conn: conn} do
      owner = mfa_owner(conn)
      fixture = GameFixtures.game_fixture()
      target = hd(fixture.actors).user
      p = Repo.get_by!(Rooms.Participation, match_id: fixture.match.id, user_id: target.id)
      {:ok, history, _} = live(owner.conn, detail(target))
      {:ok, source, _} = live(owner.conn, movement(target, p.commit_operation_id))
      {:ok, receipt, _} = live(owner.conn, result(target, fixture.match.id))

      case @revocation do
        :role ->
          Repo.update_all(from(u in User, where: u.id == ^owner.user.id), set: [role: :player])

        :session ->
          Repo.delete_all(from(t in UserToken, where: t.id == ^owner.session))

        :credential ->
          Repo.update_all(from(c in Credential, where: c.user_id == ^owner.user.id),
            inc: [version: 1]
          )
      end

      before = snapshot()

      assert {:error, {:redirect, %{to: @destination}}} =
               render_submit(history, "filter", %{"kind" => "recharge", "status" => ""})

      assert {:error, {:redirect, %{to: @destination}}} = render_click(source, "refresh")

      assert {:error, {:redirect, %{to: @destination}}} =
               render_patch(receipt, result(target, fixture.match.id))

      assert snapshot() == before
    end
  end

  defp payment(conn, user, kind, amount, minor, outcome) do
    id = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(id, %{
        user_id: user.id,
        kind: kind,
        amount_minor: minor,
        outcome: outcome
      })

    path = if kind == "recharge", do: "/saldo/recargas", else: "/saldo/retiros"

    assert post(conn, path, %{kind => %{"amount" => amount, "operation_id" => id}})
           |> redirected_to() == "/saldo"

    id
  end

  defp detail(user), do: "/admin/usuarios/#{user.id}"
  defp movement(user, id), do: detail(user) <> "/movimientos/#{id}"
  defp result(user, id), do: detail(user) <> "/partidas/#{id}"

  defp movement_ids(view),
    do:
      render(view)
      |> LazyHTML.from_document()
      |> LazyHTML.query("#admin-movements tbody tr")
      |> LazyHTML.attribute("id")

  defp snapshot do
    for schema <- [User, Wallet, Operation, Entry, Rooms.Match, Rooms.Participation],
        into: %{},
        do: {schema, Repo.all(schema) |> Enum.sort_by(&inspect/1)}
  end
end
