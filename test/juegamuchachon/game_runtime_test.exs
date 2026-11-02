defmodule Juegamuchachon.GameRuntimeTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.{Games, GameRuntime, Rooms}
  alias Juegamuchachon.GameFixtures.Clock
  import Juegamuchachon.GameFixtures

  setup do
    runtime_setup()
    game_fixture()
  end

  test "finite server time, inactivity and authoritative movement ignore client clocks", %{
    actors: [actor | _],
    match: match
  } do
    assert {:ok, _} =
             GameRuntime.input(actor.identity, match.id, %{"seq" => 1, "action" => "right"})

    Clock.advance(1000)
    assert {:ok, state} = GameRuntime.advance(match.id)
    player = Enum.find(state["players"], &(&1["user_id"] == actor.user.id))
    assert player["position"] == 510
    Clock.advance(5000)
    assert {:ok, state} = GameRuntime.advance(match.id)
    player = Enum.find(state["players"], &(&1["user_id"] == actor.user.id))
    assert player["position"] == 549

    assert {:error, :invalid_input} =
             GameRuntime.input(actor.identity, match.id, %{
               "seq" => 2,
               "action" => "right",
               "time" => 999_999
             })

    assert Repo.get!(Rooms.Match, match.id).status == "running"
  end

  test "terminal result is frozen once, validated against roster and quoted contract, with no balance award",
       %{actors: actors, match: match} do
    wallets = Repo.all(Juegamuchachon.Wallets.Wallet)
    Clock.advance(10_000)

    assert {:ok, %{"status" => "pending_settlement", "outcome" => outcome}} =
             GameRuntime.advance(match.id)

    saved = Repo.get!(Rooms.Match, match.id)
    assert saved.outcome == outcome
    assert saved.outcome_saved_at

    assert Enum.sort(Enum.map(outcome["players"], & &1["user_id"])) ==
             Enum.sort(Enum.map(actors, & &1.user.id))

    assert outcome["payout_version"] == "fixture-highest-score-v1"
    assert {:ok, ^saved} = Games.save_outcome(match.id, saved.runtime_instance_id, outcome)

    assert {:error, :invalid_outcome} =
             Games.save_outcome(
               match.id,
               saved.runtime_instance_id,
               Map.put(outcome, "winner", 1)
             )

    assert {:error, :invalid_outcome} =
             Games.save_outcome(match.id, Ecto.UUID.generate(), outcome)

    assert Repo.all(Juegamuchachon.Wallets.Wallet) == wallets

    assert Repo.aggregate(
             from(o in Juegamuchachon.Wallets.Operation, where: o.kind == "room_commit"),
             :count
           ) == 2
  end

  test "invalid terminal outcomes never become a pending financial obligation", %{match: match} do
    contract = match.contract
    roster = Games.roster(match.id)
    fixture = Games.FiniteFixture.init(roster, contract, 0) |> Games.FiniteFixture.tick(10_000)
    outcome = Games.FiniteFixture.outcome(fixture)
    [one, two] = outcome["players"]

    for invalid <- [
          Map.put(outcome, "players", [one, one]),
          Map.put(outcome, "players", [Map.put(one, "user_id", 999_999), two]),
          Map.put(outcome, "rules_version", "custom"),
          Map.put(outcome, "payout_version", "winner-takes-all"),
          Map.put(outcome, "elapsed_ms", 0),
          Map.put(outcome, "players", [Map.put(one, "score", -1), two]),
          Map.put(outcome, "players", [Map.put(one, "rank", 2), two])
        ] do
      assert {:error, :invalid_outcome} =
               Games.save_outcome(match.id, match.runtime_instance_id, invalid)
    end

    assert Repo.get!(Rooms.Match, match.id).outcome == nil
  end

  test "ordinary authoritative ticks perform no database queries", %{match: match} do
    parent = self()
    handler = "game-no-db-#{Ecto.UUID.generate()}"

    :telemetry.attach(
      handler,
      [:juegamuchachon, :repo, :query],
      fn _, _, _, _ -> send(parent, :database_query) end,
      nil
    )

    try do
      Clock.advance(400)
      assert {:ok, %{"elapsed_ms" => 400}} = GameRuntime.advance(match.id)
      refute_receive :database_query, 50
    after
      :telemetry.detach(handler)
    end
  end

  test "sequences and account-wide rates survive reconnects and cap hostile input", %{
    actors: [actor | _],
    match: match
  } do
    for seq <- 1..20 do
      assert {:ok, _} =
               GameRuntime.input(actor.identity, match.id, %{"seq" => seq, "action" => "stop"})
    end

    assert {:error, :rate_limited} =
             GameRuntime.input(actor.identity, match.id, %{"seq" => 21, "action" => "stop"})

    Clock.advance(1000)

    assert {:error, :sequence} =
             GameRuntime.input(actor.identity, match.id, %{"seq" => 20, "action" => "left"})

    assert {:ok, state} = GameRuntime.subscribe(actor.identity, match.id, self())
    assert state["sequences"][Integer.to_string(actor.user.id)] == 20

    assert {:ok, _} =
             GameRuntime.input(actor.identity, match.id, %{"seq" => 21, "action" => "stop"})
  end

  test "a failed entity is contained and cannot be resumed; a sibling keeps running", %{
    match: match,
    actors: [actor | _]
  } do
    %{match: sibling, actors: [other | _]} = game_fixture()
    old = GameRuntime.pid(match.id)
    Process.exit(old, :kill)
    await(fn -> Repo.get!(Rooms.Match, match.id).status == "interrupted" end)
    assert GameRuntime.pid(match.id) == nil
    assert {:error, :not_launchable} = GameRuntime.launch(match.id)
    assert {:ok, %{"status" => "interrupted"}} = GameRuntime.view(actor.identity, match.id)
    assert {:ok, %{"status" => "running"}} = GameRuntime.view(other.identity, sibling.id)
  end

  test "a supervisor restart never reconstructs unfinished state or charges again", %{
    match: match,
    actors: [actor | _]
  } do
    boot = match.runtime_boot_id
    restart()
    refute GameRuntime.boot_id() == boot
    assert {:error, :not_launchable} = GameRuntime.launch(match.id)
    assert {:ok, %{"status" => "interrupted"}} = GameRuntime.view(actor.identity, match.id)

    assert Repo.aggregate(
             from(o in Juegamuchachon.Wallets.Operation, where: o.kind == "room_commit"),
             :count
           ) == 2
  end

  test "a valid never-connected accepted admission remains in the frozen native roster" do
    %{match: match, actors: actors} = game_fixture(count: 3, max: 3, pending_last: true)
    actor = List.last(actors)
    assert {:ok, state} = GameRuntime.subscribe(actor.identity, match.id, self())
    assert length(state["players"]) == 3
    assert Enum.any?(state["players"], &(&1["user_id"] == actor.user.id))

    assert {:ok, _} =
             GameRuntime.input(actor.identity, match.id, %{"seq" => 1, "action" => "left"})
  end

  test "one match's inputs never affect another fixed roster", %{
    match: match,
    actors: [actor | _]
  } do
    %{match: other, actors: [other_actor | _]} = game_fixture()

    assert {:error, :unauthorized} =
             GameRuntime.input(actor.identity, other.id, %{"seq" => 1, "action" => "right"})

    assert {:ok, _} =
             GameRuntime.input(actor.identity, match.id, %{"seq" => 1, "action" => "right"})

    Clock.advance(1000)
    GameRuntime.advance(match.id)
    GameRuntime.advance(other.id)
    assert {:ok, state} = GameRuntime.view(other_actor.identity, other.id)
    assert Enum.all?(state["players"], &(&1["position"] == 500))
  end

  test "supervised real timer emits bounded snapshots and terminates after saved outcome", %{
    match: match,
    actors: [actor | _]
  } do
    Application.put_env(:juegamuchachon, :game_runtime_auto_tick, true)
    pid = GameRuntime.pid(match.id)
    assert {:ok, _} = GameRuntime.subscribe(actor.identity, match.id, self())
    Clock.advance(200)
    send(pid, :tick)
    assert_receive {:game_state, %{"status" => "running", "elapsed_ms" => 200}}, 1000
    monitor = Process.monitor(pid)
    Clock.advance(10_000)
    assert_receive {:game_state, %{"status" => "pending_settlement"}}, 1000
    assert_receive {:DOWN, ^monitor, :process, ^pid, :normal}, 1000
    assert Repo.get!(Rooms.Match, match.id).status == "pending_settlement"
  end

  test "runtime contracts whitelist actual rule and fee versions", %{room: room} do
    assert {:ok, contract} = Games.Contracts.freeze(room)
    assert contract["payout_version"] == "fixture-highest-score-v1"

    for field <- [:rules_version, :fee_version, :game_key] do
      assert {:error, :unsupported_contract} =
               Games.Contracts.freeze(Map.put(room, field, "operator-metadata-only"))
    end

    assert {:error, :unsupported_contract} =
             Games.Contracts.freeze(%{room | fee_basis_points: 10_001})
  end

  defp await(fun) do
    assert Enum.reduce_while(1..100, false, fn _, _ ->
             if fun.(),
               do: {:halt, true},
               else:
                 (
                   Process.sleep(10)
                   {:cont, false}
                 )
           end)
  end
end
