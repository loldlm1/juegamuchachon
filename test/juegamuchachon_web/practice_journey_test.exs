defmodule JuegamuchachonWeb.PracticeJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Settings, Participation}
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  setup do
    previous = Application.get_env(:juegamuchachon, :rooms_fixture_enabled)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)

    on_exit(fn ->
      if is_nil(previous),
        do: Application.delete_env(:juegamuchachon, :rooms_fixture_enabled),
        else: Application.put_env(:juegamuchachon, :rooms_fixture_enabled, previous)

      Application.put_env(:juegamuchachon, :environment, :test)
    end)

    :ok
  end

  test "confirmed player can launch the local Spanish integration contract", %{conn: conn} do
    conn = log_in_user(conn, user_fixture())
    body = get(conn, "/practica/integracion") |> html_response(200)
    assert body =~ "Práctica local del ejemplo"
    assert body =~ ~s(class="site-header")
    assert body =~ "/assets/css/player.css"
    refute body =~ "/assets/css/app.css"
    assert body =~ "Iniciar práctica"
    assert body =~ "Reiniciar"
    assert body =~ "Salir de práctica"
    assert body =~ "sin premios"
    assert body =~ "data-worker-src"
    worker = get(conn, "/practica/integracion/worker.js")
    assert response(worker, 200) =~ "setInterval"
    assert get_resp_header(worker, "content-type") == ["text/javascript; charset=utf-8"]
    assert get_resp_header(worker, "cache-control") == ["private, no-store"]
    refute body =~ "data-phx-main"

    assert post(conn, "/juegos/personalizado/practice", %{}) |> html_response(403) =~
             "No disponible"
  end

  test "authentication and private mode gates apply, including production admins", %{
    conn: conn
  } do
    assert get(conn, "/practica/integracion") |> redirected_to() == "/users/log-in"
    unconfirmed = log_in_user(build_conn(), unconfirmed_user_fixture())
    assert get(unconfirmed, "/practica/integracion") |> html_response(200) =~ "Práctica local"
    player = user_fixture()
    owner = user_fixture()

    Repo.update_all(from(u in Juegamuchachon.Accounts.User, where: u.id == ^owner.id),
      set: [role: :admin]
    )

    conns = [build_conn(), log_in_user(build_conn(), player), log_in_user(build_conn(), owner)]
    Application.put_env(:juegamuchachon, :environment, :production)

    for request <- conns,
        path <- ["/practica/integracion", "/practica/integracion/worker.js"],
        do: assert(get(request, path).status == 404)

    Application.put_env(:juegamuchachon, :environment, :dev)

    for request <- conns,
        path <- ["/practica/integracion", "/practica/integracion/worker.js"],
        do: assert(get(request, path).status == 404)
  end

  test "disabled practice rejects a new platform launch", %{conn: conn} do
    {:ok, _} = Rooms.configure_fixture(%{})
    settings = Repo.get!(Settings, 1)
    settings |> Ecto.Changeset.change(practice_enabled: false) |> Repo.update!()
    authed = log_in_user(conn, user_fixture())
    assert get(authed, "/practica/integracion") |> html_response(404) =~ "No disponible"
    assert get(authed, "/practica/integracion/worker.js").status == 404
  end

  test "worker source retains the real JavaScript GET forgery guard", %{conn: conn} do
    user = user_fixture()
    authed = log_in_user(conn, user) |> put_private(:plug_skip_csrf_protection, false)
    assert_error_sent 403, fn -> get(authed, "/practica/integracion/worker.js") end

    xhr =
      log_in_user(build_conn(), user)
      |> put_private(:plug_skip_csrf_protection, false)
      |> put_req_header("x-requested-with", "XMLHttpRequest")

    assert get(xhr, "/practica/integracion/worker.js") |> response(200) =~ "setInterval"
  end

  test "practice and forged completion leave wallet and participation state unchanged", %{
    conn: conn
  } do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "20,00", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    authed = log_in_user(conn, user)
    before = snapshot(user.id)
    assert get(authed, "/practica/integracion").status == 200

    for params <- [
          %{"winner" => user.id, "prize" => "1000"},
          %{"type" => "completion", "balance" => "999999"}
        ] do
      assert post(authed, "/practica/integracion/completar", params).status == 404
    end

    assert snapshot(user.id) == before
  end

  defp snapshot(id) do
    %{
      wallet: Repo.get!(Wallet, id),
      operations: Repo.aggregate(from(op in Operation, where: op.user_id == ^id), :count),
      entries: Repo.aggregate(Entry, :count),
      participants: Repo.all(from p in Participation, where: p.user_id == ^id)
    }
  end
end
