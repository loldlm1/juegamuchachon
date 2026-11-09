defmodule JuegamuchachonWeb.SnakePracticeJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Repo, Catalog, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.GameSettings

  setup do
    old = Application.fetch_env(:juegamuchachon, :snake_preview_enabled)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :snake_preview_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :snake_preview_enabled)
      end
    end)

    :ok
  end

  test "selected pure practice profile remains usable without a playable page" do
    {:ok, _} = configure(%{max_players: 2, duration_seconds: 30})
    assert {:ok, profile} = Juegamuchachon.Practice.snake_profile()
    assert profile["max_players"] == 2
    assert profile["duration_ms"] == 30_000
    assert profile["game_release"] == "0.5.2"
    assert profile["rules_version"] == "snake-configured-feedback-rules-v1"
    refute Catalog.available?(Catalog.snake_preview(), :practice)
  end

  test "practice, reset and forged or repeated completions have no durable financial or ranking effects",
       %{conn: conn} do
    Juegamuchachon.GameFixtures.runtime_setup()
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "200", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_game_room("snake-primitive")

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    conn = log_in_user(conn, user)
    before = durable(user.id)

    for _ <- 1..3 do
      assert get(conn, "/practica/serpientes").status == 404

      assert post(conn, "/practica/serpientes/completar", %{
               "winner" => user.id,
               "score" => 999_999,
               "prize" => "999999"
             }).status == 404

      assert post(conn, "/practica/serpientes/reset", %{}).status == 404
    end

    assert durable(user.id) == before
  end

  defp configure(attrs) do
    Repo.transact(fn ->
      gate = Rooms.lock_gate!()
      settings = GameSettings.ensure!("snake-primitive", gate)
      settings |> Ecto.Changeset.change(attrs) |> Repo.update()
    end)
  end

  defp durable(id) do
    %{
      wallet: Repo.get!(Wallets.Wallet, id),
      operations: Repo.all(from o in Wallets.Operation, where: o.user_id == ^id),
      entries: Repo.all(Wallets.Entry),
      participants: Repo.all(Rooms.Participation),
      matches: Repo.all(Rooms.Match),
      ranks:
        Juegamuchachon.Rankings.standings(
          :daily,
          Scope.for_user(Repo.get!(Juegamuchachon.Accounts.User, id))
        )
        # Freshness belongs to each read; compare the unchanged ranking facts.
        |> Map.drop([:cutoff, :read_at, :snapshot])
    }
  end
end
