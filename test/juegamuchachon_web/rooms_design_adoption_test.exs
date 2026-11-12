defmodule JuegamuchachonWeb.RoomsDesignAdoptionTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope

  setup %{game_key: key} do
    if key == "rebulu",
      do: Juegamuchachon.RebuluFixtures.setup(),
      else: Juegamuchachon.BolasFixtures.setup()

    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "1000", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_game_room(key)
    %{user: user, scope: scope, room: room}
  end

  for key <- ["rebulu", "que-bolas"] do
    @tag game_key: key
    test "#{key}: actual offers and saved terms use the pinned shell without exposing a roster",
         %{conn: conn, user: user, room: room} do
      conn = log_in_user(conn, user)
      body = conn |> get("/salas") |> html_response(200)
      assert body =~ "/assets/css/player.css"
      refute body =~ "/assets/css/app.css"
      {:ok, _, html} = live(conn, "/salas")
      assert html =~ ~s(class="room-offers")
      assert html =~ ~s(class="site-header")
      {:ok, view, html} = live(conn, "/salas/#{room.id}")
      assert html =~ ~s(class="room-layout")
      assert html =~ "Leer estas condiciones no reserva"

      assert has_element?(
               view,
               "#room-join-form[action='/salas/#{room.id}/entrar'] input[name='join[quote_id]'][value='#{room.id}']"
             )

      assert has_element?(view, "#room-join-form input[name='_csrf_token']")
      assert has_element?(view, "#room-conditions #game-instructions", "180 segundos")
      assert has_element?(view, "a[href='/saldo']:not([data-phx-link])")
      refute has_element?(view, "#room-roster")
      refute html =~ "Datos ficticios"
      assert Repo.aggregate(Juegamuchachon.Rooms.Participation, :count) == 0
    end

    @tag game_key: key
    test "#{key}: another current participation and foreign/closed offers cannot reserve funds",
         %{conn: conn, user: user, scope: scope, room: room} do
      {:ok, other} = Rooms.open_game_room(unquote(key))

      {:ok, _} =
        Rooms.join(scope, other.id, %{
          "operation_id" => Ecto.UUID.generate(),
          "quote_id" => other.id
        })

      conn = log_in_user(conn, user)
      {:ok, view, _} = live(conn, "/salas/#{room.id}")
      assert has_element?(view, "#room-join-form button[disabled]")
      assert has_element?(view, "a[href='/salas/#{other.id}']", "Consultar tu participación")
      refute has_element?(view, "#room-roster")
      before = {Repo.get!(Wallets.Wallet, user.id), Repo.aggregate(Wallets.Operation, :count)}

      response =
        post(conn, "/salas/#{room.id}/entrar", %{
          "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => other.id}
        })

      assert redirected_to(response) == "/salas"
      assert Phoenix.Flash.get(response.assigns.flash, :error) =~ "oferta no corresponde"

      assert before ==
               {Repo.get!(Wallets.Wallet, user.id), Repo.aggregate(Wallets.Operation, :count)}

      closed = Repo.update!(Ecto.Changeset.change(room, status: "cancelled"))
      {:ok, closed_view, _} = live(conn, "/salas/#{closed.id}")
      assert has_element?(closed_view, "#room-cancelled", "Sala cancelada")
      assert has_element?(closed_view, "#room-join-form button[disabled]")
      assert {:error, {:redirect, %{to: "/"}}} = live(conn, "/salas/#{Ecto.UUID.generate()}")

      assert_raise Plug.CSRFProtection.InvalidCSRFTokenError, fn ->
        build_conn()
        |> log_in_user(user)
        |> put_private(:plug_skip_csrf_protection, false)
        |> post("/salas/#{room.id}/entrar", %{
          "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
        })
      end
    end

    @tag game_key: key
    test "#{key}: native reservation supplies the authorized named lobby and Listo stays distinct",
         %{conn: conn, user: user, scope: scope, room: room} do
      {:ok, _} =
        Rooms.join(scope, room.id, %{
          "operation_id" => Ecto.UUID.generate(),
          "quote_id" => room.id
        })

      {:ok, view, html} = live(log_in_user(conn, user), "/salas/#{room.id}")
      assert html =~ ~s(class="room-members")
      assert has_element?(view, "#room-roster[data-phase='waiting']", user.username)
      assert has_element?(view, "#room-roster", "Entrada reservada")
      assert has_element?(view, "#room-leave-form input[name='_csrf_token']")
      assert has_element?(view, "#room-conditions #game-instructions")
      view |> element("#room-ready") |> render_click()
      assert has_element?(view, "#room-ready-status", "Listo")
      refute has_element?(view, "#match-started")
      assert Repo.get!(Wallets.Wallet, user.id).reserved_minor == room.entry_minor
      token = Accounts.generate_user_session_token(user)
      assert {:ok, %{roster: %{rows: [_]}}} = Rooms.snapshot(token, room.id)
    end
  end
end
