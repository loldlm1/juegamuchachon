defmodule JuegamuchachonWeb.TermsJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Admin, Repo, Rooms, Wallets}
  alias Accounts.{User, UserToken}

  defmodule Clock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Application.fetch_env!(:juegamuchachon, :terms_test_now)
  end

  test "signup records the actual version and time without accepting injected identity facts", %{
    conn: conn
  } do
    now = DateTime.utc_now(:second)
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :terms_test_now, now)

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :clock)
      Application.delete_env(:juegamuchachon, :terms_test_now)
    end)

    attrs = valid_user_attributes() |> Map.delete(:adult_declaration)
    {:ok, view, _} = live(conn, "/users/register")

    render_submit(view, "save", %{
      "user" =>
        Map.merge(attrs, %{
          adult_declared_at: "2000-01-01T00:00:00Z",
          adult_declaration: "true",
          terms_accepted_at: "2000-01-01T00:00:00Z",
          confirmed_at: "2000-01-01T00:00:00Z"
        })
    })

    assert_redirect(view, "/users/log-in")
    user = Accounts.get_user_by_email(attrs.email)
    assert user.terms_version == User.terms_version()
    assert user.terms_accepted_at == now
    refute user.adult_declared_at
    refute user.confirmed_at
  end

  test "historical acceptance permits repeat account, recharge and withdrawal access without rewriting facts",
       %{conn: conn} do
    user = historical_user()
    conn = log_in_user(conn, user)
    token = get_session(conn, :user_token)

    for _ <- 1..2 do
      assert get(conn, "/users/settings") |> html_response(200) =~ "Correo"
      assert redirected_to(get(conn, "/users/onboarding")) == "/"
    end

    recharge =
      post(conn, "/saldo/recargas", %{
        "recharge" => %{"amount" => "12,34", "operation_id" => Ecto.UUID.generate()}
      })

    assert redirected_to(recharge) == "/saldo"

    withdrawal =
      post(conn, "/saldo/retiros", %{
        "withdrawal" => %{"amount" => "2,34", "operation_id" => Ecto.UUID.generate()}
      })

    assert redirected_to(withdrawal) == "/saldo"
    assert get(conn, "/saldo") |> html_response(200) =~ "10 chapitas"

    assert {:ok, _} =
             Accounts.complete_onboarding(token, %{
               "accept_terms" => "true",
               "terms_version" => User.terms_version()
             })

    assert Repo.get!(User, user.id) == user
  end

  test "terms completion cannot replace historical owner credentials, financial or MFA state", %{
    conn: conn
  } do
    %{conn: conn, user: user, session: session_id} =
      Juegamuchachon.AdminFixtures.mfa_owner(conn, password: true)

    post(conn, "/saldo/recargas", %{
      "recharge" => %{"amount" => "12,34", "operation_id" => Ecto.UUID.generate()}
    })

    user = historical_user(user)
    assert User.valid_password?(user, valid_user_password())
    operations = Repo.all(Wallets.Operation)
    ledger = Repo.all(Wallets.Entry)
    credential = Repo.get_by!(Admin.Credential, user_id: user.id)
    session = Repo.get!(UserToken, session_id)
    {:ok, before} = Wallets.overview(Accounts.Scope.for_user(user))

    response =
      post(conn, "/users/onboarding", %{
        "user" => %{
          "accept_terms" => "true",
          "terms_version" => User.terms_version(),
          "terms_accepted_at" => "2000-01-01T00:00:00Z",
          "role" => "player",
          "password" => "injected password",
          "email" => "other@example.test"
        }
      })

    assert redirected_to(response) == "/users/onboarding"
    assert get(conn, "/admin") |> html_response(200) =~ "Administración"
    assert Repo.get!(User, user.id) == user
    assert Repo.get_by!(Admin.Credential, user_id: user.id) == credential
    assert Repo.get!(UserToken, session_id) == session
    assert {:ok, _, :verified} = Admin.session_status(session_id)
    assert Repo.all(Wallets.Operation) == operations
    assert Repo.all(Wallets.Entry) == ledger
    assert before.wallet.available_minor == 1234
    assert {:ok, ^before} = Wallets.overview(Accounts.Scope.for_user(user))
  end

  test "historical acceptance preserves connected room admission through reconciliation", %{
    conn: conn
  } do
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      Application.delete_env(:juegamuchachon, :rooms_runtime_enabled)
    end)

    user = user_fixture()
    conn = log_in_user(conn, user)

    post(conn, "/saldo/recargas", %{
      "recharge" => %{"amount" => "100,00", "operation_id" => Ecto.UUID.generate()}
    })

    {:ok, room} = Rooms.open_fixture_room()

    post(conn, "/salas/#{room.id}/entrar", %{
      "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
    })

    {:ok, view, _} = live(conn, "/salas/#{room.id}")
    user = historical_user(user)
    assert {:ok, _} = Rooms.tick(room.id)
    render_click(view, "ready", %{"ready" => "true"})
    assert render(element(view, "#room-ready-status")) =~ ~r/>\s*Listo\s*</
    assert Repo.get!(Wallets.Wallet, user.id).reserved_minor == room.entry_minor
    assert Repo.get!(User, user.id) == user
  end

  test "accepted terms do not confer mailbox proof, ownership or administrator access", %{
    conn: conn
  } do
    user = unconfirmed_user_fixture() |> historical_user()
    unconfirmed = log_in_user(conn, user)
    assert post(unconfirmed, "/saldo/recargas", %{}) |> html_response(403) =~ "Confirma"
    player = log_in_user(build_conn(), historical_user())
    assert get(player, "/admin").status in [302, 403]
    token = get_session(player, :user_token)
    Accounts.delete_user_session_token(token)
    assert redirected_to(post(player, "/users/onboarding", %{"user" => %{}})) == "/users/log-in"
  end

  defp historical_user(user \\ user_fixture()) do
    Repo.update!(
      Ecto.Changeset.change(user,
        terms_version: "2026-10-01",
        terms_accepted_at: ~U[2026-11-01 08:00:00Z],
        adult_declared_at: ~U[2026-11-01 08:00:00Z]
      )
    )
  end
end
