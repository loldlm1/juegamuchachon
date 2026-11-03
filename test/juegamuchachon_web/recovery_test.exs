defmodule JuegamuchachonWeb.RecoveryTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  require Phoenix.ChannelTest

  import Phoenix.ChannelTest,
    except: [connect: 2, connect: 3, push: 3, assert_reply: 3, assert_reply: 4]

  alias Juegamuchachon.{GameFixtures, GameRuntime, Recovery, Repo, Rooms}
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    previous = Application.fetch_env(:juegamuchachon, :game_recovery_enabled)

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :game_recovery_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :game_recovery_enabled)
      end
    end)

    GameFixtures.runtime_setup()
    fixture = GameFixtures.game_fixture()
    flush_mail()
    fixture
  end

  test "ordinary result and movement history explain a full void refund without commission or profit",
       %{conn: conn, actors: [actor, other], match: match} do
    conn = log_in_user(conn, actor.user)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    {:ok, view, _} = live(conn, "/partidas/#{match.id}/resultado")
    assert has_element?(view, "#result-status", "Anulada")
    assert has_element?(view, "#match-refund", "10 chapitas")
    assert has_element?(view, "#match-net", "0 chapitas")
    assert has_element?(view, "#match-fee", "0,00% · 0 chapitas")

    other_receipt =
      Juegamuchachon.Settlements.owner_receipt(Repo.get!(Rooms.Match, match.id), other.user.id)

    refute render(view) =~ other_receipt["operation_id"]
    {:ok, wallet, _} = live(conn, "/saldo")
    assert has_element?(wallet, "#available-balance", "100 chapitas")
    assert render(wallet) =~ "Reembolso de entrada"
    assert render(wallet) =~ "Reembolso 10 chapitas"
    assert render(wallet) =~ "Beneficio neto de una partida 0 chapitas"
    assert post(conn, "/partidas/#{match.id}/reembolsar", %{"refund" => 999_999}) |> response(404)
  end

  test "an already connected room and fresh reconnect show the refunded result without a new lease",
       %{conn: conn, actors: [actor | _], room: room, match: match} do
    conn = log_in_user(conn, actor.user)
    {:ok, view, _} = live(conn, "/salas/#{room.id}")
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    assert has_element?(view, "#match-finished", "Reembolso")
    assert has_element?(view, "a[href='/partidas/#{match.id}/resultado']")
    {:ok, fresh, _} = live(conn, "/salas/#{room.id}")
    assert has_element?(fresh, "#match-finished", "Reembolso")
    assert Repo.aggregate(Rooms.Connection, :count) == 0
  end

  test "an unsupported non-executable operator snapshot can still show its proved entry refund",
       %{conn: conn, room: room, match: match, actors: [actor | _]} do
    # Model a preserved pre-upgrade snapshot while retaining the original paid
    # entries. New unsupported rooms cannot admit players anymore.
    room |> Ecto.Changeset.change(rules_version: "operator-metadata-only") |> Repo.update!()

    legacy =
      match
      |> Ecto.Changeset.change(
        contract: nil,
        runtime_boot_id: nil,
        runtime_instance_id: nil,
        runtime_started_at: nil
      )
      |> Repo.update!()

    assert legacy.contract == nil
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()

    {:ok, view, _} =
      live(log_in_user(conn, actor.user), "/partidas/#{legacy.id}/resultado")

    assert has_element?(view, "#result-status", "Anulada")
    assert has_element?(view, "#match-refund", "10 chapitas")
    assert has_element?(view, "#match-fee", "0,00% · 0 chapitas")
    assert has_element?(view, "#match-net", "0 chapitas")
  end

  @tag :stale_terminal
  test "a queued running snapshot cannot overwrite a durable refund decision", %{
    actors: [actor | _],
    match: match
  } do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(JuegamuchachonWeb.GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    {:ok, running, channel} =
      subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    Process.unlink(channel.channel_pid)
    monitor = Process.monitor(channel.channel_pid)
    :ok = :sys.suspend(Recovery.Worker)

    try do
      Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
      Process.exit(GameRuntime.pid(match.id), :kill)

      assert Enum.reduce_while(1..100, false, fn _, _ ->
               if Repo.get!(Rooms.Match, match.id).status == "interrupted",
                 do: {:halt, true},
                 else:
                   (
                     Process.sleep(5)
                     {:cont, false}
                   )
             end)

      assert {:ok, %{status: "refunded"}} = Recovery.recover(match.id)
      send(channel.channel_pid, {:game_state, running})
      assert_push "state", %{"status" => "refunded"}, 100
      assert_receive {:DOWN, ^monitor, :process, _, :normal}, 1000

      assert {:error, :unauthorized} =
               GameRuntime.input(actor.identity, match.id, %{"seq" => 1, "action" => "right"})
    after
      Application.put_env(:juegamuchachon, :game_recovery_enabled, false)
      :sys.resume(Recovery.Worker)
      :sys.get_state(Recovery.Worker)
    end
  end

  @tag :stale_terminal
  test "an input arriving after settlement receives canonical terminal state before close", %{
    actors: [actor | _],
    match: match
  } do
    {:ok, socket} =
      Phoenix.ChannelTest.connect(JuegamuchachonWeb.GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    {:ok, _, channel} =
      subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    Process.unlink(channel.channel_pid)
    monitor = Process.monitor(channel.channel_pid)
    GameFixtures.Clock.advance(10_000)
    {:ok, _} = GameRuntime.advance(match.id)
    {:ok, _} = Juegamuchachon.Settlements.settle(match.id)
    reference = Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"})
    assert_push "state", %{"status" => "settled"}, 100
    Phoenix.ChannelTest.assert_reply(reference, :error, %{reason: "finished"})
    assert_receive {:DOWN, ^monitor, :process, _, :normal}, 1000
  end

  defp flush_mail do
    receive do
      {:email, %Swoosh.Email{}} -> flush_mail()
    after
      0 -> :ok
    end
  end
end
