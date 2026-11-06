defmodule JuegamuchachonWeb.WalletActivityTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Payments, Repo, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Entry, Operation, Wallet}

  setup %{conn: conn} do
    user = user_fixture()
    {:ok, _} = Wallets.overview(Scope.for_user(user))
    %{user: user, scope: Scope.for_user(user), conn: log_in_user(conn, user)}
  end

  test "bounded own pages traverse more than 100 real equal-time movements exactly once", c do
    ids = recharges(c.scope, 107)
    {:ok, view, _} = live(c.conn, "/saldo?user_id=999999&cursor=forged")
    assert has_element?(view, "#wallet-history[data-total='107'][data-first='1'][data-last='25']")
    assert has_element?(view, "#wallet-current", "107 chapitas")

    pages =
      Enum.reduce(1..5, [], fn page, rows ->
        found = row_ids(view)
        assert length(found) == if(page == 5, do: 7, else: 25)
        if page < 5, do: view |> element("#wallet-older") |> render_click()
        rows ++ found
      end)

    assert pages == Enum.sort(ids, :desc)
    assert length(Enum.uniq(pages)) == 107

    assert has_element?(
             view,
             "#wallet-history[data-first='101'][data-last='107'][data-complete='true']"
           )

    refute has_element?(view, "#wallet-older")
    assert has_element?(view, "#wallet-history", "Fin de esta consulta")
    assert has_element?(view, "#wallet-history", "no determina tu saldo")
    before = financial_facts(c.user.id)
    view |> element("#wallet-refresh") |> render_click()
    assert row_ids(view) == Enum.take(Enum.sort(ids, :desc), 25)
    assert financial_facts(c.user.id) == before
  end

  test "a lower UUID arrival preserves older rows and updates notice, balance and status separately",
       c do
    recharges(c.scope, 103)
    pending = Ecto.UUID.generate()

    {:ok, _} =
      Payments.request_withdrawal(c.scope, %{"amount" => "2,34", "operation_id" => pending})

    {:ok, view, _} = live(c.conn, "/saldo")
    assert has_element?(view, "#wallet-current [data-status-id='#{pending}']", "Pendiente")
    view |> element("#wallet-older") |> render_click()
    rows = view |> element("#wallet-movements") |> render()
    history_at = attribute(view, "#wallet-history", "data-read-at")
    low = "00000000-0000-4000-8000-000000000001"
    recharge(c.scope, low)
    # Keep the new operation in the same second as the pinned cohort, below its head UUID.
    time = Repo.one!(from o in Operation, where: o.id == ^pending, select: o.inserted_at)
    Repo.update_all(from(o in Operation, where: o.id == ^low), set: [inserted_at: time])
    send(view.pid, :wallet_updated)
    assert has_element?(view, "#wallet-new-activity", "1 movimiento nuevo")
    assert row_ids(view) |> length() == 25
    assert view |> element("#wallet-movements") |> render() == rows
    assert attribute(view, "#wallet-history", "data-read-at") == history_at
    assert has_element?(view, "#available-balance", "101,66 chapitas")
    assert has_element?(view, "#reserved-balance", "2,34 chapitas")

    {:ok, _} = Payments.process(pending)
    send(view.pid, :wallet_updated)
    assert has_element?(view, "#wallet-current [data-status-id='#{pending}']", "Completada")
    assert has_element?(view, "#reserved-balance", "0 chapitas")
    assert view |> element("#wallet-movements") |> render() == rows
    view |> element("#wallet-refresh") |> render_click()
    refute has_element?(view, "#wallet-new-activity")
    assert has_element?(view, "#wallet-history[data-total='106'][data-first='1']")
  end

  test "foreign, malformed and expired continuations and revoked mounted sessions fail closed",
       c do
    recharges(c.scope, 30)
    token = get_session(c.conn, :user_token)
    assert {:ok, %{history: first}} = Wallets.activity(token)
    assert {:ok, %{history: second}} = Wallets.activity(token, first.next_cursor)
    assert second.first == 26
    same_owner_token = Accounts.generate_user_session_token(c.user)
    assert {:error, :invalid_cursor} = Wallets.activity(same_owner_token, first.next_cursor)
    expired_session_at = DateTime.add(Juegamuchachon.Clock.utc_now(), -15 * 86_400, :second)

    Repo.update_all(from(t in Accounts.UserToken, where: t.token == ^same_owner_token),
      set: [inserted_at: expired_session_at]
    )

    assert {:error, :ineligible} = Wallets.activity(same_owner_token)

    {:ok, payload} =
      Phoenix.Token.verify(JuegamuchachonWeb.Endpoint, "wallet-activity-v1", first.next_cursor)

    expired =
      Phoenix.Token.sign(JuegamuchachonWeb.Endpoint, "wallet-activity-v1", payload,
        signed_at: System.system_time(:second) - 86_401
      )

    assert {:error, :invalid_cursor} = Wallets.activity(token, expired)
    other = log_in_user(build_conn(), user_fixture())

    for bad <- [first.next_cursor <> "x", "bad", %{}, String.duplicate("a", 9000)] do
      assert {:error, :invalid_cursor} = Wallets.activity(token, bad)
    end

    assert {:error, :invalid_cursor} =
             Wallets.activity(get_session(other, :user_token), first.next_cursor)

    assert {:error, :ineligible} = Wallets.activity(nil)
    {:ok, view, _} = live(c.conn, "/saldo")
    {:ok, older_view, _} = live(c.conn, "/saldo")
    older_view |> element("#wallet-older") |> render_click()
    Accounts.delete_user_session_token(token)
    render_click(view, "wallet_older", %{})
    assert_redirect(view, "/users/log-in")
    send(older_view.pid, :wallet_updated)
    assert_redirect(older_view, "/users/log-in")
    assert {:error, :ineligible} = Wallets.activity(token, first.next_cursor)
  end

  test "failed history and current reads preserve confirmed scope, retry reads without money effects",
       c do
    recharges(c.scope, 30)
    pending = Ecto.UUID.generate()

    {:ok, _} =
      Payments.request_withdrawal(c.scope, %{"amount" => "2,34", "operation_id" => pending})

    {:ok, view, _} = live(c.conn, "/saldo")
    old_rows = row_ids(view)
    before = financial_facts(c.user.id)
    Repo.query!("ALTER TABLE wallet_operations RENAME TO wallet_activity_unavailable")
    view |> element("#wallet-older") |> render_click()
    assert has_element?(view, "#wallet-history-error", "Última página confirmada")
    assert row_ids(view) == old_rows
    refute has_element?(view, "#wallet-history[data-complete='true']")
    send(view.pid, :wallet_updated)
    assert has_element?(view, "#wallet-current-error", "Últimos datos confirmados")
    assert has_element?(view, "#available-balance", "27,66 chapitas")
    assert has_element?(view, "#reserved-balance", "2,34 chapitas")
    assert has_element?(view, "#wallet-current [data-status-id='#{pending}']", "Pendiente")
    Repo.query!("ALTER TABLE wallet_activity_unavailable RENAME TO wallet_operations")
    view |> element("#wallet-history-retry") |> render_click()
    assert has_element?(view, "#wallet-history[data-first='26'][data-last='31']")
    view |> element("#wallet-current-refresh") |> render_click()
    refute has_element?(view, "#wallet-current-error")
    assert financial_facts(c.user.id) == before
  end

  test "first read failure renders unknown amounts and no fabricated complete/empty history", c do
    Repo.query!("ALTER TABLE wallet_operations RENAME TO wallet_activity_unavailable")
    {:ok, view, _} = live(c.conn, "/saldo")
    assert has_element?(view, "#wallet-current-error", "Sin confirmar")
    refute has_element?(view, "#available-balance")
    refute has_element?(view, "#wallet-history[data-total]")
    refute render(view) =~ "Todavía no hay movimientos"
    Repo.query!("ALTER TABLE wallet_activity_unavailable RENAME TO wallet_operations")
    view |> element("#wallet-history-retry") |> render_click()
    assert has_element?(view, "#wallet-history[data-total='0'][data-complete='true']")
  end

  test "older history remains stable through independent completed recharge and failed withdrawal and original retries",
       c do
    previous = Application.fetch_env(:juegamuchachon, :rooms_fixture_enabled)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :rooms_fixture_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      end
    end)

    recharges(c.scope, 30)
    recharge = Ecto.UUID.generate()
    withdrawal = Ecto.UUID.generate()

    for {id, kind, amount} <- [{recharge, "recharge", 2000}, {withdrawal, "withdrawal", 234}] do
      {:ok, _} =
        Payments.MockControl.configure(id, %{
          user_id: c.user.id,
          kind: kind,
          amount_minor: amount,
          outcome: "pending"
        })
    end

    attrs = %{"amount" => "20", "operation_id" => recharge}
    debit = %{"amount" => "2,34", "operation_id" => withdrawal}
    {:ok, _} = Wallets.recharge(c.scope, attrs)
    {:ok, _} = Payments.request_withdrawal(c.scope, debit)
    {:ok, view, _} = live(c.conn, "/saldo")
    assert has_element?(view, "#incoming-capacity", "20 chapitas")
    assert has_element?(view, "#reserved-balance", "2,34 chapitas")
    view |> element("#wallet-older") |> render_click()
    rows = row_ids(view)
    {:ok, _} = Payments.MockControl.set_outcome(recharge, "completed")
    {:ok, _} = Payments.MockControl.set_outcome(withdrawal, "failed")
    {:ok, _} = Payments.process(recharge)
    {:ok, _} = Payments.process(withdrawal)
    send(view.pid, :wallet_updated)
    assert has_element?(view, "#wallet-current [data-status-id='#{recharge}']", "Completada")
    assert has_element?(view, "#wallet-current [data-status-id='#{withdrawal}']", "Fallida")
    assert has_element?(view, "#available-balance", "50 chapitas")
    assert has_element?(view, "#incoming-capacity", "0 chapitas")
    assert has_element?(view, "#reserved-balance", "0 chapitas")
    assert row_ids(view) == rows
    before = financial_facts(c.user.id)

    for _ <- 1..2 do
      {:ok, _} = Wallets.recharge(c.scope, attrs)
      {:ok, _} = Payments.request_withdrawal(c.scope, debit)
      view |> element("#wallet-current-refresh") |> render_click()
    end

    assert financial_facts(c.user.id) == before
  end

  test "pending status scope is bounded and cannot follow foreign IDs or forged cursor events",
       c do
    recharges(c.scope, 30)

    for _ <- 1..27 do
      {:ok, _} =
        Payments.request_withdrawal(c.scope, %{
          "amount" => "0,01",
          "operation_id" => Ecto.UUID.generate()
        })
    end

    other = user_fixture()
    foreign = recharge(Scope.for_user(other), Ecto.UUID.generate())
    token = get_session(c.conn, :user_token)
    {:ok, %{history: history, current: current}} = Wallets.activity(token)
    assert current.pending_count == 27
    assert current.pending_has_more
    assert current.watch_limit == 50
    assert length(current.statuses) == 25
    {:ok, checked} = Wallets.current_activity(token, history.context, [foreign])
    refute Enum.any?(checked.statuses, &(&1.id == foreign))
    assert {:error, :invalid_cursor} = Wallets.current_activity(token, nil, [])

    assert {:error, :invalid_cursor} =
             Wallets.current_activity(
               token,
               history.context,
               List.duplicate(foreign, current.watch_limit + 1)
             )

    assert {:error, :invalid_cursor} = Wallets.current_activity(token, history.context, ["bad"])
    {:ok, view, _} = live(c.conn, "/saldo?user_id=#{other.id}")
    assert has_element?(view, "#wallet-current", "hay más pendientes")
    rows = row_ids(view)
    render_click(view, "wallet_older", %{"cursor" => history.next_cursor, "user_id" => other.id})
    assert row_ids(view) == rows
    send(view.pid, {:wallet_result, %{owner_id: other.id, operations: [foreign]}})
    assert row_ids(view) == rows
    refute render(view) =~ foreign
    {:ok, other_view, _} = live(log_in_user(build_conn(), other), "/saldo")
    assert row_ids(other_view) == [foreign]
    own_ids = Enum.map(current.statuses, & &1.id)
    refute Enum.any?(own_ids, &(render(other_view) =~ &1))
    view |> element("#wallet-older") |> render_click()

    old_pending =
      Repo.one!(
        from o in Operation,
          where: o.user_id == ^c.user.id and o.status == "pending" and o.id not in ^own_ids,
          order_by: [desc: o.inserted_at, desc: o.id],
          limit: 1
      )

    assert has_element?(view, "#wallet-current [data-status-id='#{old_pending.id}']", "Pendiente")
    refute has_element?(view, "#wallet-current", "hay más pendientes")
    {:ok, _} = Payments.process(old_pending.id)
    send(view.pid, :wallet_updated)

    assert has_element?(
             view,
             "#wallet-current [data-status-id='#{old_pending.id}']",
             "Completada"
           )
  end

  for outcome <- ["completed", "failed"] do
    @outcome outcome
    test "a newly observed request stays visible after #{@outcome} with 25 pending older rows",
         c do
      previous = Application.fetch_env(:juegamuchachon, :rooms_fixture_enabled)
      Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)

      on_exit(fn ->
        case previous do
          {:ok, value} -> Application.put_env(:juegamuchachon, :rooms_fixture_enabled, value)
          :error -> Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
        end
      end)

      recharges(c.scope, 30)

      for _ <- 1..75 do
        {:ok, _} =
          Payments.request_withdrawal(c.scope, %{
            "amount" => "0,01",
            "operation_id" => Ecto.UUID.generate()
          })
      end

      Repo.update_all(
        from(o in Operation, where: o.user_id == ^c.user.id and o.status == "pending"),
        set: [inserted_at: ~U[2026-11-02 10:00:00Z]]
      )

      {:ok, view, _} = live(c.conn, "/saldo")
      shared_observation = hd(row_ids(view))

      assert has_element?(
               view,
               "#wallet-current [data-status-id='#{shared_observation}']",
               "Pendiente"
             )

      {:ok, _} = Payments.process(shared_observation)
      view |> element("#wallet-current-refresh") |> render_click()

      assert has_element?(
               view,
               "#wallet-current [data-status-id='#{shared_observation}']",
               "Completada"
             )

      view |> element("#wallet-older") |> render_click()

      assert has_element?(
               view,
               "#wallet-current [data-status-id='#{shared_observation}']",
               "Completada"
             )

      rows = row_ids(view)
      history_at = attribute(view, "#wallet-history", "data-read-at")
      assert length(rows) == 25

      assert Repo.aggregate(
               from(o in Operation, where: o.id in ^rows and o.status == "pending"),
               :count
             ) == 25

      observed = Ecto.UUID.generate()

      {:ok, _} =
        Payments.MockControl.configure(observed, %{
          user_id: c.user.id,
          kind: "withdrawal",
          amount_minor: 1,
          outcome: "pending"
        })

      {:ok, _} =
        Payments.request_withdrawal(c.scope, %{"amount" => "0,01", "operation_id" => observed})

      view |> element("#wallet-current-refresh") |> render_click()
      assert has_element?(view, "#wallet-current [data-status-id='#{observed}']", "Pendiente")
      assert has_element?(view, "#reserved-balance", "0,75 chapitas")

      {:ok, _} = Payments.MockControl.set_outcome(observed, @outcome)
      {:ok, _} = Payments.process(observed)
      before = financial_facts(c.user.id)
      view |> element("#wallet-current-refresh") |> render_click()
      label = if @outcome == "completed", do: "Completada", else: "Fallida"
      assert has_element?(view, "#wallet-current [data-status-id='#{observed}']", label)
      assert has_element?(view, "#reserved-balance", "0,74 chapitas")
      assert has_element?(view, "#wallet-current", "hay más pendientes")
      view |> element("#wallet-current-refresh") |> render_click()
      assert has_element?(view, "#wallet-current [data-status-id='#{observed}']", label)
      assert row_ids(view) == rows
      assert attribute(view, "#wallet-history", "data-read-at") == history_at
      assert financial_facts(c.user.id) == before
      view |> element("#wallet-older") |> render_click()
      assert has_element?(view, "#wallet-history[data-first='51'][data-last='75']")
      assert has_element?(view, "#wallet-current [data-status-id='#{observed}']", label)

      assert has_element?(
               view,
               "#wallet-current [data-status-id='#{shared_observation}']",
               "Completada"
             )

      assert financial_facts(c.user.id) == before
    end
  end

  defp recharges(scope, n) do
    ids = for _ <- 1..n, do: recharge(scope, Ecto.UUID.generate())

    Repo.update_all(from(o in Operation, where: o.user_id == ^scope.user.id),
      set: [inserted_at: ~U[2026-11-01 10:00:00Z]]
    )

    ids
  end

  defp recharge(scope, id) do
    assert {:ok, %{operation: %{id: ^id, status: "completed"}}} =
             Wallets.recharge(scope, %{"amount" => "1", "operation_id" => id})

    id
  end

  defp row_ids(view) do
    view
    |> element("#wallet-movements")
    |> render()
    |> LazyHTML.from_fragment()
    |> LazyHTML.query("[data-operation-id]")
    |> LazyHTML.attribute("data-operation-id")
  end

  defp attribute(view, selector, name) do
    view
    |> element(selector)
    |> render()
    |> LazyHTML.from_fragment()
    |> LazyHTML.query(selector)
    |> LazyHTML.attribute(name)
    |> hd()
  end

  defp financial_facts(id) do
    {Repo.get!(Wallet, id),
     Repo.all(from o in Operation, where: o.user_id == ^id, order_by: o.id),
     Repo.all(
       from e in Entry,
         join: o in Operation,
         on: e.operation_id == o.id,
         where: o.user_id == ^id,
         order_by: e.id
     )}
  end
end
