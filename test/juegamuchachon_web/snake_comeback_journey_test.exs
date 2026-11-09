defmodule JuegamuchachonWeb.SnakeComebackJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius) do
      count = Application.get_env(:juegamuchachon, :snake_comeback_food, 2)

      border = Application.get_env(:juegamuchachon, :snake_comeback_border_food, false)

      %{
        seed: {51, 51, 51},
        food:
          for(i <- Enum.take(1..max(count, 1), count), do: {-150.0 + i / 100, 0.0}) ++
            if(border, do: [{396.0, 10.0}], else: []) ++
            for(i <- 1..(40 - count - if(border, do: 1, else: 0)), do: {i * 2.0 - 40, -300.0})
      }
    end
  end

  setup do
    keys = [
      :snake_preview_enabled,
      :snake_initializer,
      :snake_comeback_food,
      :snake_comeback_border_food
    ]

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

  test "boundary loss precedes food, creates exact odd-value food and returns steerable without another entry",
       %{conn: conn} do
    Application.put_env(:juegamuchachon, :snake_comeback_food, 9)
    {match, first, second, a, b} = start(conn)
    input(a, 1, false)
    GameFixtures.Clock.advance(50)
    {:ok, grown} = GameRuntime.advance(match.id)
    assert own(grown, first)["score"] == 9
    {lost, seq} = boundary(match.id, first, a, 2)
    own = own(lost, first)
    assert own["score"] == 0
    assert own["last_loss"] == 9
    assert own["last_drop"] == 4
    assert own["protected_ms"] == 2000
    assert own["deaths"] == 1
    drop = Enum.find(lost["food"], &(&1["kind"] == "collision"))
    assert drop["value"] == 4
    assert drop["x"] ** 2 + drop["y"] ** 2 <= 397 ** 2 + 0.01
    assert length(Enum.filter(lost["food"], &(&1["kind"] == "natural"))) <= 40
    assert lost["natural_introduced"] <= 40 + div(2 * lost["elapsed_ms"], 1000)
    assert_in_delta body_length(own["body"]), 48, 0.02
    input(a, seq, false, own["angle"] + 0.5)
    GameFixtures.Clock.advance(100)
    {:ok, steered} = GameRuntime.advance(match.id)
    refute own(steered, first)["angle"] == own["angle"]
    assert own(steered, first)["protected_ms"] == 1900
    assert own(steered, first)["score"] == 0
    Process.unlink(a.channel_pid)
    Phoenix.ChannelTest.close(a)
    _reconnected = channel(first, match.id)
    {:ok, resumed} = GameRuntime.advance(match.id)
    assert own(resumed, first) == own(steered, first)
    assert resumed["natural_introduced"] == steered["natural_introduced"]
    assert resumed["sequences"] == steered["sequences"]
    {collected, _} = seek(match.id, second, b, 1, drop, 200)
    refute Enum.any?(collected["food"], &(&1["id"] == drop["id"]))
    assert own(collected, second)["score"] >= 4
    assert Repo.aggregate(Juegamuchachon.Wallets.Operation, :count, :id) >= 4
    GameFixtures.Clock.advance(300_000)
    assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
    assert {:ok, settled} = Settlements.settle(match.id)
    assert settled.outcome == outcome
    assert settled.financial_receipt["gross_minor"] == 20_000
    assert settled.financial_receipt["fee_minor"] == 3000
    assert Enum.sum(Enum.map(settled.financial_receipt["players"], & &1["prize_minor"])) == 17_000
  end

  for {label, until} <- [{"middle", 145_000}, {"late", 265_000}] do
    @until until
    test "#{label} relative retention and repeated loss compound current mass through public steering",
         %{conn: conn} do
      Application.put_env(:juegamuchachon, :snake_comeback_food, 9)
      {match, first, _second, a, _b} = start(conn)
      input(a, 1, false)
      GameFixtures.Clock.advance(50)
      {:ok, grown} = GameRuntime.advance(match.id)
      assert own(grown, first)["score"] == 9
      {before, seq} = orbit(match.id, first, a, 2, @until)
      {lost, seq} = boundary(match.id, first, a, seq)
      p = own(lost, first)

      expected =
        Juegamuchachon.Games.SnakeComeback.retained(
          own(before, first)["score"],
          p["last_collision_ms"],
          300_000
        )

      assert p["score"] == expected
      assert expected > 0
      assert p["last_drop"] == div(p["last_loss"], 2)
      assert_in_delta body_length(p["body"]), 48 + expected * 4, 0.05
      {again, _} = boundary(match.id, first, a, seq)
      q = own(again, first)
      assert q["deaths"] == 2

      assert q["score"] ==
               Juegamuchachon.Games.SnakeComeback.retained(
                 expected,
                 q["last_collision_ms"],
                 300_000
               )

      assert q["score"] < expected
      assert again["arena_radius"] == before["arena_radius"]
    end
  end

  test "zero boundary crossings stay zero and protection exits after exactly two seconds", %{
    conn: conn
  } do
    Application.put_env(:juegamuchachon, :snake_comeback_food, 0)
    {match, first, _second, a, _b} = start(conn)
    {lost, seq} = boundary(match.id, first, a, 1)
    assert own(lost, first)["last_loss"] == 0
    assert own(lost, first)["last_drop"] == 0
    refute Enum.any?(lost["food"], &(&1["kind"] == "collision"))
    {afterward, _} = orbit(match.id, first, a, seq, lost["elapsed_ms"] + 2000)
    assert own(afterward, first)["protected_ms"] == 0
    assert own(afterward, first)["deaths"] == 1
  end

  test "the colliding tick does not collect a natural point and the original deadline ends protection",
       %{conn: conn} do
    Application.put_env(:juegamuchachon, :snake_comeback_food, 9)
    Application.put_env(:juegamuchachon, :snake_comeback_border_food, true)
    {match, first, _second, a, _b} = start(conn)
    input(a, 1, false)

    for _ <- 1..120 do
      GameFixtures.Clock.advance(50)
      {:ok, _} = GameRuntime.advance(match.id)
    end

    {:ok, before} = GameRuntime.advance(match.id)
    assert own(before, first)["score"] == 9
    assert own(before, first)["deaths"] == 0
    border = Enum.find(before["food"], &(&1["x"] == 396.0 && &1["y"] == 10.0))
    assert border
    GameFixtures.Clock.advance(50)
    {:ok, lost} = GameRuntime.advance(match.id)
    assert own(lost, first)["deaths"] == 1
    assert own(lost, first)["last_loss"] == 9
    assert Enum.any?(lost["food"], &(&1["id"] == border["id"]))
  end

  test "a late resolved loss remains the final score while the two-second return is unfinished",
       %{conn: conn} do
    Application.put_env(:juegamuchachon, :snake_comeback_food, 9)
    {match, first, _second, a, _b} = start(conn)
    input(a, 1, false)
    GameFixtures.Clock.advance(50)
    {:ok, _} = GameRuntime.advance(match.id)
    {_before, seq} = orbit(match.id, first, a, 2, 295_500)
    {lost, seq} = boundary(match.id, first, a, seq)
    p = own(lost, first)
    assert p["deaths"] == 1
    assert lost["elapsed_ms"] > 298_000
    assert lost["elapsed_ms"] < 300_000
    assert p["protected_ms"] == 2000
    input(a, seq, true)
    GameFixtures.Clock.advance(300_000 - lost["elapsed_ms"])
    assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
    final = Enum.find(outcome["players"], &(&1["user_id"] == first.user.id))
    assert final["score"] == p["score"]
    GameFixtures.Clock.advance(2000)
    assert Repo.get!(Rooms.Match, match.id).outcome == outcome
    assert {:ok, settled} = Settlements.settle(match.id)
    assert settled.outcome == outcome
  end

  defp boundary(id, player, channel, seq, limit \\ 300) do
    {:ok, state} = GameRuntime.advance(id)
    deaths = own(state, player)["deaths"] || 0

    Enum.reduce_while(1..limit, {state, seq}, fn _, {state, seq} ->
      p = own(state, player)
      angle = :math.atan2(p["y"], p["x"])
      input(channel, seq, false, angle)
      GameFixtures.Clock.advance(50)
      {cost, {:ok, next}} = :timer.tc(fn -> GameRuntime.advance(id) end)

      if own(next, player)["deaths"] > deaths do
        food_value =
          Enum.sum(
            Enum.map(next["food"], fn f ->
              f["value"] * if(f["kind"] == "collision", do: 2, else: 1)
            end)
          )

        assert food_value + Enum.sum(Enum.map(next["players"], & &1["score"])) <=
                 next["natural_introduced"]

        IO.puts(
          "COMEBACK_PUBLIC_UPDATE:" <>
            Jason.encode!(%{
              players: length(next["players"]),
              food_items: length(next["food"]),
              collision_value:
                Enum.sum(for f <- next["food"], f["kind"] == "collision", do: f["value"]),
              body_points: Enum.sum(Enum.map(next["players"], &length(&1["body"]))),
              snapshot_bytes: byte_size(Jason.encode!(next)),
              update_us: cost
            })
        )

        {:halt, {next, seq + 1}}
      else
        {:cont, {next, seq + 1}}
      end
    end)
  end

  defp orbit(id, player, channel, seq, until) do
    {:ok, state} = GameRuntime.advance(id)

    if state["elapsed_ms"] >= until do
      {state, seq}
    else
      p = own(state, player)
      input(channel, seq, false, p["angle"] + 1.5)
      GameFixtures.Clock.advance(min(500, until - state["elapsed_ms"]))
      {:ok, _} = GameRuntime.advance(id)
      orbit(id, player, channel, seq + 1, until)
    end
  end

  defp seek(id, player, channel, seq, target, limit) do
    Enum.reduce_while(1..limit, {nil, seq}, fn _, {_, seq} ->
      {:ok, state} = GameRuntime.advance(id)

      if Enum.any?(state["food"], &(&1["id"] == target["id"])) do
        p = own(state, player)
        input(channel, seq, false, :math.atan2(target["y"] - p["y"], target["x"] - p["x"]))
        GameFixtures.Clock.advance(50)
        {:ok, next} = GameRuntime.advance(id)
        {:cont, {next, seq + 1}}
      else
        {:halt, {state, seq}}
      end
    end)
  end

  defp start(conn) do
    {:ok, room} = Rooms.open_snake_comeback_room(%{max_players: 2})

    players =
      for _ <- 1..2 do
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

    [first, second] = players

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
    {match, first, second, channel(first, match.id), channel(second, match.id)}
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
