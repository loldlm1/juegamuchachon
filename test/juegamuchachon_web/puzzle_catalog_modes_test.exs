defmodule JuegamuchachonWeb.PuzzleCatalogModesTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Juegamuchachon.AdminFixtures
  import Phoenix.LiveViewTest
  alias Juegamuchachon.{Catalog, Repo, Rooms, Wallets}
  alias Juegamuchachon.Admin.RoomSettings
  alias Juegamuchachon.Rooms.GameSettings

  setup do
    flags = [
      environment: :test,
      rebulu_enabled: true,
      bolas_enabled: true,
      game_runtime_enabled: true,
      rooms_runtime_enabled: false
    ]

    previous =
      Map.new(flags, fn {key, _} -> {key, Application.fetch_env(:juegamuchachon, key)} end)

    Enum.each(flags, fn {key, value} -> Application.put_env(:juegamuchachon, key, value) end)

    on_exit(fn ->
      for {key, value} <- previous do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    :ok
  end

  for {key, other} <- [{"rebulu", "que-bolas"}, {"que-bolas", "rebulu"}] do
    @key key
    @other other
    test "closing #{@key} practice persists independently and denies its direct HTTP requests", %{
      conn: conn
    } do
      owner = mfa_owner(conn)
      player = log_in_user(build_conn(), unconfirmed_user_fixture())
      before = financial_snapshot()

      assert {:ok, %{practice_enabled: false}} =
               RoomSettings.update_modes(owner.session, modes(true, false), @key)

      refute Repo.get!(GameSettings, @key).practice_enabled
      refute Catalog.available?(game(@key), :practice)
      assert Catalog.available?(game(@other), :practice)
      assert get(player, "/practica/#{@key}").status == 404
      assert post(player, "/juegos/#{@key}/practica", %{}).status == 403
      assert get(player, "/practica/#{@other}").status == 200

      assert post(player, "/juegos/#{@other}/practica", %{}) |> redirected_to() ==
               "/practica/#{@other}"

      catalog = get(player, "/") |> html_response(200) |> LazyHTML.from_document()

      assert catalog
             |> LazyHTML.query(~s(form[action="/juegos/#{@key}/practica"] button[disabled]))
             |> Enum.count() == 1

      assert catalog
             |> LazyHTML.query(
               ~s|form[action="/juegos/#{@other}/practica"] button:not([disabled])|
             )
             |> Enum.count() == 1

      assert financial_snapshot() == before
    end
  end

  test "global practice closure denies both games while preserving their saved switches", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    assert {:ok, _} = RoomSettings.update_admission(owner.session, modes(true, false))
    player = log_in_user(build_conn(), unconfirmed_user_fixture())

    for key <- GameSettings.public_keys() do
      assert Repo.get!(GameSettings, key).practice_enabled
      refute Catalog.available?(game(key), :practice)
      assert get(player, "/practica/#{key}").status == 404
      assert post(player, "/juegos/#{key}/practica", %{}).status == 403
    end
  end

  test "local practice admits unverified accounts with capability and competitive runtime disabled",
       %{
         conn: conn
       } do
    Application.put_env(:juegamuchachon, :rebulu_enabled, false)
    Application.put_env(:juegamuchachon, :bolas_enabled, false)
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
    player = log_in_user(conn, unconfirmed_user_fixture())
    before = financial_snapshot()

    for key <- GameSettings.public_keys() do
      refute Catalog.available?(game(key), :competition)
      assert Catalog.available?(game(key), :practice)
      assert get(player, "/practica/#{key}").status == 200
      assert post(player, "/juegos/#{key}/practica", %{}) |> redirected_to() == "/practica/#{key}"
    end

    assert financial_snapshot() == before
  end

  test "both admin pages identify both puzzles and render the actual independent mode gates", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    assert {:ok, _} = RoomSettings.update_modes(owner.session, modes(true, true), "rebulu")
    assert {:ok, _} = RoomSettings.update_modes(owner.session, modes(true, true), "que-bolas")
    assert_admin_modes(owner.conn, "rebulu", true, true)
    assert_admin_modes(owner.conn, "que-bolas", true, true)

    for {key, competition, practice} <- [{"rebulu", false, true}, {"que-bolas", true, false}] do
      assert {:ok, _} =
               RoomSettings.update_modes(owner.session, modes(competition, practice), key)

      assert_admin_modes(owner.conn, key, competition, practice)
    end

    for key <- GameSettings.public_keys(),
        do: assert({:ok, _} = RoomSettings.update_modes(owner.session, modes(true, true), key))

    assert {:ok, _} = RoomSettings.update_admission(owner.session, modes(false, false))
    for key <- GameSettings.public_keys(), do: assert_admin_modes(owner.conn, key, false, false)
  end

  test "admin availability follows runtime and capability gates while Culebreo remains future", %{
    conn: conn
  } do
    owner = mfa_owner(conn)
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
    for key <- GameSettings.public_keys(), do: assert_admin_modes(owner.conn, key, false, true)

    Application.put_env(:juegamuchachon, :game_runtime_enabled, true)
    Application.put_env(:juegamuchachon, :rebulu_enabled, false)
    assert_admin_modes(owner.conn, "rebulu", false, true)
    assert_admin_modes(owner.conn, "que-bolas", true, true)
    Application.put_env(:juegamuchachon, :bolas_enabled, false)
    assert_admin_modes(owner.conn, "que-bolas", false, true)

    for path <- ["/admin", "/admin/salas/configuracion"] do
      row = get(owner.conn, path) |> html_response(200) |> catalog_row("Culebreo")
      assert row =~ "En proyecto"
      assert row =~ "no disponible"
      refute Catalog.available?(Catalog.snake_preview(), :competition)
      refute Catalog.available?(Catalog.snake_preview(), :practice)
    end
  end

  test "connected administrator refresh reads updated puzzle availability", %{conn: conn} do
    owner = mfa_owner(conn)
    {:ok, view, _} = live(owner.conn, "/admin")
    assert {:ok, _} = RoomSettings.update_modes(owner.session, modes(false, false), "que-bolas")
    row = render_click(view, "refresh") |> catalog_row("¡Qué Bolas!")
    assert row =~ "Competición cerrada para nuevas entradas"
    assert row =~ "Práctica cerrada para nuevos accesos"
  end

  test "administrator can select and configure either integrated puzzle", %{conn: conn} do
    owner = mfa_owner(conn)

    for key <- GameSettings.public_keys() do
      document =
        get(owner.conn, "/admin/salas/configuracion?game=#{key}")
        |> html_response(200)
        |> LazyHTML.from_document()

      assert document |> LazyHTML.query("#selected-game-title") |> LazyHTML.text() ==
               game(key).title

      rules = document |> LazyHTML.query("#future-rules option") |> LazyHTML.text()
      assert rules =~ game(key).title
      assert rules =~ "180 segundos"
    end
  end

  defp assert_admin_modes(conn, key, competition, practice) do
    selected = game(key)
    settings = get(conn, "/admin/salas/configuracion?game=#{key}") |> html_response(200)
    row = catalog_row(settings, selected.title)
    assert row =~ selected.category
    assert row =~ if(competition, do: "Competición disponible", else: "Competición no disponible")
    assert row =~ if(practice, do: "Práctica disponible", else: "Práctica no disponible")

    status =
      settings
      |> LazyHTML.from_document()
      |> LazyHTML.query("#admin-mode-status")
      |> LazyHTML.text()

    assert status =~
             if(competition,
               do: "Competición habilitada para nuevas entradas.",
               else: "Competición deshabilitada para nuevas entradas."
             )

    assert status =~
             if(practice,
               do: "Práctica habilitada para nuevas solicitudes.",
               else: "Práctica deshabilitada para nuevas solicitudes."
             )

    overview = get(conn, "/admin") |> html_response(200) |> catalog_row(selected.title)
    assert overview =~ selected.category

    assert overview =~
             if(competition,
               do: "Competición habilitada",
               else: "Competición cerrada para nuevas entradas"
             )

    assert overview =~
             if(practice, do: "Práctica habilitada", else: "Práctica cerrada para nuevos accesos")
  end

  defp catalog_row(body, title) do
    body
    |> LazyHTML.from_document()
    |> LazyHTML.query("li")
    |> Enum.map(&LazyHTML.text/1)
    |> Enum.find(&String.contains?(&1, title))
    |> String.replace(~r/\s+/, " ")
  end

  defp modes(competition, practice),
    do: %{
      "competition_enabled" => to_string(competition),
      "practice_enabled" => to_string(practice)
    }

  defp game("rebulu"), do: Catalog.rebulu()
  defp game("que-bolas"), do: Catalog.que_bolas()

  defp financial_snapshot do
    for schema <- [
          Rooms.Room,
          Rooms.Participation,
          Rooms.Match,
          Wallets.Wallet,
          Wallets.Operation
        ],
        do: {schema, Repo.all(schema)}
  end
end
