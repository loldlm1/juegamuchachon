defmodule JuegamuchachonWeb.BolasAuthoritativeJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures

  alias Juegamuchachon.{
    Accounts,
    BolasFixtures,
    GameRuntime,
    Games,
    Recovery,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Games.Bolas.Rules
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    BolasFixtures.setup()
    :ok = :sys.suspend(Recovery.Worker)

    on_exit(fn ->
      :sys.resume(Recovery.Worker)
      :sys.get_state(Recovery.Worker)
    end)

    actors =
      for _ <- 1..3 do
        user = user_fixture()
        conn = log_in_user(build_conn(), user)

        assert post(conn, "/saldo/recargas", %{
                 "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "300"}
               }).status == 302

        %{user: user, conn: conn, token: get_session(conn, :user_token)}
      end

    %{actors: actors}
  end

  defp pair([a, b | _]) do
    {:ok, room} = Rooms.open_game_room("que-bolas")

    for p <- [a, b] do
      assert post(p.conn, "/salas/#{room.id}/entrar", %{
               "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
             }).status == 302
    end

    views =
      for p <- [a, b] do
        {:ok, v, _} = live(p.conn, "/salas/#{room.id}")
        v
      end

    for v <- views, do: render_click(v, "ready", %{"ready" => "true"})
    {room, Repo.get_by!(Rooms.Match, room_id: room.id), views}
  end

  defp channel(a, m) do
    {:ok, s} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => a.token}}
      )

    subscribe_and_join(s, GameChannel, "game:" <> m.id)
  end

  defp board(m, id, cells) do
    :sys.replace_state(GameRuntime.pid(m.id), fn s ->
      p = s.simulation.players[id]

      p = %{
        p
        | balls: [],
          type_counts: %{},
          top_parity: 0,
          pressure_started: false,
          row_elapsed_ms: 0,
          pending_shot: nil,
          freeze_ms: 0,
          # Controlled source fixtures start a fresh logical group, retaining
          # previously earned points. Random earlier shots may have earned groups.
          drop_group: 0,
          group_counts: %{},
          status: :playing,
          lost_at: nil,
          queue: ["red", "green", "blue"]
      }

      balls =
        for {[i, j, key], n} <- Enum.with_index(cells, 1),
            do: Map.merge(%{id: n, i: i, j: j, key: key}, Rules.position(p, i, j))

      p = %{p | balls: balls, next_id: length(balls) + 1}
      put_in(s, [:simulation, :players, id], p)
    end)
  end

  defp shot(socket, seq) do
    ref =
      Phoenix.ChannelTest.push(socket, "input", %{
        "seq" => seq,
        "action" => %{"kind" => "shoot", "angle" => -:math.pi() / 2}
      })

    assert_reply ref, :ok, %{"seq" => ^seq, "snapshot" => snapshot}
    snapshot
  end

  defp identity(a) do
    {:ok, i} = Games.authenticate(a.token)
    i
  end

  defp wallet(a), do: Repo.get!(Wallets.Wallet, a.user.id)

  defp safe(s) do
    refute Map.has_key?(s, "outcome") or Map.has_key?(s, "receipt") or Map.has_key?(s, "players") or
             Map.has_key?(s, "rng")

    assert Enum.all?(
             s["standings"]["rows"],
             &(Enum.sort(Map.keys(&1)) == ~w(net_minor own prize_minor rank score username))
           )
  end

  test "discovery identifies the actual Bolas release and immutable conditions before reserving",
       %{actors: [a | _]} do
    {:ok, room} = Rooms.open_game_room("que-bolas")
    response = get(a.conn, "/salas") |> html_response(200) |> LazyHTML.from_document()
    card = response |> LazyHTML.query("#room-#{room.id}") |> LazyHTML.text()
    assert card =~ "¡Qué Bolas! · 0.1.0"
    assert wallet(a).available_minor == 30_000 and wallet(a).reserved_minor == 0
    details = get(a.conn, "/salas/#{room.id}") |> html_response(200)

    assert details =~ "bolas-adaptive-v1" and details =~ "180 segundos" and
             details =~ "60 segundos"

    assert details =~ "100 chapitas" and details =~ "15%"
    assert Repo.aggregate(Rooms.Participation, :count) == 0
  end

  test "authorized Bolas page binds the native player shell around its private source field", %{
    actors: [a | _] = actors
  } do
    {_room, match, _} = pair(actors)
    body = get(a.conn, "/partidas/#{match.id}") |> html_response(200)
    assert body =~ ~s(class="site-header")
    assert body =~ "/assets/css/player.css"
    refute body =~ "/assets/css/app.css"
    assert body =~ ~s(id="bolas-board")
    assert body =~ "/games/que-bolas/0.2.0/runtime/bolas.css"
    assert body =~ ~s(data-game-release="0.1.0")
    refute body =~ "data-seed"
    refute body =~ "data-rng"
  end

  test "excess queued Bolas work is rejected before acceptance or private generation", %{
    actors: [a | _] = actors
  } do
    {_room, m, _} = pair(actors)
    i = identity(a)
    pid = GameRuntime.pid(m.id)
    initial = :sys.get_state(pid).simulation.players
    :sys.suspend(pid)

    try do
      task =
        Task.async(fn ->
          GameRuntime.input(i, m.id, %{
            "seq" => 1,
            "action" => %{"kind" => "shoot", "angle" => -1.5}
          })
        end)

      assert Enum.reduce_while(1..100, false, fn _, _ ->
               {:messages, msgs} = Process.info(pid, :messages)

               if Enum.any?(msgs, fn
                    {_, _, {:input, _, _}} -> true
                    _ -> false
                  end),
                  do: {:halt, true},
                  else:
                    (
                      Process.sleep(1)
                      {:cont, false}
                    )
             end)

      for _ <- 1..70, do: send(pid, :tick)
      :sys.resume(pid)
      assert {:error, :rate_limited} = Task.await(task)
      assert :sys.get_state(pid).simulation.players == initial
    after
      if Process.alive?(pid), do: :sys.resume(pid)
    end
  end

  for operation <- [:input, :snapshot, :subscribe] do
    @operation operation
    test "queued #{@operation} rechecks the exact revoked participation before disclosure or mutation",
         %{actors: [a | _] = actors} do
      {_room, m, _} = pair(actors)
      i = identity(a)
      pid = GameRuntime.pid(m.id)
      initial = :sys.get_state(pid).simulation.players
      :sys.suspend(pid)
      owner = self()

      try do
        task =
          Task.async(fn ->
            case @operation do
              :input ->
                GameRuntime.input(i, m.id, %{
                  "seq" => 1,
                  "action" => %{"kind" => "shoot", "angle" => -1.5}
                })

              :snapshot ->
                GameRuntime.view(i, m.id)

              :subscribe ->
                GameRuntime.subscribe(i, m.id, owner)
            end
          end)

        assert Enum.reduce_while(1..100, false, fn _, _ ->
                 {:messages, msgs} = Process.info(pid, :messages)

                 if Enum.any?(msgs, fn
                      {_, _, request} when is_tuple(request) -> elem(request, 0) == @operation
                      _ -> false
                    end),
                    do: {:halt, true},
                    else:
                      (
                        Process.sleep(1)
                        {:cont, false}
                      )
               end)

        Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^i.session_id)
        :sys.resume(pid)
        assert {:error, :unauthorized} = Task.await(task)
        assert :sys.get_state(pid).simulation.players == initial
        assert get(a.conn, "/partidas/#{m.id}/acceso?user=#{a.user.id}").status == 404
      after
        if Process.alive?(pid), do: :sys.resume(pid)
      end
    end
  end

  test "real two-account admission, tick-resolved detachment/power, coherent private standings and once-only exact settlement",
       %{actors: [a, b, outsider] = actors} do
    {room, m, _} = pair(actors)
    assert m.contract["game_key"] == "que-bolas" and m.contract["duration_ms"] == 180_000
    assert Games.roster(m.id) == Enum.sort([a.user.id, b.user.id])
    assert wallet(a).available_minor == 20_000 and wallet(b).available_minor == 20_000
    assert {:ok, sa, ca} = channel(a, m)
    assert {:ok, sb, cb} = channel(b, m)
    assert sa["balls"] == sb["balls"] and sa["queue"] == sb["queue"]
    safe(sa)
    safe(sb)
    assert {:error, _} = GameRuntime.view(identity(outsider), m.id)

    board(m, a.user.id, [
      [10, 0, "red"],
      [12, 0, "red"],
      [20, 0, "green"],
      [9, 1, "blue"],
      [8, 2, "blue"]
    ])

    ack = shot(ca, 1)
    assert ack["score"] == 0 and ack["pendingShot"] != nil
    BolasFixtures.Clock.advance(260)
    assert {:ok, _} = GameRuntime.advance(m.id)
    assert {:ok, played} = GameRuntime.view(identity(a), m.id)
    assert played["score"] == 150
    assert hd(played["standings"]["rows"])["score"] == 150
    assert hd(played["standings"]["rows"])["prize_minor"] == 12_000
    assert length(played["lastAction"]["detached"]) == 2
    board(m, b.user.id, [[12, 0, "timer"], [20, 0, "green"]])
    shot(cb, 1)
    BolasFixtures.Clock.advance(260)
    assert {:ok, _} = GameRuntime.advance(m.id)
    assert {:ok, power} = GameRuntime.view(identity(b), m.id)

    assert power["score"] == 10 and power["freezeMs"] == 5000 and
             power["lastAction"]["powers"] == ["timer"]

    # Actual ticking loses both attached boards eventually; clock and frozen points continue.
    for {target, phase} <- [{60_000, 2}, {120_000, 3}, {179_999, 3}] do
      BolasFixtures.Clock.advance(target - BolasFixtures.Clock.monotonic_ms())
      assert {:ok, _} = GameRuntime.advance(m.id)
      assert {:ok, s} = GameRuntime.view(identity(a), m.id)
      assert s["phase"] == phase and s["elapsed_ms"] == target and s["score"] == 150
      assert s["runStatus"] == "lost" and s["status"] == "running"
    end

    BolasFixtures.Clock.advance(1)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(m.id)
    saved = Repo.get!(Rooms.Match, m.id)
    assert Enum.map(saved.outcome["players"], & &1["score"]) == [150, 10]
    assert {:ok, pending} = GameRuntime.view(identity(a), m.id)
    safe(pending)
    assert pending["completed"]
    assert {:ok, _} = Games.save_outcome(m.id, saved.runtime_instance_id, saved.outcome)
    assert {:error, _} = Games.save_outcome(m.id, Ecto.UUID.generate(), saved.outcome)
    assert {:ok, %{status: "settled"}} = Settlements.settle(m.id)
    assert {:ok, %{status: "settled"}} = Settlements.settle(m.id)
    assert {:ok, %{status: "settled"}} = Recovery.recover(m.id)
    assert wallet(a).available_minor == 32_000 and wallet(b).available_minor == 25_000
    assert {:ok, result} = Settlements.result(Accounts.Scope.for_user(a.user), m.id)
    assert result.receipt["game_key"] == "que-bolas" and result.receipt["fee_minor"] == 3000
    assert result.receipt["prize_minor"] == 12_000 and result.receipt["net_minor"] == 2000
    assert {:ok, terminal} = GameRuntime.view(identity(a), m.id)
    safe(terminal)
    assert terminal["standings"] == pending["standings"]
    assert room.game_key == "que-bolas"
  end

  test "range/schema/sequence/cadence/outstanding, queued revocation, saved-terminal privacy and exact final-clock continuation",
       %{actors: [a, b | _] = actors} do
    {_room, m, _} = pair(actors)
    assert {:ok, _, ca} = channel(a, m)

    for attrs <- [
          %{},
          %{"seq" => 1, "action" => %{"kind" => "shoot", "angle" => 0}},
          %{
            "seq" => 1,
            "user_id" => b.user.id,
            "action" => %{"kind" => "shoot", "angle" => -1.5}
          },
          %{"seq" => 2, "action" => %{"kind" => "shoot", "angle" => -1.5}}
        ] do
      ref = Phoenix.ChannelTest.push(ca, "input", attrs)
      assert_reply ref, :error, _
    end

    shot(ca, 1)

    ref =
      Phoenix.ChannelTest.push(ca, "input", %{
        "seq" => 1,
        "action" => %{"kind" => "shoot", "angle" => -1.5}
      })

    assert_reply ref, :error, %{reason: "sequence"}

    ref =
      Phoenix.ChannelTest.push(ca, "input", %{
        "seq" => 2,
        "action" => %{"kind" => "shoot", "angle" => -1.5}
      })

    assert_reply ref, :error, %{reason: "cadence"}
    BolasFixtures.Clock.advance(179_999)
    assert {:ok, _} = GameRuntime.advance(m.id)
    assert {:ok, before_final} = GameRuntime.view(identity(a), m.id)
    board(m, a.user.id, [[12, 0, "timer"], [20, 0, "green"]])
    shot(ca, 2)
    BolasFixtures.Clock.advance(1)
    assert {:ok, _} = GameRuntime.advance(m.id)
    assert {:ok, ended} = GameRuntime.view(identity(a), m.id)
    safe(ended)

    assert Enum.find(ended["standings"]["rows"], & &1["own"])["score"] ==
             before_final["score"] + 10

    assert {:error, _} =
             GameRuntime.input(identity(a), m.id, %{
               "seq" => 3,
               "action" => %{"kind" => "shoot", "angle" => -1.5}
             })

    assert {:ok, %{status: "settled"}} = Settlements.settle(m.id)
    assert {:ok, _} = GameRuntime.view(identity(a), m.id)
    delete(a.conn, "/users/log-out")
    assert {:error, _} = GameRuntime.view(%{user_id: a.user.id, token: a.token}, m.id)
  end

  test "transport access probe discloses nothing and binds current session, exact room and original user",
       %{actors: [a, b, outsider | _] = actors} do
    {_room, match, _} = pair(actors)
    path = "/partidas/#{match.id}/acceso?user=#{a.user.id}"
    allowed = get(a.conn, path)
    assert allowed.status == 204 and allowed.resp_body == ""
    assert get_resp_header(allowed, "cache-control") == ["private, no-store"]

    for denied <- [
          get(build_conn(), path),
          get(outsider.conn, path),
          get(b.conn, path),
          get(a.conn, "/partidas/#{Ecto.UUID.generate()}/acceso?user=#{a.user.id}"),
          get(a.conn, "/partidas/invalid/acceso?user=#{a.user.id}"),
          get(a.conn, path <> "&extra=1"),
          get(a.conn, "/partidas/#{match.id}/acceso"),
          get(a.conn, "/partidas/#{match.id}/acceso?user=invalid")
        ] do
      assert denied.status == 404 and denied.resp_body == ""
      assert get_resp_header(denied, "cache-control") == ["private, no-store"]
    end

    logout = delete(a.conn, "/users/log-out")
    assert redirected_to(logout) == "/"
    denied = get(a.conn, path)
    assert denied.status == 404 and denied.resp_body == ""

    assert :error =
             Phoenix.ChannelTest.connect(GameSocket, %{},
               connect_info: %{session: %{"user_token" => a.token}}
             )

    row = Repo.get_by!(Accounts.UserToken, token: b.token, context: "session")

    Repo.update!(
      Ecto.Changeset.change(row,
        inserted_at: DateTime.add(Juegamuchachon.Clock.utc_now(), -14, :day)
      )
    )

    assert get(b.conn, "/partidas/#{match.id}/acceso?user=#{b.user.id}").status == 404
  end

  defp financial_facts do
    {Repo.all(Wallets.Wallet), Repo.aggregate(Wallets.Operation, :count),
     Repo.aggregate(Wallets.Entry, :count)}
  end

  test "actual Channel JSON remains acceptable to the client after an ordinary thirty-second return",
       %{actors: [a | _] = actors} do
    {room, match, rooms} = pair(actors)
    assert {:ok, opening, socket} = channel(a, match)
    shot(socket, 1)
    BolasFixtures.Clock.advance(260)
    assert {:ok, _} = GameRuntime.advance(match.id)
    assert {:ok, played} = GameRuntime.view(identity(a), match.id)
    assert played["lastAction"] != nil
    facts = financial_facts()
    for view <- rooms, do: GenServer.stop(view.pid)
    Process.unlink(socket.channel_pid)
    GenServer.stop(socket.channel_pid)
    BolasFixtures.Clock.advance(30_000)
    assert {:ok, _} = GameRuntime.advance(match.id)
    assert {:ok, returned_room, _} = live(a.conn, "/salas/#{room.id}")
    assert has_element?(returned_room, "#open-game[href='/partidas/#{match.id}']")
    GenServer.stop(returned_room.pid)
    assert {:ok, returned, returned_socket} = channel(a, match)
    assert returned["elapsed_ms"] == 30_260
    assert returned["score"] == played["score"]
    assert returned["queue"] == played["queue"]
    assert financial_facts() == facts

    script = """
    import assert from 'node:assert/strict';
    import {validOwnState} from './assets/js/bolas/competitive.ts';
    const [user, wire] = process.argv.slice(1);
    for (const state of JSON.parse(wire)) assert.equal(validOwnState(state, user), true);
    """

    assert {_, 0} =
             System.cmd(
               "node",
               [
                 "--input-type=module",
                 "--eval",
                 script,
                 Integer.to_string(a.user.id),
                 Jason.encode!([opening, played, returned])
               ],
               stderr_to_stdout: true
             )

    Process.unlink(returned_socket.channel_pid)
    GenServer.stop(returned_socket.channel_pid)
  end

  test "same Bolas return restores earned power and frozen seat then durable recovery reaches its exact ranking",
       %{actors: [a, b | _] = actors} do
    {room, match, rooms} = pair(actors)
    assert {:ok, opening, socket} = channel(a, match)
    assert Enum.map(opening["standings"]["rows"], & &1["rank"]) == [1, 1]
    assert Enum.all?(opening["standings"]["rows"], &(&1["net_minor"] == -1500))
    facts = financial_facts()
    board(match, a.user.id, [[12, 0, "timer"], [20, 0, "green"]])
    shot(socket, 1)
    BolasFixtures.Clock.advance(260)
    assert {:ok, _} = GameRuntime.advance(match.id)
    assert {:ok, played} = GameRuntime.view(identity(a), match.id)
    assert played["score"] == 10 and played["freezeMs"] == 5000
    assert Enum.map(played["standings"]["rows"], & &1["net_minor"]) == [2000, -5000]
    assert financial_facts() == facts

    assert {:ok, %{eligible_count: 0}} =
             Juegamuchachon.Rankings.read(
               :historical,
               Accounts.Scope.for_user(a.user),
               nil,
               "que-bolas"
             )

    participations =
      Repo.all(from p in Rooms.Participation, where: p.match_id == ^match.id, order_by: p.user_id)

    for view <- rooms, do: GenServer.stop(view.pid)
    Process.unlink(socket.channel_pid)
    GenServer.stop(socket.channel_pid)
    BolasFixtures.Clock.advance(100)
    assert {:ok, _} = GameRuntime.advance(match.id)
    assert {:ok, returned_room, _} = live(a.conn, "/salas/#{room.id}")
    assert has_element?(returned_room, "#open-game[href='/partidas/#{match.id}']")
    GenServer.stop(returned_room.pid)
    assert {:ok, resumed, resumed_socket} = channel(a, match)
    for key <- ~w(balls queue score sequences standings), do: assert(resumed[key] == played[key])
    assert resumed["elapsed_ms"] == 360 and resumed["freezeMs"] == 4900
    assert financial_facts() == facts
    assert Repo.get!(Rooms.Match, match.id).runtime_started_at == match.runtime_started_at

    assert Repo.all(
             from p in Rooms.Participation, where: p.match_id == ^match.id, order_by: p.user_id
           ) == participations

    assert {:ok, result_view, _} = live(a.conn, "/partidas/#{match.id}/resultado")
    assert has_element?(result_view, "#result-status", "Todavía no hay liquidación")
    assert has_element?(result_view, "#match-prize", "Sin confirmar")
    BolasFixtures.Clock.advance(179_640)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
    send(result_view.pid, :match_updated)
    assert has_element?(result_view, "#result-points-status", "Puntos y puestos guardados")
    assert has_element?(result_view, "#match-prize", "Sin confirmar")
    saved = Repo.get!(Rooms.Match, match.id)
    Juegamuchachon.GameFixtures.restart()
    assert {:ok, %{status: "settled"}} = Recovery.recover(match.id)
    assert {:ok, _} = Games.save_outcome(match.id, saved.runtime_instance_id, saved.outcome)
    assert {:ok, %{status: "settled"}} = Recovery.recover(match.id)
    assert {:ok, %{status: "settled"}} = Settlements.settle(match.id)
    send(result_view.pid, :match_updated)
    assert has_element?(result_view, "#match-prize", "120 chapitas")
    assert has_element?(result_view, "#match-net", "20 chapitas")
    assert has_element?(result_view, "#result-ranking[href='/ranking?game=que-bolas']")
    assert wallet(a).available_minor == 32_000 and wallet(b).available_minor == 25_000
    assert {:ok, ranking, _} = live(a.conn, "/ranking?game=que-bolas&period=historical")
    assert has_element?(ranking, "#ranking-own", "20 chapitas")
    assert has_element?(ranking, "#ranking-counts", "1 de 2")

    assert {:ok, %{eligible_count: 0}} =
             Juegamuchachon.Rankings.read(:historical, nil, nil, "rebulu")

    assert {:ok, %{eligible_count: 0}} = Juegamuchachon.Rankings.read(:historical, nil)
    Application.put_env(:juegamuchachon, :bolas_enabled, false)
    assert {:ok, %{finality: :settled}} = Settlements.Standings.read(a.token, match.id)
    assert get(a.conn, "/partidas/#{match.id}").status == 404
    assert get(a.conn, "/partidas/#{match.id}/resultado").status == 200
    Process.unlink(resumed_socket.channel_pid)
    if Process.alive?(resumed_socket.channel_pid), do: GenServer.stop(resumed_socket.channel_pid)
  end

  @tag :manual_recovery
  test "platform interruption without durable result refunds full entries once and cannot later award",
       %{actors: [a, b, outsider | _] = actors} do
    {_room, match, _} = pair(actors)
    assert {:ok, %{status: "running"}} = Recovery.recover(match.id)
    Process.exit(GameRuntime.pid(match.id), :kill)

    assert Enum.reduce_while(1..100, false, fn _, _ ->
             if Repo.get!(Rooms.Match, match.id).status == "interrupted",
               do: {:halt, true},
               else:
                 (
                   Process.sleep(10)
                   {:cont, false}
                 )
           end)

    interrupted = Repo.get!(Rooms.Match, match.id)
    assert interrupted.outcome_saved_at == nil
    facts = financial_facts()
    Application.put_env(:juegamuchachon, :bolas_enabled, false)

    assert {:ok,
            %{
              finality: :review,
              points_state: :unavailable,
              own: nil,
              players: [],
              gross_minor: nil,
              fee_minor: nil
            }} =
             Settlements.Standings.read(a.token, match.id)

    assert {:error, :not_found} = Settlements.Standings.read(outsider.token, match.id)
    assert {:error, :ineligible} = Settlements.Standings.read(nil, match.id)
    assert {:ok, reviewing, _} = live(a.conn, "/partidas/#{match.id}/resultado")
    assert has_element?(reviewing, "#result-status", "pendiente de revisión")
    assert has_element?(reviewing, "#match-prize", "Sin confirmar")
    assert has_element?(reviewing, "#result-points-status", "Sin resultado final")
    assert financial_facts() == facts
    original_contract = interrupted.contract

    Repo.update!(
      Ecto.Changeset.change(interrupted,
        contract: Map.put(original_contract, "game_release", "unsupported")
      )
    )

    assert {:error, :not_found} = Settlements.Standings.read(a.token, match.id)

    Repo.update!(
      Ecto.Changeset.change(Repo.get!(Rooms.Match, match.id), contract: original_contract)
    )

    participation = Repo.get_by!(Rooms.Participation, match_id: match.id, user_id: a.user.id)
    commit = Repo.get!(Wallets.Operation, participation.commit_operation_id)
    Repo.update!(Ecto.Changeset.change(commit, status: "failed"))
    assert {:error, :not_found} = Settlements.Standings.read(a.token, match.id)

    Repo.update!(
      Ecto.Changeset.change(Repo.get!(Wallets.Operation, commit.id), status: "completed")
    )

    Application.put_env(:juegamuchachon, :bolas_enabled, true)
    GenServer.stop(reviewing.pid)
    assert {:ok, %{status: "refunded"}} = Recovery.recover(match.id)
    assert {:ok, %{status: "refunded"}} = Recovery.recover(match.id)
    assert wallet(a).available_minor == 30_000 and wallet(b).available_minor == 30_000
    assert {:error, _} = Settlements.settle(match.id)
    assert {:ok, identity} = Games.authenticate(a.token)

    assert {:ok, %{"status" => "refunded"} = view} = GameRuntime.view(identity, match.id)
    assert Map.keys(view) == ["status"]
    assert {:ok, result, _} = live(a.conn, "/partidas/#{match.id}/resultado")
    assert has_element?(result, "#result-status", "Reembolso completo acreditado una vez")
    assert has_element?(result, "#match-refund", "100 chapitas")
    assert has_element?(result, "#match-fee", "0 chapitas")
    assert has_element?(result, "#result-points-status", "Sin resultado final")
    result |> element("#result-refresh") |> render_click()
    assert {:ok, ranking, _} = live(a.conn, "/ranking?game=que-bolas&period=historical")
    assert has_element?(ranking, "#ranking-counts", "0 de 0")
    refute has_element?(ranking, "#ranking-top")
  end

  test "unknown result read retains only this mount while learned revoked authority clears it",
       %{actors: [a | _] = actors} do
    {_room, match, _} = pair(actors)

    socket = %Phoenix.LiveView.Socket{
      assigns: %{__changed__: %{}, current_scope: Accounts.Scope.for_user(a.user), flash: %{}}
    }

    assert {:ok, complete} =
             JuegamuchachonWeb.MatchResultLive.mount(
               %{"id" => match.id},
               %{"user_token" => a.token},
               socket
             )

    assert complete.assigns.result.game_key == "que-bolas"
    Repo.query!("ALTER TABLE matches RENAME TO result_temporarily_unavailable")

    assert {:noreply, stale} =
             JuegamuchachonWeb.MatchResultLive.handle_event("result_refresh", %{}, complete)

    assert stale.assigns.read_state == :stale and stale.assigns.result == complete.assigns.result
    Repo.query!("ALTER TABLE result_temporarily_unavailable RENAME TO matches")

    assert {:noreply, recovered} =
             JuegamuchachonWeb.MatchResultLive.handle_event("result_refresh", %{}, stale)

    assert recovered.assigns.read_state == :confirmed

    Repo.delete_all(
      from t in Accounts.UserToken, where: t.token == ^a.token and t.context == "session"
    )

    assert {:noreply, denied} =
             JuegamuchachonWeb.MatchResultLive.handle_event("result_refresh", %{}, recovered)

    assert denied.assigns.result == nil
    assert denied.redirected != nil
  end
end
