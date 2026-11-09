defmodule JuegamuchachonWeb.SnakeSteeringJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{GameFixtures, GameRuntime, Repo, Rooms, Settlements, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Games.SnakeSteeringProfile
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(roster, radius) do
      start = -150 * :math.sqrt(length(roster) / 2)

      %{
        seed: {77, 15, 8},
        food:
          for(i <- 1..25, do: {start + i / 100, 0.0}) ++
            for(i <- 1..(20 * length(roster) - 25), do: {i / 10, -radius + 30})
      }
    end
  end

  setup do
    old =
      Map.new(
        [:snake_preview_enabled, :snake_initializer],
        &{&1, Application.fetch_env(:juegamuchachon, &1)}
      )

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

  test "normal MFA administrator can inspect the current steering configuration and release", %{
    conn: conn
  } do
    %{conn: owner} = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    body = get(owner, "/admin/salas/configuracion?game=snake-primitive") |> html_response(200)
    assert body =~ "snake-configured-feedback-rules-v1"
    assert body =~ "giro según tamaño"
    assert body =~ "En proyecto"
    assert body =~ "future-room-settings"
  end

  for n <- [2, 6] do
    @n n
    test "#{n} current-release players grow through HTTP/Channel, turn under saved rules and settle exactly once",
         %{conn: conn} do
      n = @n

      {:ok, _} =
        Repo.transact(fn ->
          gate = Rooms.lock_gate!()
          settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
          settings |> Ecto.Changeset.change(max_players: n) |> Repo.update()
        end)

      {:ok, quote} = SnakeSteeringProfile.quote(%{max_players: n})
      {:ok, room} = Repo.insert(struct(Rooms.Room, quote))
      assert room.game_release == "0.2.0"
      assert room.rules_version == "snake-configured-steering-rules-v1"

      players =
        for _ <- 1..n do
          user = user_fixture()
          player = log_in_user(conn, user)

          assert post(player, "/saldo/recargas", %{
                   "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
                 })
                 |> redirected_to() == "/saldo"

          join_id = Ecto.UUID.generate()

          assert {:ok, _} =
                   Juegamuchachon.GameFixtures.reserve_saved_snake(player, room.id, %{
                     "join" => %{"operation_id" => join_id, "quote_id" => room.id}
                   })

          %{user: user, conn: player, join_id: join_id}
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
      assert match.contract["movement_version"] == "size-aware-radius-v1"
      assert match.contract["camera"] == "own-follow-520"

      channels =
        for player <- players do
          {:ok, socket} =
            Phoenix.ChannelTest.connect(GameSocket, %{},
              connect_info: %{session: %{"user_token" => get_session(player.conn, :user_token)}}
            )

          assert {:ok,
                  %{
                    "status" => "running",
                    "rules_version" => "snake-configured-steering-rules-v1"
                  }, channel} = subscribe_and_join(socket, GameChannel, "game:" <> match.id)

          channel
        end

      first = hd(players)
      channel = hd(channels)

      ref =
        Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "angle" => 0.0, "boost" => false})

      assert_reply ref, :ok, %{"seq" => 1}
      GameFixtures.Clock.advance(50)
      {:ok, grown} = GameRuntime.advance(match.id)
      p = Enum.find(grown["players"], &(&1["user_id"] == first.user.id))
      assert p["score"] == 25

      ref =
        Phoenix.ChannelTest.push(channel, "input", %{"seq" => 2, "angle" => 1.5, "boost" => false})

      assert_reply ref, :ok, %{"seq" => 2}
      GameFixtures.Clock.advance(50)
      {:ok, turned} = GameRuntime.advance(match.id)
      p = Enum.find(turned["players"], &(&1["user_id"] == first.user.id))
      assert p["score"] == 25
      assert_in_delta p["angle"], 4.5 / 42.5, 0.00051
      assert p["deaths"] == 0

      GameFixtures.Clock.advance(299_900)
      assert {:ok, %{"outcome" => outcome}} = GameRuntime.advance(match.id)
      assert outcome["rules_version"] == room.rules_version
      assert outcome["elapsed_ms"] == 300_000
      assert {:ok, settled} = Settlements.settle(match.id)
      assert {:ok, ^settled} = Settlements.settle(match.id)
      assert settled.financial_receipt["gross_minor"] == n * 10_000
      assert settled.financial_receipt["fee_minor"] == n * 1500
      prizes = Enum.map(settled.financial_receipt["players"], & &1["prize_minor"])
      assert Enum.sum(prizes) == n * 8500
      assert Enum.all?(prizes, &(&1 > 0))
      assert length(SnakeSteeringProfile.schedule(match.contract, n)) == n

      {:ok, standings} =
        Juegamuchachon.Settlements.Standings.read(
          get_session(hd(players).conn, :user_token),
          match.id
        )

      assert standings.finality == :settled

      for player <- players do
        row = Enum.find(standings.players, &(&1.username == player.user.username))
        receipt = Settlements.owner_receipt(settled, player.user.id)
        saved = Enum.find(outcome["players"], &(&1["user_id"] == player.user.id))

        assert {row.rank, row.score, row.prize_minor, row.net_minor} ==
                 {saved["rank"], saved["score"], receipt["prize_minor"], receipt["net_minor"]}
      end

      for player <- players do
        row = Enum.find(settled.financial_receipt["players"], &(&1["user_id"] == player.user.id))
        assert {:ok, %{wallet: wallet}} = Wallets.overview(Scope.for_user(player.user))
        assert wallet.available_minor == 10_000 + row["prize_minor"]
        assert wallet.reserved_minor == 0

        assert Repo.aggregate(
                 from(o in Wallets.Operation,
                   where: o.user_id == ^player.user.id and o.kind == "match_settlement"
                 ),
                 :count
               ) == 1

        assert {:ok, result, _} = live(player.conn, "/partidas/#{match.id}/resultado")

        assert has_element?(
                 result,
                 "#match-prize",
                 Juegamuchachon.Money.format(row["prize_minor"])
               )

        assert has_element?(
                 result,
                 "#match-net",
                 Juegamuchachon.Money.format(row["prize_minor"] - 10_000)
               )

        assert {:ok, _} =
                 Juegamuchachon.GameFixtures.reserve_saved_snake(player.conn, room.id, %{
                   "join" => %{"operation_id" => player.join_id, "quote_id" => room.id}
                 })

        assert {:ok, %{wallet: ^wallet}} = Wallets.overview(Scope.for_user(player.user))
      end
    end
  end
end
