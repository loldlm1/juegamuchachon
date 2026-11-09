defmodule JuegamuchachonWeb.SnakeContactJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(roster, radius) do
      n = length(roster)

      layout = Application.get_env(:juegamuchachon, :snake_contact_layout, :single)
      first_count = if layout == :dense, do: 38, else: 9
      second = if layout == :dual, do: for(i <- 1..9, do: {150.0 - i / 100, 0.0}), else: []
      deadline = if layout == :deadline, do: [{0.0, 8.0}], else: []
      first = for(i <- 1..first_count, do: {-150.0 * :math.sqrt(n / 2) + i / 100, 0.0})
      rest = 20 * n - length(first) - length(second) - length(deadline)

      %{
        seed: {53, 53, 53},
        food: first ++ second ++ deadline ++ for(i <- 1..rest, do: {i / 10, -radius + 30})
      }
    end
  end

  setup do
    keys = [:snake_preview_enabled, :snake_initializer, :snake_contact_layout]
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

  for n <- [2, 3, 12] do
    @n n
    test "#{n} genuine heads converge simultaneously without size or account-order priority", %{
      conn: conn
    } do
      {match, players, channels} = start(conn, @n)

      for {p, ch} <- Enum.zip(players, channels) do
        {:ok, initial} = GameRuntime.advance(match.id)
        input(ch, 1, false, own(initial, p)["angle"])
      end

      GameFixtures.Clock.advance(50)
      {:ok, grown} = GameRuntime.advance(match.id)
      assert own(grown, hd(players))["score"] == 9
      {lost, seq} = until_contact(match.id, players, channels, 2)
      assert Enum.all?(lost["players"], &(&1["deaths"] == 1))
      assert Enum.uniq(Enum.map(lost["players"], & &1["last_collision_ms"])) |> length() == 1
      assert own(lost, hd(players))["last_loss"] == 9
      assert Enum.all?(lost["players"], &(&1["score"] == 0 && &1["protected_ms"] == 2000))
      assert Enum.sum(for f <- lost["food"], f["kind"] == "collision", do: f["value"]) == 4
      assert Enum.all?(lost["players"], &(abs(body_length(&1["body"]) - 48) < 0.03))

      for {p, ch} <- Enum.zip(players, channels),
          do: input(ch, seq, true, own(lost, p)["angle"] + 0.5)

      GameFixtures.Clock.advance(50)
      {:ok, protected} = GameRuntime.advance(match.id)

      assert Enum.all?(
               protected["players"],
               &(&1["deaths"] == 1 && &1["score"] == 0 && &1["protected_ms"] == 1950)
             )

      assert Enum.all?(protected["players"], &(not &1["boosting"]))
      conservation(protected)
      GameFixtures.Clock.advance(300_000)
      {cost, result} = :timer.tc(fn -> GameRuntime.advance(match.id) end)
      assert {:ok, %{"outcome" => outcome}} = result
      IO.puts("CONTACT_PUBLIC_CATCHUP:" <> Jason.encode!(%{players: @n, catchup_us: cost}))
      assert {:ok, settled} = Settlements.settle(match.id)
      assert settled.outcome == outcome
      assert settled.financial_receipt["gross_minor"] == @n * 10_000
      assert settled.financial_receipt["fee_minor"] == @n * 1500
      assert {:ok, retry} = Settlements.settle(match.id)
      assert retry.financial_receipt == settled.financial_receipt

      assert {:error, :unauthorized} =
               GameRuntime.input(hd(channels).assigns.identity, match.id, %{
                 "seq" => 9999,
                 "angle" => 0.0,
                 "boost" => true
               })
    end
  end

  for boost <- [false, true] do
    @boost boost
    test "ordinary/boost=#{boost} earned motion contests a rival body without a head-to-head kill",
         %{conn: conn} do
      Application.put_env(:juegamuchachon, :snake_contact_layout, :dual)
      {match, [first, second], [a, b]} = start(conn, 2)

      {lost, _} =
        Enum.reduce_while(1..80, {nil, nil}, fn seq, _ ->
          {:ok, state} = GameRuntime.advance(match.id)
          input(a, seq, @boost and state["elapsed_ms"] >= 1000, 0.0)

          input(
            b,
            seq,
            false,
            if(state["elapsed_ms"] >= 1000, do: :math.pi() / 2, else: :math.pi())
          )

          GameFixtures.Clock.advance(50)
          {:ok, next} = GameRuntime.advance(match.id)

          if own(next, first)["deaths"] > 0,
            do: {:halt, {next, state}},
            else: {:cont, {next, state}}
        end)

      p = own(lost, first)
      q = own(lost, second)
      assert p["deaths"] == 1
      assert q["deaths"] == 0
      assert q["score"] == 9
      assert p["last_loss"] in 1..9
      if @boost, do: assert(p["last_loss"] < 9), else: assert(p["last_loss"] == 9)
      assert p["last_drop"] == div(p["last_loss"], 2)
      assert p["score"] == 0
      assert p["protected_ms"] == 2000

      assert Enum.sum(for f <- lost["food"], f["kind"] == "collision", do: f["value"]) ==
               p["last_drop"]

      conservation(lost)
      GameFixtures.Clock.advance(100)
      {:ok, after_contact} = GameRuntime.advance(match.id)
      assert own(after_contact, first)["deaths"] == 1
      assert own(after_contact, second)["deaths"] == 0
    end
  end

  test "a genuinely grown snake crosses its own old trail without a loss", %{conn: conn} do
    Application.put_env(:juegamuchachon, :snake_contact_layout, :dense)
    {match, [first, second], [a, b]} = start(conn, 2)

    for seq <- 1..64 do
      {:ok, state} = GameRuntime.advance(match.id)
      input(a, seq, false, own(state, first)["angle"] + 1.5)
      input(b, seq, false, :math.pi() / 2)
      GameFixtures.Clock.advance(50)
      {:ok, _} = GameRuntime.advance(match.id)
    end

    {:ok, state} = GameRuntime.advance(match.id)
    p = own(state, first)
    assert p["score"] == 38
    assert p["deaths"] == 0
    assert own(state, second)["deaths"] == 0

    assert Enum.any?(Enum.drop(p["body"], 10), fn point ->
             (point["x"] - p["x"]) ** 2 + (point["y"] - p["y"]) ** 2 < 8 ** 2
           end)

    conservation(state)
  end

  test "middle-game head contact followed by boundary loss compounds the immediately held mass",
       %{conn: conn} do
    {match, [first, _second], [a, b]} = start(conn, 2)

    seq =
      Enum.reduce(1..(64 * 4), 1, fn quarter, seq ->
        input(a, seq, false, quarter * :math.pi() / 2)
        input(b, seq, false, quarter * :math.pi() / 2 + :math.pi())
        GameFixtures.Clock.advance(550)
        {:ok, state} = GameRuntime.advance(match.id)
        assert Enum.all?(state["players"], &(&1["deaths"] == 0))
        seq + 1
      end)

    GameFixtures.Clock.advance(1600)
    {:ok, first_loss} = GameRuntime.advance(match.id)
    p = own(first_loss, first)
    assert p["last_collision_ms"] == 142_400
    assert p["deaths"] == 1
    assert p["score"] == 2
    assert p["last_loss"] == 7
    assert p["last_drop"] == 3

    {repeat, prior, _} =
      Enum.reduce_while(1..200, {first_loss, first_loss, seq}, fn _, {state, _, seq} ->
        p = own(state, first)
        input(a, seq, false, :math.atan2(p["y"], p["x"]))
        input(b, seq, false, :math.pi())
        GameFixtures.Clock.advance(50)
        {:ok, next} = GameRuntime.advance(match.id)

        if own(next, first)["deaths"] == 2,
          do: {:halt, {next, state, seq + 1}},
          else: {:cont, {next, state, seq + 1}}
      end)

    p = own(repeat, first)
    assert p["deaths"] == 2

    assert p["score"] ==
             Juegamuchachon.Games.SnakeComeback.retained(
               own(prior, first)["score"],
               p["last_collision_ms"],
               300_000
             )

    assert p["last_loss"] == own(prior, first)["score"] - p["score"]
    assert p["last_drop"] == div(p["last_loss"], 2)
    assert own(prior, first)["x"] ** 2 + own(prior, first)["y"] ** 2 > 380 ** 2
    assert p["last_loss"] == 2
    assert p["last_drop"] == 1
    conservation(repeat)
  end

  test "real head contact on the exact final tick loses mass before same-instant natural food", %{
    conn: conn
  } do
    Application.put_env(:juegamuchachon, :snake_contact_layout, :deadline)
    {match, players, channels} = start(conn, 2)
    # Closed four-quarter loops retain the actual spawn pose. Their authoritative
    # 44/48 tick periods sum to5968 ticks, leaving32 straight ticks to the deadline.
    quarters = List.duplicate(550, 128 * 4) ++ List.duplicate(600, 7 * 4)

    seq =
      Enum.reduce(Enum.with_index(quarters, 1), 1, fn {ms, quarter}, seq ->
        for {ch, index} <- Enum.with_index(channels) do
          input(ch, seq, false, quarter * :math.pi() / 2 + index * :math.pi())
        end

        GameFixtures.Clock.advance(ms)
        {:ok, state} = GameRuntime.advance(match.id)
        assert Enum.all?(state["players"], &(&1["deaths"] == 0))
        seq + 1
      end)

    {:ok, pose} = GameRuntime.advance(match.id)
    assert pose["elapsed_ms"] == 298_400
    assert_in_delta own(pose, hd(players))["x"], -150, 0.01
    for {ch, index} <- Enum.with_index(channels), do: input(ch, seq, false, index * :math.pi())
    GameFixtures.Clock.advance(1550)
    {:ok, before} = GameRuntime.advance(match.id)
    assert before["elapsed_ms"] == 299_950
    assert Enum.all?(before["players"], &(&1["deaths"] == 0))
    assert Enum.any?(before["food"], &(&1["x"] == 0.0 && &1["y"] == 8.0))
    GameFixtures.Clock.advance(50)
    assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)

    for p <- before["players"] do
      row = Enum.find(outcome["players"], &(&1["user_id"] == p["user_id"]))

      assert row["score"] ==
               Juegamuchachon.Games.SnakeComeback.retained(p["score"], 300_000, 300_000)
    end

    assert Enum.find(outcome["players"], &(&1["user_id"] == hd(players).user.id))["score"] <
             own(before, hd(players))["score"]

    assert {:ok, settled} = Settlements.settle(match.id)
    assert settled.outcome == outcome
  end

  defp until_contact(id, players, channels, seq) do
    {:ok, state} = GameRuntime.advance(id)

    if Enum.any?(state["players"], &(&1["deaths"] > 0)) do
      {state, seq}
    else
      assert state["elapsed_ms"] < 6000

      for {p, ch} <- Enum.zip(players, channels),
          do: input(ch, seq, false, own(state, p)["angle"])

      GameFixtures.Clock.advance(50)
      {:ok, _} = GameRuntime.advance(id)
      until_contact(id, players, channels, seq + 1)
    end
  end

  defp conservation(state) do
    weighted =
      Enum.sum(
        for f <- state["food"], do: f["value"] * if(f["kind"] == "collision", do: 2, else: 1)
      )

    assert weighted + Enum.sum(Enum.map(state["players"], & &1["score"])) <=
             state["natural_introduced"]
  end

  defp start(conn, n) do
    {:ok, room} = Rooms.open_snake_contact_room(%{max_players: n})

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
    {match, players, Enum.map(players, &channel(&1, match.id))}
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

  defp input(channel, seq, boost, angle) do
    angle = :math.atan2(:math.sin(angle), :math.cos(angle))

    attrs = %{"seq" => seq, "angle" => angle, "boost" => boost}
    # Initial ingress goes through the actual Channel. Controlled-time loops use
    # the same authenticated public runtime API, preserving its 20/s game-clock
    # budget without pretending accelerated test time is wall-clock transport time.
    if seq == 1 do
      assert_reply Phoenix.ChannelTest.push(channel, "input", attrs), :ok, %{"seq" => ^seq}
    else
      assert {:ok, %{"seq" => ^seq}} =
               GameRuntime.input(channel.assigns.identity, channel.assigns.match_id, attrs)
    end
  end

  defp own(state, player), do: Enum.find(state["players"], &(&1["user_id"] == player.user.id))
  defp body_length([_]), do: 0

  defp body_length([%{"x" => x, "y" => y}, %{"x" => a, "y" => b} = next | rest]),
    do: :math.sqrt(:math.pow(x - a, 2) + :math.pow(y - b, 2)) + body_length([next | rest])
end
