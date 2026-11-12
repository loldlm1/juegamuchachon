defmodule JuegamuchachonWeb.RebuluAuthoritativeJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures

  alias Juegamuchachon.{
    Accounts,
    Catalog,
    GameRuntime,
    Games,
    RebuluFixtures,
    Recovery,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Juegamuchachon.Games.Rebulu.Rules
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  setup context do
    if context[:manual_recovery] do
      # Preserve an observable pending/interrupted window; the real manager
      # otherwise wakes automatic recovery as soon as a session stops.
      :ok = :sys.suspend(Recovery.Worker)

      on_exit(fn ->
        :sys.resume(Recovery.Worker)
        :sys.get_state(Recovery.Worker)
      end)
    end

    RebuluFixtures.setup()

    actors =
      for _ <- 1..4 do
        user = user_fixture()
        conn = log_in_user(build_conn(), user)

        assert post(conn, "/saldo/recargas", %{
                 "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "300"}
               }).status == 302

        %{user: user, conn: conn, token: get_session(conn, :user_token)}
      end

    %{actors: actors}
  end

  defp reserve(a, room) do
    response =
      post(a.conn, "/salas/#{room.id}/entrar", %{
        "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
      })

    assert redirected_to(response) == "/salas/#{room.id}"

    assert Repo.get_by!(Rooms.Participation,
             user_id: a.user.id,
             room_id: room.id,
             status: "waiting"
           ).status == "waiting"
  end

  defp channel(a, match) do
    case Phoenix.ChannelTest.connect(GameSocket, %{},
           connect_info: %{session: %{"user_token" => a.token}}
         ) do
      {:ok, socket} -> subscribe_and_join(socket, GameChannel, "game:" <> match.id)
      :error -> {:error, :unauthorized}
    end
  end

  defp swap(board) do
    {a, b} =
      Enum.find_value(for(r <- 0..8, c <- 0..6, do: {r, c}), fn {r, c} = a ->
        Enum.find_value([{r + 1, c}, {r, c + 1}], fn b ->
          if Rules.legal_swap?(board, a, b), do: {a, b}
        end)
      end)

    {ar, ac} = a
    {br, bc} = b

    %{
      "kind" => "swap",
      "from" => %{"row" => ar, "column" => ac},
      "to" => %{"row" => br, "column" => bc}
    }
  end

  defp start_pair([a, b | _]) do
    assert {:ok, room} = Rooms.open_game_room("rebulu")
    for p <- [a, b], do: reserve(p, room)

    views =
      for p <- [a, b] do
        {:ok, v, _} = live(p.conn, "/salas/#{room.id}")
        v
      end

    for v <- views, do: render_click(v, "ready", %{"ready" => "true"})
    {room, Repo.get_by!(Rooms.Match, room_id: room.id), views}
  end

  test "transport access probe discloses nothing and binds current session, exact room and original user",
       %{actors: [a, b, outsider | _] = actors} do
    {_room, match, _} = start_pair(actors)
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

  defp assert_public_rows(standings, actor) do
    assert standings["entry_minor"] == 10_000

    for row <- standings["rows"] do
      assert Enum.sort(Map.keys(row)) == ~w(net_minor own prize_minor rank score username)
      assert row["own"] == (row["username"] == actor.user.username)
    end

    assert Enum.count(standings["rows"], & &1["own"]) == 1
  end

  defp financial_facts do
    {Repo.all(Wallets.Wallet), Repo.aggregate(Wallets.Operation, :count),
     Repo.aggregate(Wallets.Entry, :count), Repo.all(Rooms.Participation)}
  end

  defp wallet(a), do: Repo.get!(Wallets.Wallet, a.user.id)

  @tag :manual_recovery
  test "normal room return restores the same private match and durable recovery reaches its settled ranking",
       %{actors: [a, b | _] = actors} do
    {room, match, rooms} = start_pair(actors)
    assert {:ok, opening, socket} = channel(a, match)

    ref =
      Phoenix.ChannelTest.push(socket, "input", %{"seq" => 1, "action" => swap(opening["board"])})

    assert_reply ref, :ok, %{"snapshot" => played}
    assert played["score"] > 0

    assert {:ok, %{eligible_count: 0, top: []}} =
             Juegamuchachon.Rankings.read(
               :historical,
               Accounts.Scope.for_user(a.user),
               nil,
               "rebulu"
             )

    participations =
      Repo.all(from p in Rooms.Participation, where: p.match_id == ^match.id, order_by: p.user_id)

    facts = financial_facts()
    game_page = get(a.conn, "/partidas/#{match.id}") |> html_response(200)
    assert game_page =~ "Salir a mi sala"
    assert game_page =~ ~s(class="site-header")
    assert game_page =~ "/assets/css/player.css"
    refute game_page =~ "/assets/css/app.css"
    for view <- rooms, do: GenServer.stop(view.pid)
    Process.unlink(socket.channel_pid)
    :ok = GenServer.stop(socket.channel_pid)
    RebuluFixtures.Clock.advance(30_000)
    assert {:ok, %{"status" => "running"}} = GameRuntime.advance(match.id)
    assert {:ok, returned_room, html} = live(a.conn, "/salas/#{room.id}")
    assert html =~ "Entradas comprometidas una vez"
    assert has_element?(returned_room, "#open-game[href='/partidas/#{match.id}']")
    GenServer.stop(returned_room.pid)
    assert {:ok, resumed, resumed_socket} = channel(a, match)
    assert resumed["elapsed_ms"] == 30_000
    for key <- ~w(board score sequences standings), do: assert(resumed[key] == played[key])
    assert financial_facts() == facts
    assert Repo.get!(Rooms.Match, match.id).runtime_started_at == match.runtime_started_at

    assert Repo.all(
             from p in Rooms.Participation, where: p.match_id == ^match.id, order_by: p.user_id
           ) == participations

    assert Enum.count(resumed["standings"]["rows"], & &1["own"]) == 1
    assert {:ok, result_view, _} = live(a.conn, "/partidas/#{match.id}/resultado")
    assert has_element?(result_view, "#result-status", "Todavía no hay liquidación")
    RebuluFixtures.Clock.advance(150_000)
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
    assert has_element?(result_view, "#result-ranking[href='/ranking?game=rebulu']")
    result_view |> element("#result-refresh") |> render_click()
    assert wallet(a).available_minor == 32_000 and wallet(b).available_minor == 25_000
    assert {:ok, ranking, _} = live(a.conn, "/ranking?game=rebulu&period=historical")
    assert has_element?(ranking, "#ranking[data-game='rebulu']", "Ranking de Rebulú")
    assert has_element?(ranking, "#ranking-own", "20 chapitas")
    assert has_element?(ranking, "#ranking-counts", "1 de 2")
    assert {:ok, old, _} = live(a.conn, "/ranking?period=historical")
    assert has_element?(old, "#ranking-counts", "0 de 0")
    Application.put_env(:juegamuchachon, :rebulu_enabled, false)
    assert {:ok, %{finality: :settled}} = Settlements.Standings.read(a.token, match.id)

    assert get(a.conn, "/partidas/#{match.id}/resultado") |> html_response(200) =~
             "liquidada una vez"

    assert get(a.conn, "/salas").status == 404
    assert get(a.conn, "/partidas/#{match.id}").status == 404
    assert post(a.conn, "/salas/#{room.id}/entrar", %{}).status == 404
    assert get(a.conn, "/partidas/invalid/resultado").status == 404
    result_view |> element("#result-refresh") |> render_click()
    assert has_element?(result_view, "#match-net", "20 chapitas")
    settled = Repo.get!(Rooms.Match, match.id)

    Repo.update!(
      Ecto.Changeset.change(settled,
        financial_receipt: Map.put(settled.financial_receipt, "fee_minor", 999)
      )
    )

    assert {:ok,
            %{finality: :review, points_state: :saved, own: %{prize_minor: nil, net_minor: nil}}} =
             Settlements.Standings.read(a.token, match.id)

    Repo.update!(
      Ecto.Changeset.change(Repo.get!(Rooms.Match, match.id),
        financial_receipt: settled.financial_receipt,
        outcome: Map.put(settled.outcome, "version", 999)
      )
    )

    assert {:ok, %{finality: :review, points_state: :unavailable, players: [], own: nil}} =
             Settlements.Standings.read(a.token, match.id)

    Repo.update!(
      Ecto.Changeset.change(Repo.get!(Rooms.Match, match.id), outcome: settled.outcome)
    )

    Process.unlink(resumed_socket.channel_pid)
    if Process.alive?(resumed_socket.channel_pid), do: GenServer.stop(resumed_socket.channel_pid)
  end

  @tag :manual_recovery
  test "real two-account HTTP/LiveView/Channel private action, durable points and exact once-only settlement",
       %{actors: [a, b, outsider | _] = actors} do
    refute Application.get_env(:juegamuchachon, :rooms_fixture_enabled)
    refute Application.get_env(:juegamuchachon, :snake_preview_enabled)
    assert Games.Integration.enabled?()
    assert Catalog.available?(Catalog.rebulu(), :competition)
    assert post(a.conn, "/juegos/rebulu/competicion", %{}) |> redirected_to() == "/salas"
    {room, match, _views} = start_pair(actors)
    assert match.contract["game_key"] == "rebulu" and match.contract["max_players"] == 6
    assert Games.roster(match.id) == Enum.sort([a.user.id, b.user.id])
    assert get(a.conn, "/partidas/#{match.id}") |> html_response(200) =~ "rebulu-authoritative"
    assert get(outsider.conn, "/partidas/#{match.id}").status in [403, 404]
    assert wallet(a).available_minor == 20_000 and wallet(a).reserved_minor == 0
    assert {:ok, sa, ca} = channel(a, match)
    assert {:ok, sb, _cb} = channel(b, match)
    assert sa["board"] == sb["board"]
    assert sa["sequences"] == %{to_string(a.user.id) => 0}
    assert sb["sequences"] == %{to_string(b.user.id) => 0}

    assert Enum.sort(Map.keys(sa)) ==
             ~w(board duration_ms elapsed_ms phase revision score sequences standings status)

    assert Enum.map(sa["standings"]["rows"], & &1["rank"]) == [1, 1]

    assert Enum.all?(
             sa["standings"]["rows"],
             &(&1["prize_minor"] == 8500 and &1["net_minor"] == -1500)
           )

    assert_public_rows(sa["standings"], a)
    assert_public_rows(sb["standings"], b)
    facts = financial_facts()

    assert {:ok, %{eligible_count: 0, top: []}} =
             Juegamuchachon.Rankings.read(:historical, Accounts.Scope.for_user(a.user))

    input = %{"seq" => 1, "action" => swap(sa["board"])}
    ref = Phoenix.ChannelTest.push(ca, "input", input)
    assert_reply ref, :ok, %{"seq" => 1, "snapshot" => ack}
    assert ack["revision"] > sa["revision"]
    assert hd(ack["standings"]["rows"])["own"]
    assert hd(ack["standings"]["rows"])["score"] > 0
    projected = ack["standings"]["rows"]
    assert Enum.map(projected, & &1["prize_minor"]) == [12_000, 5000]
    assert financial_facts() == facts

    assert {:ok, %{eligible_count: 0, top: []}} =
             Juegamuchachon.Rankings.read(:historical, Accounts.Scope.for_user(a.user))

    ref = Phoenix.ChannelTest.push(ca, "snapshot", %{})
    assert_reply ref, :ok, %{"board" => board, "score" => points, "sequences" => sequences}
    assert points > 0 and board != sa["board"]
    assert sequences == %{to_string(a.user.id) => 1}
    {:ok, bi} = Games.authenticate(b.token)
    assert {:ok, still_b} = GameRuntime.view(bi, match.id)
    assert still_b["board"] == sb["board"] and still_b["score"] == 0
    assert Enum.map(still_b["standings"]["rows"], & &1["rank"]) == [1, 2]
    refute hd(still_b["standings"]["rows"])["own"]
    assert List.last(still_b["standings"]["rows"])["own"]
    assert financial_facts() == facts
    assert {:ok, %{status: "running"}} = Recovery.recover(match.id)
    RebuluFixtures.Clock.advance(180_000)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
    saved = Repo.get!(Rooms.Match, match.id)
    assert saved.status == "pending_settlement"
    assert {:ok, pending} = GameRuntime.view(bi, match.id)
    assert pending["completed"] and pending["elapsed_ms"] == 180_000
    assert_public_rows(pending["standings"], b)
    refute Map.has_key?(pending, "outcome")
    refute Map.has_key?(pending, "receipt")
    assert pending["standings"]["rows"] == still_b["standings"]["rows"]
    assert Enum.find(saved.outcome["players"], &(&1["user_id"] == a.user.id))["score"] == points

    pending_document =
      get(a.conn, "/partidas/#{match.id}/resultado")
      |> html_response(200)
      |> LazyHTML.from_document()

    assert pending_document
           |> LazyHTML.query("#match-result")
           |> LazyHTML.attribute("data-finality") == ["pending"]

    assert wallet(a).available_minor == 20_000

    assert {:ok, %{finality: :pending, own: %{prize_minor: nil, net_minor: nil}}} =
             Settlements.Standings.read(a.token, match.id)

    assert {:ok, _} = Games.save_outcome(match.id, saved.runtime_instance_id, saved.outcome)
    assert {:error, _} = Games.save_outcome(match.id, Ecto.UUID.generate(), saved.outcome)
    # Release the controlled pending window and exercise the real worker. Its
    # automatic recovery may settle before the explicit idempotent retry.
    :sys.resume(Recovery.Worker)
    Recovery.Worker.wake()
    :sys.get_state(Recovery.Worker)
    assert {:ok, %{status: "settled"}} = Recovery.recover(match.id)
    assert {:ok, %{status: "settled"}} = Settlements.settle(match.id)
    assert {:ok, %{status: "settled"}} = Recovery.recover(match.id)
    assert wallet(a).available_minor == 32_000 and wallet(b).available_minor == 25_000
    assert wallet(a).incoming_capacity_minor == 0
    assert Enum.sum(for p <- [a, b], do: wallet(p).available_minor) == 57_000

    assert {:ok, result} =
             Settlements.result(Juegamuchachon.Accounts.Scope.for_user(a.user), match.id)

    assert {:ok, settled_wire} = GameRuntime.view(bi, match.id)
    assert settled_wire["standings"] == pending["standings"]
    assert settled_wire["status"] == "settled" and settled_wire["completed"]
    refute Map.has_key?(settled_wire, "outcome")
    refute Map.has_key?(settled_wire, "receipt")

    for row <- projected do
      receipt_row =
        Enum.find(saved.outcome["players"], fn p ->
          Games.public_roster(match.id)[p["user_id"]] == row["username"]
        end)

      assert receipt_row["score"] == row["score"] and receipt_row["rank"] == row["rank"]
    end

    assert result.receipt["prize_minor"] == hd(projected)["prize_minor"]
    assert result.receipt["net_minor"] == hd(projected)["net_minor"]
    assert result.receipt["game_key"] == "rebulu"
    assert result.receipt["prize_minor"] == 12_000 and result.receipt["net_minor"] == 2_000
    body = get(b.conn, "/partidas/#{match.id}/resultado") |> html_response(200)
    assert body =~ "puntos" and body =~ "Premio" and body =~ Juegamuchachon.Money.format(-5000)

    assert {:ok, %{finality: :settled, own: %{net_minor: -5000}}} =
             Settlements.Standings.read(b.token, match.id)

    assert Repo.aggregate(
             from(o in Wallets.Operation,
               where: o.kind == "match_settlement" and o.user_id == ^a.user.id
             ),
             :count
           ) == 1

    assert room.game_key == "rebulu"
  end

  test "foreign actors, forged state, sequences, cadence and rate excess never consume another private stream",
       %{actors: [a, _b, foreign | _] = actors} do
    {_room, match, _} = start_pair(actors)
    assert {:ok, state, channel} = channel(a, match)
    assert {:error, _} = channel(foreign, match)
    {:ok, identity} = Games.authenticate(a.token)
    {:ok, other} = Games.authenticate(foreign.token)
    input = %{"seq" => 1, "action" => swap(state["board"])}
    pid = GameRuntime.pid(match.id)
    initial = :sys.get_state(pid).simulation.players
    assert {:error, :unauthorized} = GameRuntime.input(other, match.id, input)

    assert {:error, :unauthorized} =
             GameRuntime.input(%{identity | user_id: foreign.user.id}, match.id, input)

    for bad <- [
          Map.put(input, "user_id", foreign.user.id),
          Map.put(input, "board", state["board"]),
          Map.put(input, "score", 999),
          Map.put(input, "prize", 999),
          put_in(input, ["action", "from", "row"], 9),
          %{"seq" => 1, "action" => "award"}
        ] do
      ref = Phoenix.ChannelTest.push(channel, "input", bad)
      assert_reply ref, :error, %{reason: "invalid_input"}
    end

    assert :sys.get_state(pid).simulation.players == initial
    assert {:error, :sequence} = GameRuntime.input(identity, match.id, %{input | "seq" => 2})
    assert {:ok, %{"seq" => 1}} = GameRuntime.input(identity, match.id, input)
    accepted = :sys.get_state(pid).simulation.players
    assert {:error, :sequence} = GameRuntime.input(identity, match.id, input)

    assert {:error, :cadence} =
             GameRuntime.input(identity, match.id, %{
               "seq" => 2,
               "action" => swap(accepted[a.user.id].grid)
             })

    assert :sys.get_state(pid).simulation.players == accepted
    assert :sys.get_state(pid).seq[a.user.id] == 1
    for _ <- 1..10, do: GameRuntime.input(identity, match.id, %{})

    assert {:error, :rate_limited} =
             GameRuntime.input(identity, match.id, %{
               "seq" => 2,
               "action" => swap(accepted[a.user.id].grid)
             })

    assert :sys.get_state(pid).simulation.players == accepted
    assert wallet(a).available_minor == 20_000
  end

  test "queued input rechecks a revoked session before private mutation; expired and revoked readers receive nothing",
       %{actors: [a | _] = actors} do
    {_room, match, _} = start_pair(actors)
    {:ok, identity} = Games.authenticate(a.token)
    {:ok, state} = GameRuntime.view(identity, match.id)
    pid = GameRuntime.pid(match.id)
    initial = :sys.get_state(pid).simulation.players
    :ok = :sys.suspend(pid)

    try do
      task =
        Task.async(fn ->
          GameRuntime.input(identity, match.id, %{"seq" => 1, "action" => swap(state["board"])})
        end)

      assert queued?(pid)
      Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^identity.session_id)
      :ok = :sys.resume(pid)
      assert {:error, :unauthorized} = Task.await(task)
      assert :sys.get_state(pid).simulation.players == initial
      assert {:error, :unauthorized} = GameRuntime.view(identity, match.id)
      assert {:error, _} = channel(a, match)
      assert get(a.conn, "/partidas/#{match.id}").status in [302, 404]
    after
      if Process.alive?(pid), do: :sys.resume(pid)
    end

    expired = Accounts.generate_user_session_token(a.user)
    token = Repo.get_by!(Accounts.UserToken, token: expired, context: "session")

    Repo.update!(
      Ecto.Changeset.change(token,
        inserted_at: DateTime.add(Juegamuchachon.Clock.utc_now(), -14, :day)
      )
    )

    assert {:error, :unauthorized} = Games.authenticate(expired)
  end

  defp queued?(pid),
    do:
      Enum.reduce_while(1..100, false, fn _, _ ->
        {:messages, messages} = Process.info(pid, :messages)

        if Enum.any?(messages, fn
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

  test "60-second connected-only lobby, duplicate tabs, unconnected hold release and frozen-roster late denial",
       %{actors: [a, b, pending, late]} do
    assert {:ok, room} = Rooms.open_game_room("rebulu")
    for actor <- [a, b, pending], do: reserve(actor, room)
    assert {:ok, %{connection: ac}} = Rooms.connect(a.token, room.id)
    assert {:ok, %{connection: _tab}} = Rooms.connect(a.token, room.id)
    assert Repo.get!(Rooms.Room, room.id).countdown_deadline == nil
    assert {:ok, _} = Rooms.ready(a.token, ac.id, %{"ready" => "true"})
    assert Repo.get_by(Rooms.Match, room_id: room.id) == nil
    assert {:ok, %{connection: bc}} = Rooms.connect(b.token, room.id)
    deadline = Repo.get!(Rooms.Room, room.id).countdown_deadline
    assert DateTime.diff(deadline, Juegamuchachon.Clock.utc_now()) == 60
    assert {:ok, _} = Rooms.ready(b.token, bc.id, %{"ready" => "true"})
    assert Repo.get_by(Rooms.Match, room_id: room.id) == nil
    assert {:ok, _} = Rooms.ready(b.token, bc.id, %{"ready" => "false"})
    # Preserve live leases, then reserve a pending hold just before the deadline.
    for _ <- 1..5 do
      RebuluFixtures.Clock.advance(10_000)
      assert {:ok, _} = Rooms.heartbeat(a.token, ac.id)
      assert {:ok, _} = Rooms.heartbeat(b.token, bc.id)
    end

    reserve(pending, room)
    RebuluFixtures.Clock.advance(10_000)
    assert {:ok, %{status: "running"}} = Rooms.tick(room.id)
    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    assert Games.roster(match.id) == Enum.sort([a.user.id, b.user.id])
    assert wallet(pending).available_minor == 30_000 and wallet(pending).reserved_minor == 0

    assert Repo.all(
             from p in Rooms.Participation,
               where: p.user_id == ^pending.user.id and p.room_id == ^room.id
           )
           |> Enum.all?(&(&1.status == "left"))

    assert {:error, :room_unavailable} =
             Rooms.join(Accounts.Scope.for_user(late.user), room.id, %{
               "operation_id" => Ecto.UUID.generate(),
               "quote_id" => room.id
             })

    assert {:ok, _} = Rooms.disconnect(ac.id)
    assert wallet(a).available_minor == 20_000

    assert {:error, :already_started} =
             Rooms.leave(Accounts.Scope.for_user(a.user), room.id, %{
               "operation_id" => Ecto.UUID.generate()
             })
  end

  @tag :manual_recovery
  test "platform interruption without durable result refunds full entries once and cannot later award",
       %{actors: [a, b, outsider | _] = actors} do
    {_room, match, _} = start_pair(actors)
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
    Application.put_env(:juegamuchachon, :rebulu_enabled, false)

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

    Application.put_env(:juegamuchachon, :rebulu_enabled, true)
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
    assert {:ok, ranking, _} = live(a.conn, "/ranking?game=rebulu&period=historical")
    assert has_element?(ranking, "#ranking-counts", "0 de 0")
    refute has_element?(ranking, "#ranking-top")
  end

  test "queued private read rechecks authority after waiting for a runtime reply", %{
    actors: [a | _] = actors
  } do
    {_room, match, _} = start_pair(actors)
    {:ok, identity} = Games.authenticate(a.token)
    pid = GameRuntime.pid(match.id)
    :ok = :sys.suspend(pid)

    try do
      task = Task.async(fn -> GameRuntime.view(identity, match.id) end)

      assert Enum.reduce_while(1..100, false, fn _, _ ->
               {:messages, messages} = Process.info(pid, :messages)

               if Enum.any?(messages, fn
                    {_, _, {:snapshot, _}} -> true
                    _ -> false
                  end),
                  do: {:halt, true},
                  else:
                    (
                      Process.sleep(1)
                      {:cont, false}
                    )
             end)

      Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^identity.session_id)
      :ok = :sys.resume(pid)
      assert {:error, :unauthorized} = Task.await(task)
    after
      if Process.alive?(pid), do: :sys.resume(pid)
    end
  end

  test "queued subscription rechecks authority after accepting the initial exact-room session", %{
    actors: [a | _] = actors
  } do
    {_room, match, _} = start_pair(actors)
    {:ok, identity} = Games.authenticate(a.token)
    pid = GameRuntime.pid(match.id)
    :sys.suspend(pid)

    try do
      owner = self()
      task = Task.async(fn -> GameRuntime.subscribe(identity, match.id, owner) end)

      assert Enum.reduce_while(1..100, false, fn _, _ ->
               {:messages, messages} = Process.info(pid, :messages)

               if Enum.any?(messages, fn
                    {_, _, {:subscribe, _, _}} -> true
                    _ -> false
                  end),
                  do: {:halt, true},
                  else:
                    (
                      Process.sleep(1)
                      {:cont, false}
                    )
             end)

      Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^identity.session_id)
      :sys.resume(pid)
      assert {:error, :unauthorized} = Task.await(task)
    after
      if Process.alive?(pid), do: :sys.resume(pid)
    end
  end

  test "frozen labels load once and live reads/ticks neither query finance/rankings nor write them",
       %{actors: [a, _b | _] = actors} do
    parent = self()
    handler = "rebulu-live-queries-#{Ecto.UUID.generate()}"

    :telemetry.attach(
      handler,
      [:juegamuchachon, :repo, :query],
      fn _, _, metadata, _ ->
        send(parent, {:query, self(), metadata.query})
      end,
      nil
    )

    try do
      {_room, match, _} = start_pair(actors)
      pid = GameRuntime.pid(match.id)
      queries = drain_queries()

      assert Enum.count(queries, fn {process, query} ->
               process == pid and String.starts_with?(query, ~s(SELECT u1."id", u1."username"))
             end) == 1

      frozen_names = :sys.get_state(pid).public_names
      {:ok, identity} = Games.authenticate(a.token)
      facts = financial_facts()
      drain_queries()
      receiver = spawn(fn -> forward_states(parent) end)
      assert {:ok, _} = GameRuntime.subscribe(identity, match.id, receiver)
      assert {:ok, before} = GameRuntime.view(identity, match.id)

      assert {:ok, _} =
               GameRuntime.input(identity, match.id, %{
                 "seq" => 1,
                 "action" => swap(before["board"])
               })

      RebuluFixtures.Clock.advance(250)
      send(pid, :tick)
      assert_receive {:observed, delivered}, 1000
      assert_public_rows(delivered["standings"], a)
      assert delivered["elapsed_ms"] == 250
      assert :sys.get_state(pid).public_names == frozen_names
      queries = drain_queries()
      send(receiver, :stop)

      refute Enum.any?(queries, fn {_, query} ->
               String.starts_with?(query, ~s(SELECT u1."id", u1."username")) or
                 Enum.any?(
                   ~w(wallets wallet_operations ledger_entries pg_current_snapshot),
                   &String.contains?(query, &1)
                 )
             end)

      assert financial_facts() == facts
    after
      :telemetry.detach(handler)
    end
  end

  test "snapshot telemetry measures the exact largest personalized wire object", %{
    actors: [a, b | _] = actors
  } do
    {_room, match, _} = start_pair(actors)
    {:ok, ai} = Games.authenticate(a.token)
    {:ok, bi} = Games.authenticate(b.token)
    parent = self()
    receiver = spawn(fn -> forward_states(parent) end)

    other =
      spawn(fn ->
        receive do
          :stop -> :ok
        end
      end)

    assert {:ok, _} = GameRuntime.subscribe(ai, match.id, receiver)
    assert {:ok, _} = GameRuntime.subscribe(bi, match.id, other)
    handler = "rebulu-wire-#{Ecto.UUID.generate()}"
    parent = self()

    :telemetry.attach(
      handler,
      [:juegamuchachon, :game, :snapshot],
      fn _, measurements, _, _ -> send(parent, {:bytes, measurements.bytes}) end,
      nil
    )

    try do
      RebuluFixtures.Clock.advance(250)
      pid = GameRuntime.pid(match.id)
      send(pid, :tick)
      assert_receive {:observed, first}, 1000
      assert_receive {:bytes, bytes}, 1000
      assert {:ok, second} = GameRuntime.view(bi, match.id)
      assert bytes == max(byte_size(Jason.encode!(first)), byte_size(Jason.encode!(second)))
    after
      :telemetry.detach(handler)
      send(other, :stop)
      send(receiver, :stop)
    end
  end

  test "known running denial removes authority before queued shared delivery", %{
    actors: [a | _] = actors
  } do
    {_room, match, _} = start_pair(actors)
    {:ok, snapshot, socket} = channel(a, match)
    {:ok, identity} = Games.authenticate(a.token)
    channel_pid = socket.channel_pid
    Process.unlink(channel_pid)
    monitor = Process.monitor(channel_pid)
    :sys.suspend(channel_pid)
    send(channel_pid, {:game_state, snapshot})
    Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^identity.session_id)
    :sys.resume(channel_pid)
    assert_push "access", %{"status" => "denied"}
    assert_receive {:DOWN, ^monitor, :process, ^channel_pid, :normal}, 1000
    refute_push "state", %{"standings" => _}
    assert {:error, :unauthorized} = GameRuntime.subscribe(identity, match.id, self())
    assert {:error, :unauthorized} = GameRuntime.view(identity, match.id)
  end

  test "periodic and terminal queued disclosures report known denial without cached rows", %{
    actors: [a, b | _] = actors
  } do
    {_room, match, _} = start_pair(actors)
    {:ok, _, first} = channel(a, match)
    Process.unlink(first.channel_pid)
    first_monitor = Process.monitor(first.channel_pid)
    {:ok, ai} = Games.authenticate(a.token)
    Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^ai.session_id)
    send(first.channel_pid, :authorize)
    assert_push "access", %{"status" => "denied"}
    assert_receive {:DOWN, ^first_monitor, :process, _, :normal}, 1000
    refute_push "state", %{"standings" => _}

    {:ok, _, second} = channel(b, match)
    {:ok, bi} = Games.authenticate(b.token)
    Process.unlink(second.channel_pid)
    second_monitor = Process.monitor(second.channel_pid)
    :sys.suspend(second.channel_pid)
    session = GameRuntime.pid(match.id)
    session_monitor = Process.monitor(session)
    RebuluFixtures.Clock.advance(180_000)
    send(session, :tick)
    assert_receive {:DOWN, ^session_monitor, :process, ^session, :normal}, 2000
    # Its terminal game_state is already queued behind the suspended Channel.
    Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^bi.session_id)
    :sys.resume(second.channel_pid)
    assert_push "access", %{"status" => "denied"}
    assert_receive {:DOWN, ^second_monitor, :process, _, :normal}, 1000
    refute_push "state", %{"standings" => _}
  end

  test "queued terminal routes and late saved reads redact IDs and reject revoked/foreign/cross-room authority",
       %{actors: [a, b, outsider, other] = actors} do
    {_room, match, _} = start_pair(actors)
    {:ok, ai} = Games.authenticate(a.token)
    {:ok, bi} = Games.authenticate(b.token)
    {:ok, oi} = Games.authenticate(outsider.token)
    assert {:error, :unauthorized} = GameRuntime.view(oi, match.id)
    assert {:error, :unauthorized} = GameRuntime.subscribe(oi, match.id, self())
    {_other_room, other_match, _} = start_pair([outsider, other])
    assert {:error, :unauthorized} = GameRuntime.view(ai, other_match.id)
    assert {:error, :unauthorized} = GameRuntime.subscribe(ai, other_match.id, self())
    assert get(build_conn(), "/partidas/#{match.id}").status in [302, 403, 404]
    assert {:ok, running, socket} = channel(a, match)
    session = GameRuntime.pid(match.id)
    channel_pid = socket.channel_pid
    Process.unlink(channel_pid)
    :sys.suspend(channel_pid)
    monitor = Process.monitor(session)
    RebuluFixtures.Clock.advance(180_000)
    send(session, :tick)
    assert_receive {:DOWN, ^monitor, :process, ^session, :normal}, 2000
    send(channel_pid, {:game_state, running})
    :sys.resume(channel_pid)

    assert_push "state",
                %{
                  "status" => "pending_settlement",
                  "completed" => true,
                  "standings" => terminal
                },
                2000

    assert_public_rows(terminal, a)
    assert {:ok, saved} = GameRuntime.view(bi, match.id)
    assert Enum.sort(Map.keys(saved)) == ~w(completed duration_ms elapsed_ms standings status)
    assert {:ok, subscribed} = GameRuntime.subscribe(bi, match.id, self())
    assert subscribed["standings"] == saved["standings"]
    assert subscribed["status"] in ["pending_settlement", "settled"]
    assert {:error, :unauthorized} = GameRuntime.view(oi, match.id)
    Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^bi.session_id)
    assert {:error, :unauthorized} = GameRuntime.view(bi, match.id)
    assert {:error, :unauthorized} = GameRuntime.subscribe(bi, match.id, self())
    assert {:error, _} = channel(b, match)
    assert {:ok, _} = GameRuntime.view(ai, match.id)

    Repo.update!(
      Ecto.Changeset.change(a.user,
        email_verified_at: nil,
        email_verified_address: nil,
        email_verification_source: nil
      )
    )

    assert {:error, :unauthorized} = GameRuntime.view(ai, match.id)
  end

  test "terminal label-query waits reauthorize before returning through view and subscribe", %{
    actors: [a, b | _] = actors
  } do
    {_room, match, _} = start_pair(actors)
    session = GameRuntime.pid(match.id)
    monitor = Process.monitor(session)
    RebuluFixtures.Clock.advance(180_000)
    send(session, :tick)
    assert_receive {:DOWN, ^monitor, :process, ^session, :normal}, 2000
    parent = self()
    handler = "rebulu-terminal-read-#{Ecto.UUID.generate()}"

    :telemetry.attach(
      handler,
      [:juegamuchachon, :repo, :query],
      fn _, _, metadata, _ ->
        if String.starts_with?(metadata.query, ~s(SELECT u1."id", u1."username")) do
          send(parent, {:label_read, self()})

          receive do
            :release_labels -> :ok
          after
            3000 -> :ok
          end
        end
      end,
      nil
    )

    try do
      for {actor, method} <- [{a, :view}, {b, :subscribe}] do
        {:ok, identity} = Games.authenticate(actor.token)

        task =
          Task.async(fn ->
            case method do
              :view -> GameRuntime.view(identity, match.id)
              :subscribe -> GameRuntime.subscribe(identity, match.id, self())
            end
          end)

        assert_receive {:label_read, reader}, 1000
        Repo.delete_all(from t in Accounts.UserToken, where: t.id == ^identity.session_id)
        send(reader, :release_labels)
        assert {:error, :unauthorized} = Task.await(task)
      end
    after
      :telemetry.detach(handler)
    end
  end

  test "measured queued Channel delivery preserves the same authorized public projection", %{
    actors: [a | _] = actors
  } do
    {_room, match, _} = start_pair(actors)
    {:ok, snapshot, socket} = channel(a, match)
    parent = self()
    handler = "rebulu-measured-delivery-#{Ecto.UUID.generate()}"

    :telemetry.attach(
      handler,
      [:juegamuchachon, :game, :channel_delivery],
      fn _, measurements, metadata, _ ->
        send(parent, {:delivery_measurement, measurements, metadata.match_id})
      end,
      nil
    )

    try do
      send(socket.channel_pid, {:game_state, snapshot, System.monotonic_time()})
      assert_push "state", %{"standings" => rows}
      assert_public_rows(rows, a)
      assert_receive {:delivery_measurement, %{duration: duration, queue_delay: delay}, id}, 1000
      assert id == match.id and duration >= 0 and delay >= 0
    after
      :telemetry.detach(handler)
    end
  end

  test "invalid saved terminal evidence cannot disclose raw outcome or fabricate confirmed money",
       %{actors: [a | _] = actors} do
    # Isolate reader validation from recovery's valid refund of corrupt evidence.
    Application.put_env(:juegamuchachon, :game_recovery_enabled, false)
    {_room, match, _} = start_pair(actors)
    {:ok, identity} = Games.authenticate(a.token)
    session = GameRuntime.pid(match.id)
    monitor = Process.monitor(session)
    RebuluFixtures.Clock.advance(180_000)
    send(session, :tick)
    assert_receive {:DOWN, ^monitor, :process, ^session, :normal}, 2000
    saved = Repo.get!(Rooms.Match, match.id)

    Repo.update!(
      Ecto.Changeset.change(saved,
        outcome: Map.put(saved.outcome, "private_seed", "synthetic-private")
      )
    )

    assert {:ok, view} = GameRuntime.view(identity, match.id)
    assert view["status"] in ["pending_settlement", "settled"]
    assert Map.delete(view, "status") == %{"completed" => false}
  end

  defp forward_states(parent) do
    receive do
      {:game_state, state} ->
        send(parent, {:observed, state})
        forward_states(parent)

      {:game_state, state, _} ->
        send(parent, {:observed, state})
        forward_states(parent)

      :stop ->
        :ok
    end
  end

  defp drain_queries(queries \\ []) do
    receive do
      {:query, process, query} -> drain_queries([{process, query} | queries])
    after
      0 -> queries
    end
  end

  test "one account cannot reserve twice; pre-start exit releases and unavailable runtime cannot charge",
       %{actors: [a | _]} do
    {:ok, first} = Rooms.open_game_room("rebulu")
    {:ok, second} = Rooms.open_game_room("rebulu")
    reserve(a, first)

    assert {:error, :already_participating} =
             Rooms.join(Accounts.Scope.for_user(a.user), second.id, %{
               "operation_id" => Ecto.UUID.generate(),
               "quote_id" => second.id
             })

    assert {:ok, _} =
             Rooms.leave(Accounts.Scope.for_user(a.user), first.id, %{
               "operation_id" => Ecto.UUID.generate()
             })

    assert wallet(a).available_minor == 30_000 and wallet(a).reserved_minor == 0
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)

    assert {:error, :competition_disabled} =
             Rooms.join(Accounts.Scope.for_user(a.user), second.id, %{
               "operation_id" => Ecto.UUID.generate(),
               "quote_id" => second.id
             })

    assert wallet(a).available_minor == 30_000 and wallet(a).reserved_minor == 0
  end

  test "runtime loss after reservation cannot commit an empty birth at the atomic Ready start", %{
    actors: [a, b | _]
  } do
    {:ok, room} = Rooms.open_game_room("rebulu")
    for p <- [a, b], do: reserve(p, room)
    {:ok, %{connection: ac}} = Rooms.connect(a.token, room.id)
    {:ok, %{connection: bc}} = Rooms.connect(b.token, room.id)
    assert {:ok, _} = Rooms.ready(a.token, ac.id, %{"ready" => "true"})
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
    assert {:ok, _} = Rooms.ready(b.token, bc.id, %{"ready" => "true"})
    assert Repo.get_by(Rooms.Match, room_id: room.id) == nil
    assert Repo.get!(Rooms.Room, room.id).status == "waiting"

    for p <- [a, b] do
      assert wallet(p).available_minor == 20_000 and wallet(p).reserved_minor == 10_000

      assert {:ok, _} =
               Rooms.leave(Accounts.Scope.for_user(p.user), room.id, %{
                 "operation_id" => Ecto.UUID.generate()
               })

      assert wallet(p).available_minor == 30_000 and wallet(p).reserved_minor == 0
    end
  end

  test "competition launch retains anonymous, verification, terms, username and mode authority",
       %{actors: [a | _]} do
    assert post(build_conn(), "/juegos/rebulu/competicion", %{}) |> redirected_to() ==
             "/users/log-in"

    unverified = log_in_user(build_conn(), unconfirmed_user_fixture())
    assert post(unverified, "/juegos/rebulu/competicion", %{}).status == 403
    # A pending configured owner is the persisted state allowed to lack declarations.
    pending_owner =
      user_fixture()
      |> Ecto.Changeset.change(
        role: :admin,
        confirmed_at: nil,
        terms_version: nil,
        terms_accepted_at: nil,
        adult_declared_at: nil
      )
      |> Repo.update!()

    pending_conn = log_in_user(build_conn(), pending_owner)

    assert post(pending_conn, "/juegos/rebulu/competicion", %{}) |> redirected_to() ==
             "/users/onboarding"

    Repo.update!(Ecto.Changeset.change(a.user, username: nil))
    assert post(a.conn, "/juegos/rebulu/competicion", %{}) |> redirected_to() == "/users/username"
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
    assert post(a.conn, "/juegos/rebulu/competicion", %{}).status == 403
    assert post(a.conn, "/juegos/rebulu/unknown", %{}).status == 403
    assert wallet(a).available_minor == 30_000 and wallet(a).reserved_minor == 0
  end
end
