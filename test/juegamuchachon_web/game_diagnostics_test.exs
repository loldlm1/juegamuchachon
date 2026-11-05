defmodule JuegamuchachonWeb.GameDiagnosticsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  alias Juegamuchachon.{Diagnostics, Games, Accounts}
  import Juegamuchachon.AccountsFixtures
  require Phoenix.ChannelTest
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    Juegamuchachon.GameFixtures.runtime_setup()
    fixture = Juegamuchachon.GameFixtures.game_fixture()

    directory =
      Path.join(System.tmp_dir!(), "game-http-incidents-#{System.unique_integer([:positive])}")

    File.mkdir_p!(directory)
    File.chmod!(directory, 0o700)
    Supervisor.terminate_child(Juegamuchachon.Supervisor, Diagnostics.Journal)
    {:ok, journal} = Diagnostics.Journal.start_link(directory: directory)

    on_exit(fn ->
      if Process.alive?(journal), do: GenServer.stop(journal)
      Supervisor.restart_child(Juegamuchachon.Supervisor, Diagnostics.Journal)
      File.rm_rf!(directory)
    end)

    fixture
  end

  test "authenticated same-origin reports use only server-owned saved match context", %{
    conn: conn,
    actors: [actor | _],
    match: match
  } do
    %{token: token, run_id: run_id} = Diagnostics.browser_context(actor.user.id, match)
    body = report(token)

    response =
      conn
      |> log_in_user(actor.user)
      |> put_req_header("origin", origin())
      |> post("/juegos/incidencias", body)

    assert response(response, 202) == ""
    assert {:ok, events} = Diagnostics.Journal.export()
    event = Enum.find(events, &(&1["run_id"] == run_id and &1["phase"] == "first_draw"))
    assert event["source"] == "browser"
    assert event["trust"] == "client_observation"
    assert event["match_id"] == match.id
    assert event["game"] == (match.contract["game_key"] || "internal-integration")
    refute Jason.encode!(events) =~ token
    refute Jason.encode!(events) =~ actor.user.email
  end

  test "missing login, cross origin, foreign user, foreign match and spoofed source are rejected",
       %{conn: conn, actors: [actor | _], match: match} do
    %{token: token} = Diagnostics.browser_context(actor.user.id, match)
    assert conn |> post("/juegos/incidencias", report(token)) |> response(401)
    authenticated = log_in_user(build_conn(), actor.user)

    assert authenticated
           |> put_req_header("origin", "https://attacker.example")
           |> post("/juegos/incidencias", report(token))
           |> response(403)

    outsider = user_fixture()

    assert build_conn()
           |> log_in_user(outsider)
           |> put_req_header("origin", origin())
           |> post("/juegos/incidencias", report(token))
           |> response(404)

    forged =
      Phoenix.Token.sign(@endpoint, "game-diagnostic-v1", %{
        user_id: actor.user.id,
        match_id: Ecto.UUID.generate(),
        mode: "match",
        run_id: Diagnostics.id()
      })

    assert authenticated
           |> put_req_header("origin", origin())
           |> post("/juegos/incidencias", report(forged))
           |> response(404)

    assert authenticated
           |> put_req_header("origin", origin())
           |> post("/juegos/incidencias", Map.put(report(token), "source", "server"))
           |> response(400)

    assert authenticated
           |> put_req_header("origin", origin())
           |> post("/juegos/incidencias", report(token, "runtime_failed"))
           |> response(400)
  end

  test "schema, request bytes and account budgets remain bounded", %{
    actors: [actor | _],
    match: match
  } do
    %{token: token} = Diagnostics.browser_context(actor.user.id, match)
    conn = log_in_user(build_conn(), actor.user) |> put_req_header("origin", origin())

    assert conn
           |> post("/juegos/incidencias", Map.put(report(token), "message", "secret"))
           |> response(400)

    assert conn
           |> post("/juegos/incidencias", Map.put(report(token), "duration_ms", -1))
           |> response(400)

    results =
      for _ <- 1..31,
          do: conn |> post("/juegos/incidencias", report(token)) |> Map.fetch!(:status)

    assert 429 in results
    refute Enum.any?(results, &(&1 >= 500))
    oversized = String.duplicate("x", 4097)

    assert conn
           |> put_req_header("content-type", "application/json")
           |> post("/juegos/incidencias", oversized)
           |> response(413)
  end

  test "reporting retains normal CSRF protection", %{actors: [actor | _], match: match} do
    %{token: token} = Diagnostics.browser_context(actor.user.id, match)

    conn =
      log_in_user(build_conn(), actor.user)
      |> put_private(:plug_skip_csrf_protection, false)
      |> put_req_header("origin", origin())

    assert_error_sent 403, fn -> post(conn, "/juegos/incidencias", report(token)) end
  end

  test "malformed JSON, unsupported media and missing origin fail before report ingestion", %{
    actors: [actor | _],
    match: match
  } do
    %{token: token} = Diagnostics.browser_context(actor.user.id, match)
    conn = log_in_user(build_conn(), actor.user)

    assert conn
           |> put_req_header("content-type", "application/json")
           |> post("/juegos/incidencias", "{")
           |> response(400)

    assert conn
           |> put_req_header("content-type", "text/plain")
           |> post("/juegos/incidencias", "private")
           |> response(415)

    assert conn |> post("/juegos/incidencias", report(token)) |> response(403)

    unsupported =
      Phoenix.Token.sign(@endpoint, "game-diagnostic-v1", %{
        user_id: actor.user.id,
        mode: "other",
        run_id: Diagnostics.id()
      })

    assert conn
           |> put_req_header("origin", origin())
           |> post("/juegos/incidencias", report(unsupported))
           |> response(404)

    assert conn
           |> put_req_header("origin", origin())
           |> post("/juegos/incidencias", Map.put(report(token), "socket_id", Diagnostics.id()))
           |> response(202)
  end

  test "practice context is user-bound and remains a client observation without a match or financial result",
       %{actors: [actor | _]} do
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    on_exit(fn -> Application.delete_env(:juegamuchachon, :snake_preview_enabled) end)
    {:ok, profile} = Juegamuchachon.Practice.snake_profile()
    %{token: token, run_id: run_id} = Diagnostics.practice_context(actor.user.id, profile)
    conn = log_in_user(build_conn(), actor.user) |> put_req_header("origin", origin())
    assert conn |> post("/juegos/incidencias", report(token, "worker_failed")) |> response(202)
    assert {:ok, events} = Diagnostics.Journal.export(run_id: run_id)
    event = Enum.find(events, &(&1["phase"] == "worker_failed"))
    assert event["mode"] == "practice"
    assert event["trust"] == "client_observation"
    refute Map.has_key?(event, "match_id")
  end

  test "revoked account proof is rechecked before a report is accepted", %{
    actors: [actor | _],
    match: match
  } do
    %{token: token} = Diagnostics.browser_context(actor.user.id, match)
    conn = log_in_user(build_conn(), actor.user) |> put_req_header("origin", origin())
    Accounts.delete_user_session_token(Plug.Conn.get_session(conn, :user_token))
    assert conn |> post("/juegos/incidencias", report(token)) |> response(401)
  end

  test "channel correlation marks queueing honestly and malformed metadata cannot block valid gameplay",
       %{actors: [actor | _], match: match} do
    %{token: token, run_id: run_id} = Diagnostics.browser_context(actor.user.id, match)

    {:ok, socket} =
      Phoenix.ChannelTest.connect(JuegamuchachonWeb.GameSocket, %{},
        connect_info: %{session: %{"user_token" => actor.token}}
      )

    assert {:ok, state, channel} =
             subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id, %{
               "diagnostic" => %{"context" => token, "connection_id" => Diagnostics.id()}
             })

    assert is_binary(state["diagnostic"]["socket_id"])

    assert_reply Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"}),
                 :ok,
                 %{"seq" => 1}

    assert {:ok, events} = Diagnostics.Journal.export()
    stages = for event <- events, event["run_id"] == run_id, do: event["phase"]
    assert "authorized" in stages
    assert "subscribe_start" in stages
    assert "subscribed" in stages
    assert "reply_queued" in stages
    refute "reply_received" in stages

    assert {:ok, _, _} =
             subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id, %{
               "diagnostic" => %{"context" => "bad", "connection_id" => "bad"}
             })

    assert :error =
             Phoenix.ChannelTest.connect(JuegamuchachonWeb.GameSocket, %{"diagnostic" => "bad"},
               connect_info: %{session: %{"user_token" => actor.token}}
             )

    assert {:error, :unauthorized} = Games.authorize(actor.identity, Ecto.UUID.generate())
  end

  test "recording failure leaves authentication, authoritative input and one-time settlement intact",
       %{actors: [actor | _], match: match} do
    directory = :sys.get_state(Diagnostics.Journal).store.directory
    File.chmod!(directory, 0o500)

    try do
      {:ok, socket} =
        Phoenix.ChannelTest.connect(JuegamuchachonWeb.GameSocket, %{},
          connect_info: %{session: %{"user_token" => actor.token}}
        )

      assert {:ok, %{"status" => "running"}, channel} =
               subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

      assert_reply Phoenix.ChannelTest.push(channel, "input", %{"seq" => 1, "action" => "right"}),
                   :ok,
                   %{"seq" => 1}

      Juegamuchachon.GameFixtures.Clock.advance(10_000)

      assert {:ok, %{"status" => "pending_settlement"}} =
               Juegamuchachon.GameRuntime.advance(match.id)

      assert {:ok, settled} = Juegamuchachon.Settlements.settle(match.id)
      assert {:ok, ^settled} = Juegamuchachon.Settlements.settle(match.id)
      assert {:ok, []} = Diagnostics.Journal.export()
    after
      File.chmod!(directory, 0o700)
    end
  end

  test "an authenticated foreign roster rejection records its fixed authorization stage", %{
    match: match
  } do
    outsider = user_fixture()
    token = Accounts.generate_user_session_token(outsider)

    {:ok, socket} =
      Phoenix.ChannelTest.connect(JuegamuchachonWeb.GameSocket, %{},
        connect_info: %{session: %{"user_token" => token}}
      )

    assert {:error, %{reason: "unauthorized"}} =
             subscribe_and_join(socket, JuegamuchachonWeb.GameChannel, "game:" <> match.id)

    assert {:ok, events} = Diagnostics.Journal.export(match_id: match.id)
    rejection = Enum.find(events, &(&1["phase"] == "authorization_rejected"))
    assert rejection["source"] == "server"
    assert rejection["reason"] == "rejected"
    refute Jason.encode!(events) =~ outsider.email
  end

  defp report(token, phase \\ "first_draw"),
    do: %{
      "context" => token,
      "phase" => phase,
      "connection_id" => Diagnostics.id(),
      "duration_ms" => 23
    }

  defp origin, do: "http://127.0.0.1:#{JuegamuchachonWeb.Endpoint.config(:http)[:port]}"
end
