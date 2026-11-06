defmodule JuegamuchachonWeb.SnakeOriginalRejectionJourneyTest do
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

  for {profile, release} <- [{:original, "0.2.0"}] do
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
