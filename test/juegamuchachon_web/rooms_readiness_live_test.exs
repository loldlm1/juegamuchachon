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
    # Confirm the mount's queued room invalidation before revoking this session.
    assert has_element?(view, "#room-roster", user.username)
    Accounts.delete_user_session_token(token)
    render_click(view, "ready", %{"ready" => "true"})
    assert_redirect(view, "/users/log-in")
    {:ok, _} = Rooms.tick(room.id)
    assert Repo.get!(Wallet, user.id).reserved_minor == 0
  end

  test "an HTTP admission that fills the room reports commitment instead of a stale replay", %{
    authed: conn,
    room: old,
    user: user
  } do
    first_scope = Scope.for_user(user)
    {:ok, _} = Rooms.leave(first_scope, old.id, %{"operation_id" => Ecto.UUID.generate()})
    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 3})
    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(first_scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

    {:ok, _} = Rooms.connect(get_session(conn, :user_token), room.id)
    second = user_fixture()
    second_scope = Scope.for_user(second)

    {:ok, _} =
      Wallets.recharge(second_scope, %{
        "operation_id" => Ecto.UUID.generate(),
        "amount" => "100,00"
      })

    {:ok, _} =
      Rooms.join(second_scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })

    {:ok, _} = Rooms.connect(Accounts.generate_user_session_token(second), room.id)
    third = user_fixture()
    third_scope = Scope.for_user(third)

    {:ok, _} =
      Wallets.recharge(third_scope, %{
        "operation_id" => Ecto.UUID.generate(),
        "amount" => "100,00"
      })

    response =
      build_conn()
      |> log_in_user(third)
      |> post("/salas/#{room.id}/entrar", %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
      })

    assert Phoenix.Flash.get(response.assigns.flash, :info) =~ "entrada quedó comprometida"
    assert Repo.get!(Wallet, third.id).reserved_minor == 0
  end
end
