defmodule JuegamuchachonWeb.RoomsReadinessLiveTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Rooms, Wallets, Accounts, Repo}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.Wallet

  setup %{conn: conn} do
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      Application.delete_env(:juegamuchachon, :rooms_runtime_enabled)
    end)

    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"operation_id" => Ecto.UUID.generate(), "amount" => "100,00"})

    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    authed = log_in_user(conn, user)
    %{authed: authed, user: user, room: room}
  end

  test "ordinary browser button metadata declares Listo without authorizing extra fields", %{
    authed: conn,
    room: room,
    user: user
  } do
    {:ok, view, _} = live(conn, "/salas/#{room.id}")
    render_click(view, "ready", %{"ready" => "true", "value" => ""})
    assert render(element(view, "#room-ready-status")) =~ ~r/>\s*Listo\s*</

    assert render_click(view, "ready", %{"ready" => "false", "value" => "", "award" => "100"}) =~
             "Solicitud inválida"

    assert {:ok, %{participation: %{ready: true}}} = Rooms.quote(Scope.for_user(user), room.id)
  end

  test "a connected LiveView rechecks its session after revocation", %{
    authed: conn,
    room: room,
    user: user
  } do
    token = get_session(conn, :user_token)
    {:ok, view, _} = live(conn, "/salas/#{room.id}")
    Accounts.delete_user_session_token(token)
    render_click(view, "ready", %{"ready" => "true"})
    assert_redirect(view, "/users/log-in")
    {:ok, _} = Rooms.tick(room.id)
    assert Repo.get!(Wallet, user.id).reserved_minor == 0
  end
end
