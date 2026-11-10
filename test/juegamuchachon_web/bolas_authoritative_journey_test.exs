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
end
