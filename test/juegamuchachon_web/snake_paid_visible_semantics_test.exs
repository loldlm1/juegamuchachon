defmodule JuegamuchachonWeb.SnakePaidVisibleSemanticsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius),
      do: %{
        seed: {51, 51, 51},
        food:
          for(i <- 1..4, do: {-150.0 + i / 100, 0.0}) ++
            for(i <- 1..36, do: {i * 2.0 - 40, -300.0})
      }
  end

  setup do
    keys = [:snake_preview_enabled, :snake_initializer]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    Application.put_env(:juegamuchachon, :snake_initializer, Layout)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      for {key, value} <- old do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    :ok
  end

  for {profile, release, quantum} <- [
        {:saved_original, "0.2.0", 250},
        {:saved_feedback, "0.5.0", 500},
        {:selected, "0.5.2", 500}
      ] do
    @profile profile
    @release release
    @quantum quantum
    test "#{profile} actual prepaid reboost preserves authoritative retained credit and motion",
         %{conn: conn} do
      assert_paid_reboost(conn, @profile, @release, @quantum)
    end
  end

  # Retained backend assertions use actual paid credit, movement, points and finance.
  defp assert_paid_reboost(conn, profile, release, quantum) do
    {match, players, channel} = start(conn, profile)
    assert match.contract["game_release"] == release
    assert match.contract["boost_quantum_ms"] == quantum
    [first, _] = players
    command(channel, 1, false)
    grown = advance(match, channel)
    assert own(grown, first)["score"] == 4
    refute own(grown, first)["boosting"]
    command(channel, 2, true)
    paid = advance(match, channel)
    assert own(paid, first)["score"] == 3
    assert own(paid, first)["boosting"]
    assert_in_delta own(paid, first)["x"] - own(grown, first)["x"], 7.5, 0.001
    command(channel, 3, false)
    baseline = advance(match, channel)
    refute own(baseline, first)["boosting"]
    assert own(baseline, first)["score"] == 3
    command(channel, 4, true)
    reboost = advance(match, channel)
    assert own(reboost, first)["boosting"]
    assert own(reboost, first)["score"] == own(baseline, first)["score"]
    assert_in_delta own(reboost, first)["x"] - own(baseline, first)["x"], 7.5, 0.001

    assert Enum.sort_by(reboost["food"], & &1["id"]) ==
             Enum.sort_by(baseline["food"], & &1["id"])

    for state <- [baseline, reboost] do
      assert own(state, first)["deaths"] == 0
      assert own(state, first)["protected_ms"] == 0
    end

    %{
      release: release,
      baseline: normalize(baseline, players),
      reboost: normalize(reboost, players)
    }
  end

  defp start(conn, profile) do
    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()

        Rooms.GameSettings.ensure!("snake-primitive", gate)
        |> Ecto.Changeset.change(max_players: 2)
        |> Repo.update()
      end)

    {:ok, room} =
      if profile == :saved_original do
        {:ok, quote} =
          Juegamuchachon.Games.SnakeSteeringProfile.quote(%{
            max_players: 2,
            duration_seconds: 300
          })

        {:ok, Repo.insert!(struct(Rooms.Room, quote))}
      else
        module =
          if profile == :selected,
            do: Juegamuchachon.Games.SnakeDisplayProfile,
            else: Juegamuchachon.Games.SnakeFeedbackProfile

        {:ok, quote} =
          module.quote(%{
            max_players: 2,
            duration_seconds: 300
          })

        {:ok, Repo.insert!(struct(Rooms.Room, quote))}
      end

    players =
      for _ <- 1..2 do
        user = user_fixture()
        conn = log_in_user(conn, user)

        post(conn, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert {:ok, _} =
                 Juegamuchachon.GameFixtures.reserve_saved_snake(conn, room.id, %{
                   "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
                 })

        %{user: user, conn: conn}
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
    [first | _] = players

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    {match, players, channel}
  end

  defp command(channel, seq, boost) do
    assert_reply Phoenix.ChannelTest.push(channel, "input", %{
                   "seq" => seq,
                   "angle" => 0.0,
                   "boost" => boost
                 }),
                 :ok,
                 %{"seq" => ^seq}
  end

  defp advance(match, channel) do
    GameFixtures.Clock.advance(50)
    {:ok, _} = GameRuntime.advance(match.id)
    # Use the authenticated Channel projection, including its actual public reader metadata.
    # This is intentionally not a fabricated wire boosting flag.
    ref = Phoenix.ChannelTest.push(channel, "snapshot", %{})
    assert_reply ref, :ok, state
    state
  end

  defp own(state, player), do: Enum.find(state["players"], &(&1["user_id"] == player.user.id))

  defp normalize(state, players) do
    ids = players |> Enum.with_index(1) |> Map.new(fn {player, id} -> {player.user.id, id} end)

    state
    |> Map.update!("players", fn rows ->
      Enum.map(rows, &Map.update!(&1, "user_id", fn id -> Map.fetch!(ids, id) end))
    end)
    |> Map.update!("sequences", fn rows ->
      Map.new(rows, fn {id, seq} -> {to_string(Map.fetch!(ids, String.to_integer(id))), seq} end)
    end)
    |> then(fn state ->
      Enum.reduce(["impulso", "encounter"], state, fn key, state ->
        if Map.has_key?(state, key),
          do:
            Map.update!(state, key, &Map.update!(&1, "user_id", fn id -> Map.fetch!(ids, id) end)),
          else: state
      end)
    end)
  end
end
