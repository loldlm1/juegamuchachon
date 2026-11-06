defmodule JuegamuchachonWeb.SnakeSelectionJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements, Wallets}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule EarnedLayout do
    def initialize(_roster, _radius),
      do: %{seed: {51, 51, 51}, food: for(i <- 1..40, do: {-150.0 + i / 100, 0.0})}
  end

  setup do
    keys = [:snake_preview_enabled, :snake_initializer]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    Application.put_env(:juegamuchachon, :snake_initializer, EarnedLayout)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    :ok
  end

  for {profile, release, expected_cost} <- [{:original, "0.2.0", 4}, {:selected, "0.5.0", 2}],
      tactic <- [:chase, :escape] do
    @profile profile
    @release release
    @expected_cost expected_cost
    @tactic tactic

    test "#{profile} earned leader #{tactic} measures paid distance and retained mass through a finite persisted match",
         %{conn: conn} do
      {match, players, [leader, rival]} = start(conn, @profile)
      assert match.contract["game_release"] == @release
      before_money = finance(players)
      command(leader, 1, 0.0, false)
      command(rival, 1, :math.pi(), false)
      grown = advance(match, 50)
      assert hd(grown["players"])["score"] == 40
      heading = if @tactic == :chase, do: 0.0, else: :math.pi()

      {positioned, first_second_turn} =
        Enum.reduce(1..40, {grown, nil}, fn tick, {_state, turn} ->
          if rem(tick - 1, 4) == 0 do
            Process.sleep(35)
            seq = 2 + div(tick - 1, 4)
            command(leader, seq, heading, false)
            command(rival, seq, heading, false)
          end

          next = advance(match, 50)
          assert Enum.all?(next["players"], &(&1["deaths"] == 0))
          {next, if(tick == 20, do: hd(next["players"])["angle"], else: turn)}
        end)

      [p, other] = positioned["players"]

      {last, mass_cost, paid_ticks, leader_distance, rival_distance} =
        Enum.reduce(1..20, {positioned, 0, 0, 0.0, 0.0}, fn tick,
                                                            {state, cost, paid, distance,
                                                             peer_distance} ->
          if rem(tick - 1, 4) == 0 do
            Process.sleep(35)
            seq = 12 + div(tick - 1, 4)
            command(leader, seq, heading, true)
            command(rival, seq, heading, false)
          end

          next = advance(match, 50)
          [a, b] = state["players"]
          [q, peer] = next["players"]
          assert q["deaths"] == 0 and peer["deaths"] == 0
          assert q["boosting"] and not peer["boosting"]
          remaining = MapSet.new(Enum.map(next["food"], & &1["id"]))

          picked =
            for food <- state["food"],
                not MapSet.member?(remaining, food["id"]),
                do: food["value"]

          # With no collision and only one paid actor, observed food removal
          # plus total retained scores isolates actual mass spent, even when
          # a real generated pickup happens on the same paid tick.
          spent = a["score"] + b["score"] + Enum.sum(picked) - q["score"] - peer["score"]
          {next, cost + spent, paid + 1, distance + gap(a, q), peer_distance + gap(b, peer)}
        end)

      [q, peer] = last["players"]
      assert paid_ticks == 20
      assert mass_cost == @expected_cost
      assert_in_delta leader_distance, 150.0, 0.1
      assert_in_delta rival_distance, 90.0, 0.1
      longitudinal_before = other["x"] - p["x"]
      longitudinal_after = peer["x"] - q["x"]
      expected_change = if @tactic == :chase, do: -60.0, else: 60.0
      assert_in_delta longitudinal_after - longitudinal_before, expected_change, 0.1
      assert finance(players) == before_money

      IO.puts(
        "TUNING_OBSERVATION:" <>
          Jason.encode!(%{
            scope:
              "controlled earned-food HTTP/Channel/PostgreSQL tactic; accelerated game clock, not ordinary quality",
            game_release: @release,
            tactic: @tactic,
            seed: [51, 51, 51],
            initial_earned_mass: 40,
            positioned_elapsed_ms: positioned["elapsed_ms"],
            paid_ms: 1000,
            paid_ticks: paid_ticks,
            mass_spent: mass_cost,
            leader_score_before: p["score"],
            leader_score_after: q["score"],
            leader_distance: leader_distance,
            rival_distance: rival_distance,
            longitudinal_gap_before: longitudinal_before,
            longitudinal_gap_after: longitudinal_after,
            head_gap_before: gap(p, other),
            head_gap_after: gap(q, peer),
            leader_heading_after_first_preparation_second: first_second_turn,
            leader_body_points: length(q["body"]),
            deaths: [q["deaths"], peer["deaths"]]
          })
      )

      GameFixtures.Clock.advance(300_000 - last["elapsed_ms"])
      assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
      assert outcome["elapsed_ms"] == 300_000
      assert {:ok, settled} = Settlements.settle(match.id)
      assert {:ok, ^settled} = Settlements.settle(match.id)
      assert settled.financial_receipt["gross_minor"] == 20_000
      assert settled.financial_receipt["fee_minor"] == 3000
      assert settled.financial_receipt["pool_minor"] == 17_000
      assert settled.financial_receipt["game_release"] == @release

      for player <- players do
        assert get(player.conn, "/partidas/#{match.id}/resultado") |> html_response(200) =~
                 "Resultado"

        assert Repo.aggregate(
                 from(o in Wallets.Operation,
                   where: o.user_id == ^player.user.id and o.kind == "match_settlement"
                 ),
                 :count
               ) == 1
      end
    end
  end

  for {profile, release} <- [{:original, "0.2.0"}, {:selected, "0.5.0"}] do
    @error_profile profile
    @error_release release
    test "#{profile} actual sequence and finite-ending Channel rejections retain financial authority",
         %{conn: conn} do
      {match, players, [leader, _]} = start(conn, @error_profile)
      assert match.contract["game_release"] == @error_release
      before_money = finance(players)
      command(leader, 1, 0.0, false)
      grown = advance(match, 50)

      duplicate =
        Phoenix.ChannelTest.push(leader, "input", %{"seq" => 1, "angle" => 0.0, "boost" => false})

      assert_reply duplicate, :error, %{reason: "sequence"}
      GameFixtures.Clock.advance(299_950 - grown["elapsed_ms"])
      assert {:ok, %{"status" => "running"}} = GameRuntime.advance(match.id)
      GameFixtures.Clock.advance(50)

      final =
        Phoenix.ChannelTest.push(leader, "input", %{"seq" => 2, "angle" => 0.0, "boost" => false})

      assert_reply final, :error, %{reason: "finished"}
      saved = Repo.get!(Rooms.Match, match.id)
      assert saved.status == "pending_settlement" and saved.outcome["elapsed_ms"] == 300_000
      assert finance(players) == before_money
      assert {:ok, settled} = Settlements.settle(match.id)
      assert {:ok, ^settled} = Settlements.settle(match.id)

      IO.puts(
        "REJECTION_OBSERVATION:" <>
          Jason.encode!(%{
            game_release: @error_release,
            duplicate_reason: "sequence",
            finite_ending_reason: "finished",
            gross_minor: settled.financial_receipt["gross_minor"],
            fee_minor: settled.financial_receipt["fee_minor"]
          })
      )
    end
  end

  defp gap(a, b), do: :math.sqrt(:math.pow(a["x"] - b["x"], 2) + :math.pow(a["y"] - b["y"], 2))

  defp advance(match, elapsed) do
    GameFixtures.Clock.advance(elapsed)
    {:ok, state} = GameRuntime.advance(match.id)
    state
  end

  defp finance(players) do
    ids = Enum.map(players, & &1.user.id)

    {Repo.all(from w in Wallets.Wallet, where: w.user_id in ^ids, order_by: w.user_id),
     Repo.all(from o in Wallets.Operation, where: o.user_id in ^ids, order_by: o.id)}
  end

  defp command(channel, seq, angle, boost) do
    ref =
      Phoenix.ChannelTest.push(channel, "input", %{
        "seq" => seq,
        "angle" => angle,
        "boost" => boost
      })

    assert_reply ref, :ok, %{"seq" => ^seq}
  end

  defp start(conn, profile) do
    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
        settings |> Ecto.Changeset.change(max_players: 2) |> Repo.update()
      end)

    {:ok, room} =
      if profile == :original do
        {:ok, quote} = Juegamuchachon.Games.SnakeSteeringProfile.quote(%{max_players: 2})
        Repo.insert(struct(Rooms.Room, quote))
      else
        Rooms.open_game_room("snake-primitive")
      end

    players =
      for _ <- 1..2 do
        user = user_fixture()
        player = log_in_user(conn, user)

        post(player, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert post(player, "/salas/#{room.id}/entrar", %{
                 "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
               })
               |> redirected_to() == "/salas/#{room.id}"

        %{user: user, conn: player}
      end

    for player <- players, do: assert({:ok, _, _} = live(player.conn, "/salas/#{room.id}"))
    match = Repo.get_by!(Rooms.Match, room_id: room.id)

    channels =
      for player <- players do
        assert {:ok, socket} =
                 Phoenix.ChannelTest.connect(GameSocket, %{},
                   connect_info: %{
                     session: %{"user_token" => get_session(player.conn, :user_token)}
                   }
                 )

        assert {:ok, _, channel} = subscribe_and_join(socket, GameChannel, "game:" <> match.id)
        channel
      end

    {match, players, channels}
  end
end
