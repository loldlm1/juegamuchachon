defmodule JuegamuchachonWeb.SnakeAdaptiveJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{GameFixtures, GameRuntime, Games, Repo, Rooms, Settlements}
  alias Juegamuchachon.Games.SnakeAdaptiveProfile
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule WallClock do
    @behaviour Juegamuchachon.Clock
    def utc_now,
      do:
        DateTime.add(
          DateTime.new!(Date.utc_today(), ~T[16:00:00], "Etc/UTC"),
          div(GameFixtures.Clock.monotonic_ms(), 1000),
          :second
        )
  end

  defmodule Layout do
    def initialize(roster, radius) do
      %{
        food: Application.fetch_env!(:juegamuchachon, :adaptive_test_food),
        # Choose only private RNG seeds: replacements avoid the controlled straight
        # input paths, so initial natural-food pickups remain identifiable.
        seed:
          {50, length(roster),
           Map.fetch!(
             %{
               2 => 2,
               3 => 1,
               4 => 1,
               5 => 5,
               6 => 2,
               7 => 37,
               8 => 10,
               9 => 391,
               10 => 13,
               11 => 12215,
               12 => 142
             },
             length(roster)
           )},
        roster: roster,
        radius: radius
      }
    end
  end

  setup do
    old =
      Map.new(
        [:snake_preview_enabled, :snake_initializer, :adaptive_test_food, :clock],
        &{&1, Application.fetch_env(:juegamuchachon, &1)}
      )

    Application.put_env(:juegamuchachon, :clock, WallClock)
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

  for n <- 2..12 do
    @n n
    test "actual #{@n}-player roster collects, locks deadline and settles quoted actual prizes once",
         %{conn: conn} do
      n = @n
      scores = Enum.to_list((n - 1)..0//-1)

      %{room: room, players: players, match: match, channels: channels} =
        start(conn, scores, %{max_players: if(rem(n, 2) == 0, do: n, else: 12)})

      {:ok, initial} = GameRuntime.advance(match.id)
      assert length(initial["players"]) == n
      assert initial["natural_introduced"] == 20 * n
      assert length(initial["food"]) == 20 * n
      assert_in_delta initial["arena_radius"], 400 * :math.sqrt(n / 2), 0.00051
      GameFixtures.Clock.advance(50)
      {:ok, picked} = GameRuntime.advance(match.id)
      assert Enum.map(picked["players"], & &1["score"]) == scores
      assert picked["natural_introduced"] == 20 * n
      GameFixtures.Clock.advance(950)
      {:ok, replaced} = GameRuntime.advance(match.id)
      assert replaced["natural_introduced"] == 20 * n + min(n, Enum.sum(scores))
      assert length(replaced["food"]) <= 20 * n
      advance(match.id, 299_000)
      {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
      assert Enum.map(outcome["players"], & &1["score"]) == scores
      assert Enum.map(outcome["players"], & &1["rank"]) == Enum.to_list(1..n)

      assert Games.save_outcome(
               match.id,
               match.runtime_instance_id,
               Map.put(outcome, "players", [])
             ) == {:error, :invalid_outcome}

      assert GameRuntime.input(hd(channels).assigns.identity, match.id, %{
               "seq" => 2,
               "angle" => 0.0,
               "boost" => false
             }) == {:error, :unauthorized}

      saved = Repo.get!(Rooms.Match, match.id).outcome
      GameFixtures.Clock.advance(900_000)
      assert Repo.get!(Rooms.Match, match.id).outcome == saved
      {:ok, settled} = Settlements.settle(match.id)
      assert {:ok, ^settled} = Settlements.settle(match.id)
      expected = SnakeAdaptiveProfile.schedule(match.contract, n)
      assert Enum.map(settled.financial_receipt["players"], & &1["prize_minor"]) == expected
      assert settled.financial_receipt["gross_minor"] == n * 10_000
      assert settled.financial_receipt["fee_minor"] == n * 1500
      assert pot(match.id) == 0
      assert_standings(settled, players)

      for {player, prize} <- Enum.zip(players, expected) do
        {:ok, result, _} = live(player.conn, "/partidas/#{match.id}/resultado")
        assert has_element?(result, "#match-prize", Juegamuchachon.Money.format(prize))
        assert has_element?(result, "#match-net", Juegamuchachon.Money.format(prize - 10_000))
        assert has_element?(result, "#adaptive-result-explanation", "puestos ocupados")
        {:ok, wallet, _} = live(player.conn, "/saldo")

        assert has_element?(
                 wallet,
                 "#available-balance",
                 Juegamuchachon.Money.format(10_000 + prize)
               )

        assert Repo.aggregate(
                 from(o in Juegamuchachon.Wallets.Operation,
                   where: o.user_id == ^player.user.id and o.kind == "match_settlement"
                 ),
                 :count
               ) == 1
      end

      {:ok, ranking, _} = live(hd(players).conn, "/ranking")
      assert has_element?(ranking, "#ranking-own", hd(players).user.username)

      assert has_element?(
               ranking,
               "#ranking-own",
               Juegamuchachon.Money.format(hd(expected) - 10_000)
             )

      assert Repo.get!(Rooms.Room, room.id).status == "finished"
    end
  end

  for {label, scores, expected} <- [
        {"three second", [6, 4, 4, 4, 1, 0], [12400, 9534, 9533, 9533, 6000, 4000]},
        {"three first", [4, 4, 4, 2, 1, 0], [10967, 10967, 10966, 8100, 6000, 4000]},
        {"four second", [6, 4, 4, 4, 4, 0], [12400, 8650, 8650, 8650, 8650, 4000]},
        {"four first", [4, 4, 4, 4, 1, 0], [10250, 10250, 10250, 10250, 6000, 4000]},
        {"two disjoint", [4, 6, 4, 1, 1, 0], [10250, 12400, 10250, 7050, 7050, 4000]},
        {"saved-order cents", [4, 6, 4, 4, 1, 0], [9534, 12400, 9533, 9533, 6000, 4000]},
        {"all six zero", [0, 0, 0, 0, 0, 0], [8500, 8500, 8500, 8500, 8500, 8500]},
        {"all twelve zero", List.duplicate(0, 12), List.duplicate(8500, 12)}
      ] do
    @scores scores
    @expected expected
    test "real food and deadline preserve #{label} occupied block", %{conn: conn} do
      %{match: match, players: players} = start(conn, @scores)
      advance(match.id, 300_000)
      {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
      by_id = Map.new(outcome["players"], &{&1["user_id"], &1["score"]})
      assert Enum.map(players, &by_id[&1.user.id]) == @scores
      {:ok, settled} = Settlements.settle(match.id)
      assert Enum.map(settled.financial_receipt["players"], & &1["prize_minor"]) == @expected
      assert settled.financial_receipt["fee_minor"] == 1500 * length(players)
      assert_standings(settled, players)

      assert Enum.sum(@expected) + settled.financial_receipt["fee_minor"] ==
               10_000 * length(players)

      {:ok, result, _} = live(hd(players).conn, "/partidas/#{match.id}/resultado")
      assert has_element?(result, "#adaptive-result-explanation", "orden guardado")
      assert has_element?(result, "#result-players", "puesto")
    end
  end

  test "challenging fees and entry profiles travel through offered quotes and actual settlement",
       %{conn: conn} do
    for {attrs, scores, expected, fee} <- [
          {%{fee_basis_points: 1550}, [2, 1, 0], [12028, 8599, 4723], 4650},
          {%{entry_minor: 200, fee_basis_points: 0}, [4, 3, 2, 1, 0], [289, 245, 209, 157, 100],
           0},
          {%{entry_minor: 100, fee_basis_points: 8350}, [2, 1, 0], [23, 17, 10], 250},
          {%{fee_basis_points: 9999}, [1, 0], [1, 1], 19998}
        ] do
      %{match: match, room: room, players: players} = start(conn, scores, attrs)
      advance(match.id, 300_000)
      {:ok, %{"outcome" => _}} = GameRuntime.advance(match.id)
      {:ok, settled} = Settlements.settle(match.id)
      assert settled.financial_receipt["fee_minor"] == fee
      assert Enum.map(settled.financial_receipt["players"], & &1["prize_minor"]) == expected
      assert Enum.sum(expected) + fee == length(scores) * room.entry_minor
      assert_standings(settled, players)
    end

    before = Repo.aggregate(Rooms.Room, :count)

    assert {:error, :infeasible_profile} =
             Rooms.open_snake_adaptive_room(%{entry_minor: 100, fee_basis_points: 9910})

    assert Repo.aggregate(Rooms.Room, :count) == before
  end

  test "zero or one never starts, and a locked partial roster cannot accept replacements", %{
    conn: conn
  } do
    {:ok, room} = Rooms.open_snake_adaptive_room()
    assert Repo.get_by(Rooms.Match, room_id: room.id) == nil
    first = funded(conn)
    reserve(first, room)

    {:ok, _view, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
        "/salas/#{room.id}"
      )

    assert {:ok, _} = GameFixtures.ready_saved_snake(first.conn, room.id)
    assert Repo.get_by(Rooms.Match, room_id: room.id) == nil
    {:ok, _} = Rooms.cancel_fixture_room(room.id)
    %{room: running, match: match} = start(conn, [1, 0])
    outsider = funded(conn)

    reserve_response =
      post(outsider.conn, "/salas/#{running.id}/entrar", %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => running.id}
      })

    assert reserve_response.status == 403
    assert length(Games.roster(match.id)) == 2
    assert Repo.get_by(Rooms.Participation, room_id: running.id, user_id: outsider.user.id) == nil
  end

  defp start(conn, scores, attrs \\ %{}) do
    n = length(scores)
    {:ok, room} = Rooms.open_snake_adaptive_room(attrs)
    players = for _ <- 1..n, do: funded(conn)
    radius = 400 * :math.sqrt(n / 2)
    spawn = 150 * :math.sqrt(n / 2)

    near =
      scores
      |> Enum.with_index()
      |> Enum.flat_map(fn {count, i} ->
        phi = :math.pi() + 2 * :math.pi() * i / n

        for j <- Enum.take(1..max(count, 1), count),
            do: {(spawn - j / 10) * :math.cos(phi), (spawn - j / 10) * :math.sin(phi)}
      end)

    phi = :math.pi() / (2 * n)

    rest =
      for i <- 1..(20 * n - length(near)),
          do:
            {(radius - 40 - i / 1000) * :math.cos(phi), (radius - 40 - i / 1000) * :math.sin(phi)}

    Application.put_env(:juegamuchachon, :adaptive_test_food, near ++ rest)

    for p <- players do
      quote = get(p.conn, "/salas/#{room.id}") |> html_response(200)
      assert quote =~ "adaptive-prize-schedules"
      assert quote =~ "prize-schedule-#{n}"
      assert quote =~ "#{n} participantes"
      reserve(p, room)
    end

    [first | others] = players

    {:ok, view, _} =
      live(
        Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
        "/salas/#{room.id}"
      )

    connections =
      for p <- others do
        token = get_session(p.conn, :user_token)
        {:ok, %{connection: connection}} = Rooms.connect(token, room.id)
        render(view)
        {token, connection.id}
      end

    unless Repo.get_by(Rooms.Match, room_id: room.id) do
      assert {:ok, _} = GameFixtures.ready_saved_snake(first.conn, room.id)

      for {token, id} <- connections do
        {:ok, _} = Rooms.ready(token, id, %{"ready" => "true"})
        render(view)
      end
    end

    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    assert has_element?(view, "#match-roster-size", "#{n}")
    assert has_element?(view, "#prize-schedule-#{n}")
    GenServer.stop(view.pid, :normal)

    channels =
      for {p, i} <- Enum.with_index(players) do
        {:ok, socket} =
          Phoenix.ChannelTest.connect(GameSocket, %{},
            connect_info: %{session: %{"user_token" => get_session(p.conn, :user_token)}}
          )

        {:ok, %{"status" => "running"}, channel} =
          subscribe_and_join(socket, GameChannel, "game:" <> match.id)

        angle = 2 * :math.pi() * i / n
        angle = :math.atan2(:math.sin(angle), :math.cos(angle))

        assert_reply Phoenix.ChannelTest.push(channel, "input", %{
                       "seq" => 1,
                       "angle" => angle,
                       "boost" => false
                     }),
                     :ok,
                     %{"seq" => 1}

        channel
      end

    %{room: room, players: players, match: Repo.get!(Rooms.Match, match.id), channels: channels}
  end

  defp advance(id, ms) do
    for _ <- 1..div(ms, 1000) do
      GameFixtures.Clock.advance(1000)
      {:ok, _} = GameRuntime.advance(id)
    end
  end

  defp funded(conn) do
    user = user_fixture()
    conn = log_in_user(conn, user)

    post(conn, "/saldo/recargas", %{
      "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
    })

    %{user: user, conn: conn}
  end

  defp reserve(p, r),
    do:
      Juegamuchachon.GameFixtures.reserve_saved_snake(p.conn, r.id, %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => r.id}
      })

  defp pot(id),
    do:
      Repo.one(
        from e in Juegamuchachon.Wallets.Entry,
          where: e.account == ^"match:#{id}:pot",
          select: fragment("COALESCE(SUM(?),0)::bigint", e.delta_minor)
      )

  defp assert_standings(match, players) do
    first = hd(players)

    {:ok, data} =
      Juegamuchachon.Settlements.Standings.read(get_session(first.conn, :user_token), match.id)

    assert data.finality == :settled
    assert data.points_state == :saved
    assert length(data.players) == length(players)

    for player <- players do
      row = Enum.find(data.players, &(&1.username == player.user.username))
      saved = Enum.find(match.outcome["players"], &(&1["user_id"] == player.user.id))
      receipt = Settlements.owner_receipt(match, player.user.id)
      assert {row.score, row.rank} == {saved["score"], saved["rank"]}
      assert {row.prize_minor, row.net_minor} == {receipt["prize_minor"], receipt["net_minor"]}
      assert row.net_minor == row.prize_minor - receipt["entry_minor"]

      assert row.prize_minor ==
               Repo.one(
                 from e in Juegamuchachon.Wallets.Entry,
                   where:
                     e.operation_id == ^receipt["operation_id"] and
                       e.account == ^"user:#{player.user.id}:available",
                   select: fragment("COALESCE(SUM(?),0)::bigint", e.delta_minor)
               )

      refute inspect(data) =~ receipt["operation_id"]
    end
  end
end
