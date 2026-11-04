defmodule JuegamuchachonWeb.SnakeViewportRenderingTest do
  use ExUnit.Case, async: true
  import Phoenix.LiveViewTest
  alias Juegamuchachon.Games.SnakeConfiguredProfile
  alias JuegamuchachonWeb.{GameComponents, GameHTML}

  test "the selected saved release labels its complete rules without relabelling earlier matches" do
    {:ok, room} = SnakeConfiguredProfile.quote()
    {:ok, earlier} = SnakeConfiguredProfile.freeze(room)

    updated =
      Map.merge(earlier, %{
        "game_release" => "0.2.0",
        "adapter" => "snake-configured-steering-v1",
        "rules_version" => "snake-configured-steering-rules-v1",
        "movement_version" => "size-aware-radius-v1",
        "camera" => "own-follow-520"
      })

    html = render_component(&GameComponents.instructions/1, contract: updated, roster_count: 2)
    assert html =~ "candidata 0.2.0"
    assert html =~ "juego completo"
    assert html =~ "snake-steering-rules"
    assert html =~ "arcos más amplios"

    earlier_html =
      render_component(&GameComponents.instructions/1, contract: earlier, roster_count: 2)

    assert earlier_html =~ "candidata 0.1.0"
    refute earlier_html =~ "snake-steering-rules"

    for {contract, span} <- [{earlier, "880"}, {updated, "520"}] do
      game =
        render_component(&GameHTML.show/1,
          contract: contract,
          match_id: Ecto.UUID.generate(),
          user_id: 1,
          player_names: %{1 => "Uno", 2 => "Dos"},
          current_scope: nil,
          flash: %{}
        )

      assert game =~ ~s(data-game-release="#{contract["game_release"]}")
      assert game =~ ~s(data-camera-span="#{span}")
      assert game =~ ~s(class="game-layout")
      assert game =~ ~s(id="snake-performance")
    end
  end
end
