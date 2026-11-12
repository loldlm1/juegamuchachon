defmodule JuegamuchachonWeb.BolasPresentationTest do
  use ExUnit.Case, async: true
  import Phoenix.LiveViewTest
  alias Juegamuchachon.Games.BolasProfile
  alias JuegamuchachonWeb.GameHTML

  test "exact saved Bolas release renders its native private competition, no practice or fixture authority" do
    {:ok, q} = BolasProfile.quote()
    {:ok, c} = BolasProfile.freeze(q)
    assert GameHTML.playable?(c)
    refute GameHTML.playable?(Map.put(c, "game_release", "9.0.0"))
    refute GameHTML.playable?(Map.put(c, "adapter", "unknown"))

    html =
      render_component(&GameHTML.show/1, %{
        contract: c,
        match_id: Ecto.UUID.generate(),
        room_id: Ecto.UUID.generate(),
        user_id: 7,
        player_names: %{7 => "my_player", 8 => "other_player"},
        current_scope: nil,
        flash: %{}
      })

    assert html =~ "/games/que-bolas/0.2.0/runtime/bolas.css"
    assert html =~ "data-client-version=\"0.2.0\""
    assert html =~ "id=\"bolas-audio\""
    assert html =~ "data-bolas-authoritative" and html =~ "¡Qué Bolas!"
    assert html =~ "id=\"bolas-board\"" and html =~ "id=\"bolas-fire\""
    assert html =~ "id=\"rebulu-standings-body\"" and html =~ "id=\"view-match-result\""
    refute html =~ "id=\"bolas-start\"" or html =~ "id=\"bolas-restart\"" or html =~ "game-canvas"
  end

  test "shared standings preserve the existing Rebulú, fixture and unavailable render routes" do
    {:ok, q} = Juegamuchachon.Games.RebuluProfile.quote()
    {:ok, rebulu} = Juegamuchachon.Games.RebuluProfile.freeze(q)

    {:ok, fixture} =
      Juegamuchachon.Games.FixtureProfile.freeze(%{
        game_key: "internal-integration",
        rules_version: "fixture-rules-v1",
        fee_version: "fixture-fee-v1",
        fee_basis_points: 1500,
        entry_minor: 10_000
      })

    for {contract, expected} <- [
          {rebulu, "data-rebulu-authoritative"},
          {fixture, "game-canvas"},
          {%{"adapter" => "snake-preview-v1"}, "game-unavailable"}
        ] do
      html =
        render_component(&GameHTML.show/1, %{
          contract: contract,
          match_id: Ecto.UUID.generate(),
          room_id: Ecto.UUID.generate(),
          user_id: 7,
          player_names: %{7 => "my_player", 8 => "other_player"},
          current_scope: nil,
          flash: %{}
        })

      assert html =~ expected
      refute html =~ "data-bolas-authoritative"
    end
  end
end

defmodule JuegamuchachonWeb.BolasDiscoveryTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{BolasFixtures, Repo}

  setup do
    BolasFixtures.setup()
    :ok
  end

  test "actual Bolas-only catalog and launch preserve account gates", %{conn: conn} do
    html = get(conn, "/") |> html_response(200)
    assert html =~ "Ver salas de ¡Qué Bolas!" and html =~ "/juegos/que-bolas/competicion"
    assert post(conn, "/juegos/que-bolas/competicion", %{}) |> redirected_to() == "/users/log-in"
    unverified = log_in_user(build_conn(), unconfirmed_user_fixture())
    assert post(unverified, "/juegos/que-bolas/competicion", %{}).status == 403
    user = user_fixture()
    authed = log_in_user(build_conn(), user)
    assert post(authed, "/juegos/que-bolas/competicion", %{}) |> redirected_to() == "/salas"

    Repo.update!(
      Ecto.Changeset.change(user, terms_accepted_at: DateTime.utc_now(:second), username: nil)
    )

    assert post(authed, "/juegos/que-bolas/competicion", %{}) |> redirected_to() ==
             "/users/username"

    Application.put_env(:juegamuchachon, :bolas_enabled, false)
    assert post(authed, "/juegos/que-bolas/competicion", %{}).status == 403
    closed = get(authed, "/") |> html_response(200)
    assert closed =~ "Competición: No disponible para nuevas entradas."
  end
end
