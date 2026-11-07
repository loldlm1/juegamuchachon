defmodule Juegamuchachon.Benchmarks.ProducerChannelTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest, except: [assert_reply: 3]
  import Phoenix.ChannelTest, except: [connect: 2, connect: 3, push: 3]
  import Juegamuchachon.AccountsFixtures
  import Juegamuchachon.ProducerCaptureFixtures
  alias Juegamuchachon.{Accounts, GameFixtures, GameRuntime, Games, Repo, Rooms}
  alias Juegamuchachon.Benchmarks.{Collector, ProducerCapture}
  alias JuegamuchachonWeb.{GameChannel, GameSocket}
  @endpoint JuegamuchachonWeb.Endpoint

  setup %{conn: conn} do
    capture_environment()
    old = Application.fetch_env(:juegamuchachon, :snake_preview_enabled)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)

    on_exit(fn ->
      ProducerCapture.shutdown(ProducerCapture.handle())

      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :snake_preview_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :snake_preview_enabled)
      end
    end)

    GameFixtures.runtime_setup()

    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()

        Rooms.GameSettings.ensure!("snake-primitive", gate)
        |> Ecto.Changeset.change(max_players: 2)
        |> Repo.update()
      end)

    {:ok, room} = Rooms.open_game_room("snake-primitive")

    players =
      for _ <- 1..2 do
        user = user_fixture()
        conn = log_in_user(conn, user)

        post(conn, "/saldo/recargas", %{
          "recharge" => %{"operation_id" => Ecto.UUID.generate(), "amount" => "200"}
        })

        assert post(conn, "/salas/#{room.id}/entrar", %{
                 "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
               })
               |> redirected_to() == "/salas/#{room.id}"

        %{user: user, conn: conn}
      end

    f = prepare_capture(Enum.map(players, & &1.user.id), room.id)

    collector =
      start_supervised!(
        {Collector, name: nil, export: false, run_id: f.run, producer_capture: f.config}
      )

    for player <- players, do: assert({:ok, _, _} = live(player.conn, "/salas/#{room.id}"))
    match = Repo.get_by!(Rooms.Match, room_id: room.id)
    [first | _] = players

    {:ok, socket} =
      Phoenix.ChannelTest.connect(GameSocket, %{},
        connect_info: %{session: %{"user_token" => get_session(first.conn, :user_token)}}
      )

    {:ok, %{"status" => "running"}, channel} =
      subscribe_and_join(socket, GameChannel, "game:" <> match.id)

    {:ok, identity} = Games.authenticate(get_session(first.conn, :user_token))
    {:ok, state} = GameRuntime.view(identity, match.id)

    %{
      match: match,
      players: players,
      channel: channel,
      state: state,
      collector: collector,
      capture: ProducerCapture.handle()
    }
  end

  test "enabled direct delivery preserves one fresh query and exact authorized payload", c do
    owner = self()
    handler = {__MODULE__, make_ref()}

    :telemetry.attach(
      handler,
      [:juegamuchachon, :repo, :query],
      fn _, _, _, pid ->
        if self() == pid, do: send(owner, :query)
      end,
      c.channel.channel_pid
    )

    on_exit(fn -> :telemetry.detach(handler) end)
    send(c.channel.channel_pid, {:game_state, c.state, System.monotonic_time()})
    assert_push "state", state
    assert state == c.state
    :sys.get_state(c.channel.channel_pid)
    assert_receive :query
    refute_receive :query, 10
    rows = rows(c.capture)
    assert Enum.any?(rows, fn {kind, slot, flags} -> kind == 3 and slot == 1 and flags == 1 end)
    assert Enum.any?(rows, fn {kind, slot, _} -> kind == 4 and slot == 1 end)
  end

  test "real input ACKs and legacy counters remain unchanged without state-origin allocation",
       c do
    before = Collector.snapshot(c.collector)
    markers = Enum.count(rows(c.capture), fn {kind, _, _} -> kind == 5 end)
    input = %{"seq" => 1, "angle" => 0.0, "boost" => false}
    ref = Phoenix.ChannelTest.push(c.channel, "input", input)
    assert_reply ref, :ok, %{"seq" => 1}
    assert Enum.count(rows(c.capture), fn {kind, _, _} -> kind == 5 end) == markers
    accepted = Collector.snapshot(c.collector)
    assert accepted.counters.accepted_inputs == before.counters.accepted_inputs + 1

    assert accepted.histograms.session_input_us.count ==
             before.histograms.session_input_us.count + 1

    assert accepted.histograms.input_step_us.count == before.histograms.input_step_us.count + 1

    ref = Phoenix.ChannelTest.push(c.channel, "input", input)
    assert_reply ref, :error, %{reason: "sequence"}

    assert Collector.snapshot(c.collector).counters.rejected_inputs ==
             before.counters.rejected_inputs + 1

    assert Enum.count(rows(c.capture), fn {kind, _, _} -> kind == 5 end) == markers

    ref = Phoenix.ChannelTest.push(c.channel, "snapshot", %{})
    assert_reply ref, :ok, %{"status" => "running"}

    assert Enum.count(rows(c.capture), fn {kind, _, flags} -> kind == 5 and flags == 1 end) ==
             markers + 1

    assert map_size(accepted.histograms) == 25
    assert map_size(accepted.counters) == 10
  end

  test "revocation still stops delivery and never pushes stale state", c do
    [first | _] = c.players
    Accounts.delete_user_session_token(get_session(first.conn, :user_token))
    monitor = Process.monitor(c.channel.channel_pid)
    send(c.channel.channel_pid, {:game_state, c.state, System.monotonic_time()})
    assert_receive {:DOWN, ^monitor, :process, _, _}
    refute_push "state", _

    assert Enum.any?(rows(c.capture), fn {kind, _, flags} ->
             kind == 3 and Bitwise.band(flags, 8) == 8
           end)
  end

  test "a foreign session cannot reuse a selected role", c do
    [_, second] = c.players
    {:ok, other} = Games.authenticate(get_session(second.conn, :user_token))

    socket = %{
      c.channel
      | assigns: put_in(c.channel.assigns, [:identity, :session_id], other.session_id)
    }

    assert {:stop, :normal, _} =
             GameChannel.handle_info({:game_state, c.state, System.monotonic_time()}, socket)

    refute_push "state", _
  end

  test "capture exceptions remain isolated and disabled handles do no packing", c do
    :ets.delete(c.capture.scope)
    send(c.channel.channel_pid, {:game_state, c.state, System.monotonic_time()})
    assert_push "state", state
    assert state == c.state
    ProducerCapture.shutdown(c.capture)
    parent = self()
    :erlang.trace_pattern({ProducerCapture, :record, 7}, true, [:local])
    :erlang.trace(c.channel.channel_pid, true, [:call, {:tracer, parent}])
    on_exit(fn -> :erlang.trace_pattern({ProducerCapture, :record, 7}, false, [:local]) end)
    send(c.channel.channel_pid, {:game_state, c.state, System.monotonic_time()})
    assert_push "state", ^state
    :sys.get_state(c.channel.channel_pid)
    refute_receive {:trace, _, :call, {ProducerCapture, :record, _}}, 10
  end

  test "default-off Session and Channel retain every native clock read from frozen source", c do
    ProducerCapture.shutdown(c.capture)
    frozen = "4586e36a4ef6852eae0d994443669f18c11010bf"

    for {path, original, replacement} <- [
          {"lib/juegamuchachon_web/channels/game_channel.ex", GameChannel,
           __MODULE__.FrozenChannel},
          {"lib/juegamuchachon/game_runtime/session.ex", Juegamuchachon.GameRuntime.Session,
           __MODULE__.FrozenSession}
        ] do
      assert {source, 0} = System.cmd("git", ["show", "#{frozen}:#{path}"])

      source =
        String.replace(
          source,
          "defmodule #{inspect(original)} do",
          "defmodule #{inspect(replacement)} do",
          global: false
        )

      Code.compile_string(source, "frozen-clock-comparison.ex")

      on_exit(fn ->
        :code.purge(replacement)
        :code.delete(replacement)
      end)
    end

    for arity <- 0..1,
        do: :erlang.trace_pattern({:erlang, :monotonic_time, arity}, true, [])

    on_exit(fn ->
      for arity <- 0..1,
          do: :erlang.trace_pattern({:erlang, :monotonic_time, arity}, false, [])
    end)

    sent_at = System.monotonic_time()

    {_, baseline_channel} =
      clock_reads(fn ->
        apply(__MODULE__.FrozenChannel, :handle_info, [{:game_state, c.state, sent_at}, c.channel])
      end)

    assert_push "state", expected

    {_, current_channel} =
      clock_reads(fn -> GameChannel.handle_info({:game_state, c.state, sent_at}, c.channel) end)

    assert_push "state", ^expected
    assert current_channel == baseline_channel
    assert elem(current_channel, 0) > 0

    [{pid, _}] = Registry.lookup(GameRuntime.Registry, c.match.id)
    state = :sys.get_state(pid)
    [first | _] = c.players
    owner = self()

    relay =
      spawn(fn ->
        for _ <- 1..2 do
          receive do
            {:game_state, payload, _} -> send(owner, {:clock_state, payload})
          end
        end
      end)

    on_exit(fn -> Process.exit(relay, :kill) end)
    state = %{state | subscribers: %{relay => {first.user.id, make_ref()}}}
    GameFixtures.Clock.advance(state.match.contract["snapshot_ms"])

    {_, baseline_session} =
      clock_reads(fn -> apply(__MODULE__.FrozenSession, :handle_info, [:tick, state]) end)

    payload =
      receive do
        {:clock_state, value} -> value
      after
        100 -> nil
      end

    assert is_map(payload)

    {_, current_session} =
      clock_reads(fn -> Juegamuchachon.GameRuntime.Session.handle_info(:tick, state) end)

    same_payload =
      receive do
        {:clock_state, value} -> value == payload
      after
        100 -> false
      end

    assert same_payload
    assert current_session == baseline_session
    assert elem(current_session, 0) > 0
  end

  defp clock_reads(fun) do
    owner = self()
    tracer = spawn(fn -> clock_messages(owner, {0, 0}) end)
    :erlang.trace(owner, true, [:call, {:tracer, tracer}])

    try do
      result = fun.()
      :erlang.trace(owner, false, [:call])
      delivered = :erlang.trace_delivered(owner)
      assert_receive {:trace_delivered, ^owner, ^delivered}
      send(tracer, :count)
      assert_receive {:native_clock_count, counts}
      {result, counts}
    after
      :erlang.trace(owner, false, [:call])
      Process.exit(tracer, :kill)
    end
  end

  defp clock_messages(owner, {zero, one}) do
    receive do
      {:trace, ^owner, :call, {:erlang, :monotonic_time, []}} ->
        clock_messages(owner, {zero + 1, one})

      {:trace, ^owner, :call, {:erlang, :monotonic_time, [_]}} ->
        clock_messages(owner, {zero, one + 1})

      :count ->
        send(owner, {:native_clock_count, {zero, one}})
    end
  end

  defp rows(h) do
    n = :atomics.get(h.control, 5)

    for row <- 1..n, n > 0 do
      w0 = :atomics.get(h.rows, (row - 1) * 3 + 1)

      {Bitwise.band(w0, 15), Bitwise.band(Bitwise.bsr(w0, 4), 3),
       Bitwise.band(Bitwise.bsr(w0, 6), 63)}
    end
  end
end
