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

  setup do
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

  defp wallet(a), do: Repo.get!(Wallets.Wallet, a.user.id)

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
             ~w(board duration_ms elapsed_ms phase score sequences status)

    input = %{"seq" => 1, "action" => swap(sa["board"])}
    ref = Phoenix.ChannelTest.push(ca, "input", input)
    assert_reply ref, :ok, %{"seq" => 1}
    ref = Phoenix.ChannelTest.push(ca, "snapshot", %{})
    assert_reply ref, :ok, %{"board" => board, "score" => points, "sequences" => sequences}
    assert points > 0 and board != sa["board"]
    assert sequences == %{to_string(a.user.id) => 1}
    {:ok, bi} = Games.authenticate(b.token)
    assert {:ok, still_b} = GameRuntime.view(bi, match.id)
    assert still_b["board"] == sb["board"] and still_b["score"] == 0
    assert {:ok, %{status: "running"}} = Recovery.recover(match.id)
    RebuluFixtures.Clock.advance(180_000)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
    saved = Repo.get!(Rooms.Match, match.id)
    assert saved.status == "pending_settlement"
    assert Enum.find(saved.outcome["players"], &(&1["user_id"] == a.user.id))["score"] == points
    assert get(a.conn, "/partidas/#{match.id}/resultado") |> html_response(200) =~ "pendiente"
    assert wallet(a).available_minor == 20_000

    assert {:ok, %{finality: :pending, own: %{prize_minor: nil, net_minor: nil}}} =
             Settlements.Standings.read(a.token, match.id)

    assert {:ok, _} = Games.save_outcome(match.id, saved.runtime_instance_id, saved.outcome)
    assert {:error, _} = Games.save_outcome(match.id, Ecto.UUID.generate(), saved.outcome)
    assert {:ok, %{status: "settled"}} = Recovery.recover(match.id)
    assert {:ok, %{status: "settled"}} = Settlements.settle(match.id)
    assert {:ok, %{status: "settled"}} = Recovery.recover(match.id)
    assert wallet(a).available_minor == 32_000 and wallet(b).available_minor == 25_000
    assert wallet(a).incoming_capacity_minor == 0
    assert Enum.sum(for p <- [a, b], do: wallet(p).available_minor) == 57_000

    assert {:ok, result} =
             Settlements.result(Juegamuchachon.Accounts.Scope.for_user(a.user), match.id)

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

  test "platform interruption without durable result refunds full entries once and cannot later award",
       %{actors: [a, b | _] = actors} do
    {_room, match, _} = start_pair(actors)
    assert {:ok, %{status: "running"}} = Recovery.recover(match.id)
    Juegamuchachon.GameFixtures.restart()
    assert {:ok, %{status: "refunded"}} = Recovery.recover(match.id)
    assert {:ok, %{status: "refunded"}} = Recovery.recover(match.id)
    assert wallet(a).available_minor == 30_000 and wallet(b).available_minor == 30_000
    assert {:error, _} = Settlements.settle(match.id)
    assert {:ok, identity} = Games.authenticate(a.token)

    assert {:ok, %{"status" => "refunded", "receipt" => receipt}} =
             GameRuntime.view(identity, match.id)

    assert receipt["game_key"] == "rebulu" and receipt["fee_minor"] == 0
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
