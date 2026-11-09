defmodule JuegamuchachonWeb.SnakeCoilingJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements, Wallets}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(roster, _radius) do
      count = 20 * length(roster)

      %{
        seed: {51, 51, 51},
        food: for(i <- 1..count, do: {-150.0 * :math.sqrt(length(roster) / 2) + i / 100, 0.0})
      }
    end
  end

  setup do
    keys = [:snake_preview_enabled, :snake_initializer]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    Application.put_env(:juegamuchachon, :snake_initializer, Layout)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    :ok
  end

  for {direction, n, boosted, historical, selected} <- [
        {-1, 2, false, false, false},
        {1, 2, false, false, false},
        {-1, 6, true, false, false},
        {1, 6, true, false, false},
        {-1, 2, false, true, false},
        {1, 2, false, true, false},
        {-1, 2, false, false, true},
        {1, 2, false, false, true},
        {-1, 6, true, false, true},
        {1, 6, true, false, true}
      ] do
    @direction direction
    @n n
    @boosted boosted
    @historical historical
    @selected selected
    @tag boosted: boosted
    test "earned long body sustains coiling direction #{@direction}, N#{@n}, boosted #{@boosted}, historical #{@historical}, selected #{@selected} through authorized Channel inputs",
         %{conn: conn} do
      direction = @direction
      {match, first, second, a, b, extras} = start(conn, @n, @historical, @selected)

      assert match.contract["game_release"] ==
               if(@selected, do: "0.5.2", else: if(@historical, do: "0.3.0", else: "0.4.0"))

      assert match.contract["movement_version"] ==
               if(@historical, do: "size-aware-radius-v1", else: "coil-radius-v1")

      assert match.contract["rules_version"] ==
               if(@historical,
                 do: "snake-configured-impulso-rules-v1",
                 else:
                   if(@selected,
                     do: "snake-configured-feedback-rules-v1",
                     else: "snake-configured-coiling-rules-v1"
                   )
               )

      assert match.contract["boost_quantum_ms"] == 500
      financial_before = finance([first, second])
      input(a, 1, false)
      input(b, 1, false)
      for {_player, c} <- extras, do: input(c, 1, false)
      GameFixtures.Clock.advance(50)
      {:ok, grown} = GameRuntime.advance(match.id)
      assert own(grown, first)["score"] == 20 * @n

      {last, turns, nearest, max_points, max_arc, costs} =
        Enum.reduce(2..201, {grown, 0.0, 1000.0, 0, 0.0, []}, fn seq,
                                                                 {state, turns, nearest,
                                                                  max_points, max_arc, costs} ->
          Process.sleep(30)
          p = own(state, first)
          other = own(state, second)
          input(a, seq, @boosted and seq > 101, wrap(p["angle"] + direction * 1.0))
          input(b, seq, false, wrap(other["angle"] + direction * 1.0))

          for {player, c} <- extras,
              do: input(c, seq, false, wrap(own(state, player)["angle"] + direction))

          GameFixtures.Clock.advance(100)
          {micros, {:ok, next}} = :timer.tc(fn -> GameRuntime.advance(match.id) end)
          q = own(next, first)
          delta = wrap(q["angle"] - p["angle"])
          assert direction * delta > 0
          assert q["deaths"] == 0
          assert q["score"] >= 40
          distant = q["body"] |> Enum.drop(40) |> Enum.chunk_every(2, 1, :discard)

          distance =
            Enum.reduce(distant, 1000.0, fn [u, v], best -> min(best, segment(q, u, v)) end)

          {next, turns + direction * delta / (2 * :math.pi()), min(nearest, distance),
           max(max_points, length(q["body"])), max(max_arc, arc(q["body"])), [micros | costs]}
        end)

      assert turns > if(@historical, do: 5, else: if(@boosted, do: 7, else: 8))
      if @historical, do: assert(nearest > 70), else: assert(nearest < 3)

      IO.puts(
        "COILING_OBSERVATION:" <>
          Jason.encode!(%{
            game_release: match.contract["game_release"],
            roster: @n,
            boosted: @boosted,
            direction: direction,
            elapsed_ms: last["elapsed_ms"] - grown["elapsed_ms"],
            turns: turns,
            nearest_distant_trail: nearest,
            maximum_body_points: max_points,
            maximum_body_arc: max_arc,
            advance_microseconds: %{
              mean: Enum.sum(costs) / length(costs),
              maximum: Enum.max(costs)
            },
            private_snapshot_bytes: byte_size(Jason.encode!(read(a)))
          })
      )

      p = own(last, first)
      assert length(p["body"]) >= 47
      assert read(a)["impulso"]["reason"] in ["earned_mass", "prepaid"]
      assert p["boosting"] == @boosted
      assert p["score"] >= if(@boosted, do: 99, else: 40)
      assert read(b)["impulso"]["user_id"] == second.user.id
      assert finance([first, second]) == financial_before

      page = get(first.conn, "/partidas/#{match.id}") |> html_response(410)
      refute page =~ "game-canvas"
      assert page =~ "/partidas/#{match.id}/resultado"
      assert get(first.conn, "/practica/serpientes").status == 404
    end
  end

  test "candidate preserves swept simultaneous opponent contacts, protected credit and exact finite settlement",
       %{conn: conn} do
    {match, first, second, a, b, []} = start(conn, 2, false)
    before = finance([first, second])
    input(a, 1, false, 0.0)
    input(b, 1, false, :math.pi())
    GameFixtures.Clock.advance(1600)
    {:ok, collided} = GameRuntime.advance(match.id)

    for player <- [first, second] do
      p = own(collided, player)
      assert p["deaths"] == 1
      assert p["protected_ms"] == 2000
      assert p["last_drop"] == div(p["last_loss"], 2)
    end

    assert own(collided, first)["last_loss"] == 40
    assert Enum.any?(collided["food"], &(&1["kind"] == "collision" and &1["value"] == 20))
    assert read(a)["impulso"]["reason"] == "protected"
    assert read(b)["impulso"]["reason"] == "protected"
    assert finance([first, second]) == before
    GameFixtures.Clock.advance(300_000 - collided["elapsed_ms"])
    assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
    assert outcome["elapsed_ms"] == 300_000
    assert outcome["rules_version"] == "snake-configured-coiling-rules-v1"
    assert match.contract["game_release"] == "0.4.0"
    assert {:ok, settled} = Settlements.settle(match.id)
    assert {:ok, ^settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["gross_minor"] == 20000
    assert settled.financial_receipt["fee_minor"] == 3000
    assert Enum.sum(Enum.map(settled.financial_receipt["players"], & &1["prize_minor"])) == 17000

    {:ok, standings} =
      Juegamuchachon.Settlements.Standings.read(get_session(first.conn, :user_token), match.id)

    assert standings.finality == :settled
    assert length(standings.players) == 2

    for player <- [first, second] do
      row = Enum.find(settled.financial_receipt["players"], &(&1["user_id"] == player.user.id))
      projected = Enum.find(standings.players, &(&1.username == player.user.username))
      saved = Enum.find(outcome["players"], &(&1["user_id"] == player.user.id))

      assert {projected.score, projected.rank, projected.prize_minor, projected.net_minor} ==
               {saved["score"], saved["rank"], row["prize_minor"], row["net_minor"]}

      assert projected.net_minor == projected.prize_minor - row["entry_minor"]

      assert projected.prize_minor ==
               Repo.one(
                 from e in Wallets.Entry,
                   where:
                     e.operation_id == ^row["operation_id"] and
                       e.account == ^"user:#{player.user.id}:available",
                   select: fragment("COALESCE(SUM(?),0)::bigint", e.delta_minor)
               )

      refute inspect(standings) =~ row["operation_id"]
      wallet = Repo.get!(Wallets.Wallet, player.user.id)
      assert wallet.available_minor == 10000 + row["prize_minor"]
      assert wallet.reserved_minor == 0

      assert Repo.aggregate(
               from(o in Wallets.Operation,
                 where: o.user_id == ^player.user.id and o.kind == "match_settlement"
               ),
               :count
             ) == 1

      assert {:ok, result, _} = live(player.conn, "/partidas/#{match.id}/resultado")
      assert has_element?(result, "#match-prize", Juegamuchachon.Money.format(row["prize_minor"]))
      assert has_element?(result, "#result-players [data-result-row]", player.user.username)
    end
  end

  defp arc(body),
    do:
      body
      |> Enum.chunk_every(2, 1, :discard)
      |> Enum.reduce(0.0, fn [a, b], sum ->
        sum + :math.sqrt(:math.pow(a["x"] - b["x"], 2) + :math.pow(a["y"] - b["y"], 2))
      end)

  defp wrap(a), do: :math.atan2(:math.sin(a), :math.cos(a))

  defp segment(p, a, b) do
    dx = b["x"] - a["x"]
    dy = b["y"] - a["y"]

    t =
      if dx * dx + dy * dy == 0,
        do: 0.0,
        else:
          min(
            1.0,
            max(0.0, ((p["x"] - a["x"]) * dx + (p["y"] - a["y"]) * dy) / (dx * dx + dy * dy))
          )

    :math.sqrt(:math.pow(p["x"] - a["x"] - t * dx, 2) + :math.pow(p["y"] - a["y"] - t * dy, 2))
  end

  defp finance(players) do
    ids = Enum.map(players, & &1.user.id)

    {Repo.all(from w in Wallets.Wallet, where: w.user_id in ^ids, order_by: w.user_id),
     Repo.all(from o in Wallets.Operation, where: o.user_id in ^ids, order_by: o.id)}
  end

  defp read(channel) do
    ref = Phoenix.ChannelTest.push(channel, "snapshot", %{})
    assert_reply ref, :ok, state
    state
  end

  defp start(conn, n, historical, selected \\ false) do
    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
        settings |> Ecto.Changeset.change(max_players: n) |> Repo.update()
      end)

    {:ok, room} =
      cond do
        selected ->
          Rooms.open_game_room("snake-primitive")

        historical ->
          {:ok, q} = Juegamuchachon.Games.SnakeImpulsoProfile.quote(%{max_players: n})
          Repo.insert(struct(Rooms.Room, q))

        true ->
          {:ok, q} = Juegamuchachon.Games.SnakeCoilingProfile.quote(%{max_players: n})
          Repo.insert(struct(Rooms.Room, q))
      end

    players =
      for _ <- 1..n do
        user = user_fixture()
        player = log_in_user(conn, user)

        post(player, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert {:ok, _} =
                 Juegamuchachon.GameFixtures.reserve_saved_snake(player, room.id, %{
                   "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
                 })

        %{user: user, conn: player}
      end

    [first, second | rest] = players

    for player <- players,
        do:
          assert(
            {:ok, _, _} =
              live(
                Juegamuchachon.GameFixtures.connect_saved_snake(player.conn, room.id),
                "/salas/#{room.id}"
              )
          )

    match = Repo.get_by!(Rooms.Match, room_id: room.id)

    {match, first, second, channel(first, match.id), channel(second, match.id),
     Enum.map(rest, &{&1, channel(&1, match.id)})}
  end

  defp channel(player, id) do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(player.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> id)

    channel
  end

  defp input(channel, seq, boost, angle \\ 0.0) do
    ref =
      Phoenix.ChannelTest.push(channel, "input", %{
        "seq" => seq,
        "angle" => angle,
        "boost" => boost
      })

    receive do
      %Phoenix.Socket.Reply{ref: ^ref, status: :ok, payload: %{"seq" => ^seq}} ->
        :ok

      %Phoenix.Socket.Reply{ref: ^ref, status: status, payload: payload} ->
        flunk("Input #{seq} rejected: #{inspect({status, payload})}")
    after
      1_000 -> flunk("Input #{seq} ACK timed out after one second")
    end
  end

  defp own(state, player), do: Enum.find(state["players"], &(&1["user_id"] == player.user.id))
end
