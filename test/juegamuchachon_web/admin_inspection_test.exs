defmodule JuegamuchachonWeb.AdminInspectionTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  import Juegamuchachon.AdminFixtures
  alias Juegamuchachon.{Admin, Payments, Repo}
  alias Juegamuchachon.Accounts.{User, UserToken}
  alias Juegamuchachon.Admin.Credential
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  test "overview shows committed account and balance totals without treating headroom or pending requests as funds",
       %{conn: conn} do
    previous = Application.get_env(:juegamuchachon, :rooms_fixture_enabled, false)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    on_exit(fn -> Application.put_env(:juegamuchachon, :rooms_fixture_enabled, previous) end)
    owner = mfa_owner(conn)
    user = user_fixture()
    unconfirmed_user_fixture()
    player = log_in_user(build_conn(), user)
    historical_id = Ecto.UUID.generate()

    Juegamuchachon.WalletsFixtures.historical_recharge_fixture(
      Juegamuchachon.Accounts.Scope.for_user(user),
      12055,
      historical_id
    )

    post(player, "/saldo/recargas", %{
      "recharge" => %{"amount" => "120,55", "operation_id" => historical_id}
    })

    pending_credit = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(pending_credit, %{
        user_id: user.id,
        kind: "recharge",
        amount_minor: 90000,
        outcome: "pending"
      })

    post(player, "/saldo/recargas", %{
      "recharge" => %{"amount" => "900", "operation_id" => pending_credit}
    })

    post(player, "/saldo/retiros", %{
      "withdrawal" => %{"amount" => "20", "operation_id" => Ecto.UUID.generate()}
    })

    failed_debit = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(failed_debit, %{
        user_id: user.id,
        kind: "withdrawal",
        amount_minor: 500,
        outcome: "failed"
      })

    post(player, "/saldo/retiros", %{
      "withdrawal" => %{"amount" => "5", "operation_id" => failed_debit}
    })

    assert {:ok, %{status: "failed"}} = Payments.process(failed_debit)

    assert %{available_minor: 10055, reserved_minor: 2000, incoming_capacity_minor: 90000} =
             Repo.get!(Wallet, user.id)

    before = snapshot()
    {:ok, view, _} = live(owner.conn, "/admin")
    assert has_element?(view, "nav[aria-label='Administración'] a[href='/admin']", "Resumen")
    assert has_element?(view, "a[href='/admin/usuarios']", "Usuarios")
    assert has_element?(view, "nav a[href='/admin/salas/configuracion']", "Juegos")
    assert has_element?(view, "#summary-users", "3")
    assert has_element?(view, "#summary-verified", "2")
    assert has_element?(view, "#summary-available", "100,55 chapitas")
    assert has_element?(view, "#summary-reserved", "20 chapitas")
    assert has_element?(view, "#summary-payments-pending", "2")
    assert has_element?(view, "#summary-payments-completed", "1")
    assert has_element?(view, "#summary-payments-failed", "1")
    assert has_element?(view, "#summary-matches-running", "0")
    assert render_click(view, "refresh", %{"value" => ""}) =~ "Resumen"
    assert snapshot() == before
  end

  test "inspection leaves a saved unsettled match, its entries and payout headroom untouched", %{
    conn: conn
  } do
    Juegamuchachon.GameFixtures.runtime_setup()
    fixture = Juegamuchachon.GameFixtures.game_fixture()
    Juegamuchachon.GameFixtures.Clock.advance(10_000)

    {:ok, %{"status" => "pending_settlement"}} =
      Juegamuchachon.GameRuntime.advance(fixture.match.id)

    owner = mfa_owner(conn)
    target = hd(fixture.actors).user
    before = snapshot()
    {:ok, overview, _} = live(owner.conn, "/admin")
    assert has_element?(overview, "#summary-matches-pending_settlement", "1")
    assert has_element?(overview, "#summary-matches-settled", "0")
    assert has_element?(overview, "#summary-available", "180 chapitas")
    assert has_element?(overview, "#summary-reserved", "0 chapitas")
    {:ok, search, _} = live(owner.conn, "/admin/usuarios")
    search |> form("#admin-user-search", %{"q" => target.email}) |> render_submit()
    {:ok, detail, _} = live(owner.conn, "/admin/usuarios/#{target.id}")
    render_click(overview, "refresh")
    render_click(detail, "refresh")
    assert snapshot() == before
  end

  test "summary and detail never claim synthetic verification when runtime policy denies it", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    target = user_fixture()
    # A synthetic historical SMTP-provenance record; no real message is sent.
    Repo.update_all(from(u in User, where: u.id == ^owner.user.id),
      set: [email_verification_source: "smtp"]
    )

    original = Application.fetch_env!(:juegamuchachon, :environment)
    on_exit(fn -> Application.put_env(:juegamuchachon, :environment, original) end)
    Application.put_env(:juegamuchachon, :environment, :production)
    {:ok, overview, body} = live(owner.conn, "/admin")
    assert has_element?(overview, "#summary-verified", "1")
    refute body =~ "Incluye la verificación de prueba"
    {:ok, detail, _} = live(owner.conn, "/admin/usuarios/#{target.id}")
    assert has_element?(detail, "#user-verification", "Pendiente")
    {:ok, actual, _} = live(owner.conn, "/admin/usuarios/#{owner.user.id}")
    assert has_element?(actual, "#user-verification", "Verificado")
  end

  test "empty balances and search results are meaningful without initializing wallets", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    before = snapshot()
    {:ok, overview, _} = live(owner.conn, "/admin")
    assert has_element?(overview, "#summary-available", "0 chapitas")
    assert has_element?(overview, "#summary-reserved", "0 chapitas")
    {:ok, view, _} = live(owner.conn, "/admin/usuarios?q=missing-account")
    assert has_element?(view, "#users-empty", "No se encontraron usuarios")
    refute has_element?(view, "#users-next")
    assert snapshot() == before
  end

  test "bounded deterministic search finds private email, public username and exact account ID",
       %{conn: conn} do
    owner = mfa_owner(conn)

    users =
      for n <- 1..23,
          do: user_fixture(%{email: "search#{n}@example.test", username: "search_#{n}"})

    target = Enum.at(users, 20)
    {:ok, view, _} = live(owner.conn, "/admin/usuarios?q=search")

    assert length(
             LazyHTML.from_document(render(view))
             |> LazyHTML.query("#admin-users tbody tr")
             |> LazyHTML.to_tree()
           ) == 20

    assert has_element?(view, "#user-#{hd(users).id}")
    refute has_element?(view, "#user-#{target.id}")
    view |> element("#users-next") |> render_click()
    assert has_element?(view, "#user-#{target.id}")
    refute has_element?(view, "#user-#{hd(users).id}")
    refute has_element?(view, "#users-next")
    view |> element("#users-first") |> render_click()
    assert has_element?(view, "#user-#{hd(users).id}")

    for term <- [
          String.upcase(target.email),
          String.upcase(target.username),
          to_string(target.id)
        ] do
      view |> form("#admin-user-search", %{"q" => term}) |> render_submit()
      assert has_element?(view, "#user-#{target.id}", target.email)
      refute has_element?(view, "#user-#{hd(users).id}")
    end

    assert has_element?(view, "#user-#{target.id} a[href='/admin/usuarios/#{target.id}']")
    assert {:ok, _, _} = live(owner.conn, "/admin/usuarios/#{target.id}")
  end

  test "private detail distinguishes missing wallet and preserves the other account", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    target = unconfirmed_user_fixture(%{username: "target_player"})
    other = user_fixture()
    before = snapshot()
    response = get(owner.conn, "/admin/usuarios/#{target.id}")
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    assert get_resp_header(response, "referrer-policy") == ["no-referrer"]
    {:ok, view, body} = live(owner.conn, "/admin/usuarios/#{target.id}")
    assert has_element?(view, "#admin-user-detail", "target_player")
    assert has_element?(view, "#admin-user-detail", target.email)
    assert has_element?(view, "#user-verification", "Pendiente")
    assert has_element?(view, "#user-wallet", "Sin saldo creado")
    assert has_element?(view, "#user-available", "0 chapitas")
    assert has_element?(view, "#user-reserved", "0 chapitas")
    refute body =~ other.email
    refute body =~ "hashed_password"
    render_click(view, "refresh")

    assert render_click(view, "edit_balance", %{"available_minor" => "99999"}) =~
             "Solicitud inválida"

    assert snapshot() == before
    assert Repo.get(Wallet, target.id) == nil
  end

  test "detail reads actual available and reserved funds separately from payout capacity", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    user = user_fixture()

    Repo.insert!(%Wallet{
      user_id: user.id,
      available_minor: 125_055,
      reserved_minor: 1500,
      incoming_capacity_minor: 99999
    })

    before = snapshot()
    {:ok, view, _} = live(owner.conn, "/admin/usuarios/#{user.id}")
    assert has_element?(view, "#user-available", "1.250,55 chapitas")
    assert has_element?(view, "#user-reserved", "15 chapitas")
    assert has_element?(view, "#user-verification", "Verificación de prueba")
    assert snapshot() == before
  end

  test "search treats SQL wildcards literally and rejects oversized or malformed input", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    user_fixture(%{username: "literal_name"})

    for q <- ["%", "' OR 1=1 --", "\\"] do
      {:ok, view, _} = live(owner.conn, "/admin/usuarios?#{URI.encode_query(%{q: q})}")
      assert has_element?(view, "#users-empty")
    end

    for params <- [
          %{"q" => String.duplicate("a", 641)},
          %{"q" => "private" <> <<0>> <> "account"},
          %{"q" => ["name"]},
          %{"after" => "-1"},
          %{"after" => "9223372036854775808"},
          %{"after" => ["1"]}
        ] do
      {:ok, view, _} = live(owner.conn, "/admin/usuarios?#{Plug.Conn.Query.encode(params)}")
      assert has_element?(view, "#users-error", "Búsqueda inválida")
      refute has_element?(view, "#admin-users tbody tr")
    end

    {:ok, connected, _} = live(owner.conn, "/admin/usuarios")
    render_submit(connected, "search", %{"q" => "private" <> <<0>> <> "account"})
    assert has_element?(connected, "#users-error", "Búsqueda inválida")

    for id <- ["not-an-id", "0", "9223372036854775808", "99999999"] do
      assert get(owner.conn, "/admin/usuarios/#{id}") |> html_response(200) =~
               "Usuario no encontrado"
    end
  end

  test "anonymous, ordinary and MFA-pending accounts cannot inspect any account", %{conn: conn} do
    target = user_fixture()
    player = log_in_user(build_conn(), target)
    {:ok, admin} = Admin.promote_owner(user_fixture().email)
    pending = log_in_user(build_conn(), admin)

    for path <- ["/admin", "/admin/usuarios", "/admin/usuarios/#{target.id}"] do
      assert get(conn, path) |> redirected_to() == "/users/log-in"
      assert get(player, path) |> html_response(403) =~ "No tienes acceso"
      assert get(pending, path) |> redirected_to() == "/admin/mfa/enroll"
    end
  end

  for {revocation, destination} <- [
        role: "/",
        session: "/users/log-in",
        credential: "/admin/mfa/challenge"
      ] do
    @revocation revocation
    @destination destination
    test "#{revocation} revocation denies connected searches and detail refresh", %{conn: conn} do
      owner = mfa_owner(conn)
      target = user_fixture()
      {:ok, search, _} = live(owner.conn, "/admin/usuarios")
      {:ok, detail, _} = live(owner.conn, "/admin/usuarios/#{target.id}")
      {:ok, params_view, _} = live(owner.conn, "/admin/usuarios")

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

      assert {:error, {:redirect, %{to: @destination}}} =
               search |> form("#admin-user-search", %{"q" => target.email}) |> render_submit()

      assert {:error, {:redirect, %{to: @destination}}} = render_click(detail, "refresh")

      assert {:error, {:redirect, %{to: @destination}}} =
               render_patch(params_view, "/admin/usuarios?q=private")
    end
  end

  defp snapshot do
    for schema <- [
          User,
          Wallet,
          Operation,
          Entry,
          Juegamuchachon.Rooms.Match,
          Juegamuchachon.Rooms.Participation
        ],
        into: %{} do
      {schema, Repo.all(schema) |> Enum.sort_by(&inspect/1)}
    end
  end
end
