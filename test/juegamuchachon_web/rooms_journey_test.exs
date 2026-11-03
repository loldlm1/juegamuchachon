defmodule JuegamuchachonWeb.RoomsJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope

  setup do
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    on_exit(fn -> Application.delete_env(:juegamuchachon, :rooms_fixture_enabled) end)
    :ok
  end

  test "anonymous and unconfirmed visitors cannot enter competitive workflows", %{conn: conn} do
    assert redirected_to(get(conn, "/salas")) == "/users/log-in"
    unconfirmed = unconfirmed_user_fixture()
    assert conn |> log_in_user(unconfirmed) |> get("/salas") |> html_response(403) =~ "Confirma"
  end

  test "Spanish lobby quotes before an owner explicitly joins and leaves", %{conn: conn} do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100,00", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_fixture_room()
    conn = log_in_user(conn, user)
    html = get(conn, "/salas") |> html_response(200)
    assert html =~ "Salas del ejemplo de staging" and html =~ "Chapitas de prueba"
    html = get(conn, "/salas/#{room.id}") |> html_response(200)
    assert html =~ "180 segundos" and html =~ "Comisión" and html =~ "Reservar entrada"

    joined =
      post(conn, "/salas/#{room.id}/entrar", %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
      })

    assert redirected_to(joined) == "/salas/#{room.id}"
    html = get(conn, "/salas/#{room.id}") |> html_response(200)
    assert html =~ "Salir y liberar reserva"

    left =
      post(conn, "/salas/#{room.id}/salir", %{
        "leave" => %{"operation_id" => Ecto.UUID.generate()}
      })

    assert redirected_to(left) == "/salas"
  end

  test "production rejects fixture HTTP for players and administrators even with flag enabled", %{
    conn: conn
  } do
    user = user_fixture()
    Application.put_env(:juegamuchachon, :environment, :production)
    on_exit(fn -> Application.put_env(:juegamuchachon, :environment, :test) end)
    assert conn |> get("/salas") |> response(404) =~ "No disponible"
    assert conn |> log_in_user(user) |> get("/salas") |> response(404) =~ "No disponible"
    admin = Juegamuchachon.Repo.update!(Ecto.Changeset.change(user, role: :admin))
    assert conn |> log_in_user(admin) |> get("/salas") |> response(404) =~ "No disponible"
  end

  test "connected clients cannot select results or awards and public gameplay stays unavailable",
       %{conn: conn} do
    user = user_fixture()
    scope = Scope.for_user(user)
    {:ok, room} = Rooms.open_fixture_room()
    conn = log_in_user(conn, user)
    {:ok, view, html} = live(conn, "/salas/#{room.id}")
    assert html =~ "15,00%"

    assert render_hook(view, "award", %{"winner_id" => user.id, "award_minor" => 999_999}) =~
             "El cliente no decide resultados ni premios"

    {:ok, %{wallet: wallet}} = Wallets.overview(scope)
    assert wallet.available_minor == 0 and wallet.reserved_minor == 0

    assert post(conn, "/juegos/personalizado/competition", %{}) |> html_response(403) =~
             "No disponible"

    assert post(conn, "/salas/#{room.id}/resultado", %{"winner_id" => user.id}).status == 404
  end

  test "new-tab rejection shows the current participation and old accepted replay does not claim a new reservation",
       %{conn: conn} do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100,00", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_fixture_room()
    conn = log_in_user(conn, user)
    attrs = %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
    post(conn, "/salas/#{room.id}/entrar", %{"join" => attrs})

    duplicate =
      post(conn, "/salas/#{room.id}/entrar", %{
        "join" => %{attrs | "operation_id" => Ecto.UUID.generate()}
      })

    assert Phoenix.Flash.get(duplicate.assigns.flash, :error) ==
             "Ya tienes una participación competitiva activa."

    assert get(conn, "/salas") |> html_response(200) =~ "Consultar tu participación"
    post(conn, "/salas/#{room.id}/salir", %{"leave" => %{"operation_id" => Ecto.UUID.generate()}})
    replay = post(conn, "/salas/#{room.id}/entrar", %{"join" => attrs})
    assert Phoenix.Flash.get(replay.assigns.flash, :info) =~ "No se reservó una nueva plaza"
  end
end
