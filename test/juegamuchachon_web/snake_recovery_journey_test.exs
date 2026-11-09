defmodule JuegamuchachonWeb.SnakeRecoveryJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{GameFixtures, GameRuntime, Rankings, Recovery, Repo, Rooms, Settlements}
  alias Juegamuchachon.Rooms.{Match, Participation}
  alias Juegamuchachon.Wallets.{Entry, Operation, Wallet}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule Layout do
    def initialize(_roster, _radius) do
      %{
        seed: {58, 58, 58},
        food:
          for(i <- 1..9, do: {-150.0 + i / 100, 0.0}) ++
            for(i <- 1..31, do: {i * 2.0 - 40, -300.0})
      }
    end
  end

  defmodule RuntimeWallClock do
    @behaviour Juegamuchachon.Clock
    # Keep durable finish/cutoff time aligned with this journey's accelerated
    # monotonic runtime; no future-dated result is public before its finish.
    def utc_now do
      DateTime.add(DateTime.utc_now(:second), div(GameFixtures.Clock.monotonic_ms(), 1000))
    end
  end

  setup do
    old =
      Map.new(
        [:clock, :snake_preview_enabled, :snake_initializer, :game_recovery_enabled],
        &{&1, Application.fetch_env(:juegamuchachon, &1)}
      )

    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    Application.put_env(:juegamuchachon, :snake_initializer, Layout)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, false)
    GameFixtures.runtime_setup()
    Application.put_env(:juegamuchachon, :clock, RuntimeWallClock)

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    :ok
  end

  for {profile, release} <- [legacy: "0.1.0", selected: "0.5.2"] do
    @profile profile
    @release release

    test "#{profile} saved genuine deadline survives runtime loss and repeated recovery with exact original receipt",
         %{conn: conn} do
      {match, players, [channel | _]} = start(conn, @profile)
      input(channel, 1, false, 0.0)
      advance(match, 50)
      input(channel, 2, true, 0.0)
      boosted = advance(match, 50)
      assert hd(boosted["players"])["score"] > 0
      assert Enum.any?(boosted["players"], & &1["boosting"])
      Process.unlink(channel.channel_pid)
      Phoenix.ChannelTest.close(channel)
      assert {:ok, %{"outcome" => outcome}} = advance(match, 300_000)
      saved = Repo.get!(Match, match.id)
      assert saved.status == "pending_settlement"
      assert saved.outcome_saved_at
      assert saved.financial_receipt == nil
      Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
      GameFixtures.restart()
      settled = Repo.get!(Match, match.id)
      assert settled.outcome == outcome
      assert settled.contract == match.contract
      assert settled.status == "settled"
      assert settled.financial_receipt["fee_minor"] == 3000
      assert settled.financial_receipt["pool_minor"] == 17_000
      assert settled.financial_receipt["game_key"] == "snake-primitive"
      assert settled.financial_receipt["game_release"] == @release
      assert_once(match, "match_settlement")
      ledger = Repo.all(from e in Entry, order_by: e.id)
      for _ <- 1..3, do: assert({:ok, ^settled} = Recovery.recover(match.id))
      GameFixtures.restart()
      assert Repo.all(from e in Entry, order_by: e.id) == ledger

      for player <- players do
        assert get(player.conn, "/partidas/#{match.id}/resultado") |> html_response(200) =~
                 "Resultado"

        ranking = Rankings.standings(:daily, Juegamuchachon.Accounts.Scope.for_user(player.user))
        p = Repo.get_by!(Participation, match_id: match.id, user_id: player.user.id)
        assert ranking.own.net_minor == p.net_minor
      end
    end

    test "#{profile} interrupted earned boost and protected return refunds full original entries with game attribution",
         %{conn: conn} do
      {match, players, [a, b]} = start(conn, @profile)
      input(a, 1, false, 0.0)
      input(b, 1, false, :math.pi())
      advance(match, 50)
      input(a, 2, true, 0.0)
      advance(match, 50)
      lost = advance(match, 1700)
      assert Enum.any?(lost["players"], &(&1["deaths"] > 0 && &1["protected_ms"] > 0))
      Process.unlink(a.channel_pid)
      Phoenix.ChannelTest.close(a)
      Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
      GameFixtures.restart()
      refunded = Repo.get!(Match, match.id)
      assert refunded.status == "refunded"
      assert refunded.outcome == nil
      assert refunded.financial_receipt["refund_minor"] == 20_000
      assert refunded.financial_receipt["fee_minor"] == 0
      assert refunded.financial_receipt["game_key"] == "snake-primitive"
      assert refunded.financial_receipt["game_release"] == @release
      assert_once(match, "match_refund")

      for player <- players do
        assert %{available_minor: 20_000, reserved_minor: 0, incoming_capacity_minor: 0} =
                 Repo.get!(Wallet, player.user.id)

        assert Rankings.standings(:daily, Juegamuchachon.Accounts.Scope.for_user(player.user)).own ==
                 nil

        assert get(player.conn, "/partidas/#{match.id}/resultado") |> html_response(200) =~
                 "Reembolso completo acreditado una vez"
      end

      assert {:error, :not_settleable} = Settlements.settle(match.id)
    end
  end

  test "invalid saved result never becomes mixed prizes and refunds", %{conn: conn} do
    {match, _players, [a | _]} = start(conn)
    input(a, 1, false, 0.0)
    advance(match, 50)
    assert {:ok, %{"outcome" => outcome}} = advance(match, 300_000)
    # Corruption is a failure fixture after genuine gameplay, never accepted as a final result.
    Repo.update!(
      Ecto.Changeset.change(Repo.get!(Match, match.id),
        outcome: Map.put(outcome, "payout_version", "unknown")
      )
    )

    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    assert Repo.get!(Match, match.id).status == "refunded"
    assert_once(match, "match_refund")
    assert {:error, :not_settleable} = Settlements.settle(match.id)
  end

  test "explicit staging capability cannot bypass either closed ordinary admission gate" do
    old =
      Map.new(
        [:environment, :snake_staging_enabled],
        &{&1, Application.fetch_env(:juegamuchachon, &1)}
      )

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    Application.put_env(:juegamuchachon, :environment, :staging)
    Application.put_env(:juegamuchachon, :snake_staging_enabled, true)
    {:ok, _} = Rooms.configure_fixture(%{"max_players" => 2})
    assert Juegamuchachon.Games.Integration.enabled?("snake-primitive")

    Repo.update_all(from(s in Rooms.Settings, where: s.id == 1),
      set: [competition_enabled: false]
    )

    assert {:error, :competition_disabled} = Rooms.open_game_room("snake-primitive")
    Repo.update_all(from(s in Rooms.Settings, where: s.id == 1), set: [competition_enabled: true])

    Repo.transact(fn ->
      gate = Rooms.lock_gate!()
      child = Rooms.GameSettings.ensure!("snake-primitive", gate)
      Repo.update!(Ecto.Changeset.change(child, competition_enabled: false))
      {:ok, :closed}
    end)

    assert {:error, :competition_disabled} = Rooms.open_game_room("snake-primitive")
  end

  defp start(conn, profile \\ :legacy) do
    {:ok, room} =
      if profile == :legacy do
        Rooms.open_snake_contact_room(%{max_players: 2})
      else
        {:ok, _} =
          Repo.transact(fn ->
            gate = Rooms.lock_gate!()
            settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
            settings |> Ecto.Changeset.change(max_players: 2) |> Repo.update()
          end)

        Rooms.open_game_room("snake-primitive")
      end

    players =
      for _ <- 1..2 do
        user = user_fixture()
        player = log_in_user(conn, user)

        assert post(player, "/saldo/recargas", %{
                 "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
               })
               |> redirected_to() == "/saldo"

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

    match = Repo.get_by!(Match, room_id: room.id)

    channels =
      for player <- players do
        {:ok, socket} =
          Phoenix.ChannelTest.connect(GameSocket, %{},
            connect_info: %{session: %{"user_token" => get_session(player.conn, :user_token)}}
          )

        {:ok, %{"status" => "running"}, channel} =
          subscribe_and_join(socket, GameChannel, "game:" <> match.id)

        channel
      end

    {match, players, channels}
  end

  defp input(channel, seq, boost, angle) do
    assert_reply Phoenix.ChannelTest.push(channel, "input", %{
                   "seq" => seq,
                   "boost" => boost,
                   "angle" => angle
                 }),
                 :ok,
                 %{"seq" => ^seq}
  end

  defp advance(match, ms) do
    GameFixtures.Clock.advance(ms)

    case GameRuntime.advance(match.id) do
      {:ok, %{"status" => "running"} = snapshot} -> snapshot
      terminal -> terminal
    end
  end

  defp assert_once(match, kind) do
    ps = Repo.all(from p in Participation, where: p.match_id == ^match.id)

    for p <- ps do
      assert [child] = Repo.all(from o in Operation, where: o.parent_id == ^p.commit_operation_id)
      assert child.kind == kind
      assert child.id == p.settlement_operation_id

      assert [[0]] =
               Repo.query!(
                 "SELECT SUM(delta_minor)::bigint FROM ledger_entries WHERE operation_id=$1",
                 [Ecto.UUID.dump!(child.id)]
               ).rows
    end

    assert [[0]] =
             Repo.query!(
               "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account=$1",
               ["match:#{match.id}:pot"]
             ).rows
  end
end
