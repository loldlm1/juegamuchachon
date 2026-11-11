defmodule Juegamuchachon.GameRuntimeStatusTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.GameRuntime.Session

  defmodule Probe do
    use GenServer
    def init(state), do: {:ok, state}
    def handle_call({:crash, reason}, _from, state), do: {:stop, reason, state}
    def handle_call(message, _from, state), do: {:reply, message, state}
    def format_status(status), do: Session.format_status(status)
  end

  defp state do
    %{
      match: %{id: "safe-match-id", status: "running"},
      adapter: Juegamuchachon.Games.Rebulu,
      simulation: %{board: "synthetic-private-board", key: "synthetic-private-key"},
      seq: %{7 => 1, 8 => 0},
      subscribers: %{self() => {7, make_ref()}},
      terminal: nil
    }
  end

  test "OTP diagnostic fields cannot report a queued identity, private input or failure payload" do
    input =
      {:input, %{user_id: 7, token: "synthetic-session-token"},
       %{"board" => "synthetic-private-input"}}

    status = %{
      state: state(),
      message: {:"$gen_call", {self(), make_ref()}, input},
      reason: {:badmatch, input},
      log: [{:in, input}, {:out, "synthetic-private-board", self(), state()}],
      future_otp_field: "synthetic-session-token"
    }

    formatted = Session.format_status(status)
    assert Enum.sort(Map.keys(formatted)) == Enum.sort(Map.keys(status))

    for marker <-
          ~w(synthetic-session-token synthetic-private-input synthetic-private-board synthetic-private-key) do
      refute inspect(formatted, limit: :infinity) =~ marker
    end

    assert formatted.state == %{
             match_id: "safe-match-id",
             adapter: Juegamuchachon.Games.Rebulu,
             participants: 2,
             connections: 1,
             terminal?: false
           }

    assert formatted.log == []
  end

  test "a partial OTP diagnostic retains exactly its supplied keys" do
    status = %{message: {:input, "synthetic-session-token"}, log: []}
    assert Session.format_status(status) == %{message: :redacted, log: []}
  end

  test "actual OTP system status removes debug history and preserves useful aggregate context" do
    {:ok, pid} = GenServer.start(Probe, state())

    try do
      :ok = :sys.log(pid, true)

      assert GenServer.call(pid, {:input, "synthetic-session-token"}) ==
               {:input, "synthetic-session-token"}

      {:status, ^pid, {:module, :gen_server}, [_dictionary, _status, _parent, _debug, reported]} =
        :sys.get_status(pid)

      # OTP also returns privileged sys debugger internals outside the callback.
      # This callback controls the reported module status and logger fields.
      formatted = inspect(reported, limit: :infinity)
      assert formatted =~ "safe-match-id"

      for marker <- ~w(synthetic-session-token synthetic-private-board synthetic-private-key) do
        refute formatted =~ marker
      end
    after
      GenServer.stop(pid)
    end
  end

  test "actual abnormal OTP report redacts its input, failure and debug log" do
    log =
      ExUnit.CaptureLog.capture_log(fn ->
        {:ok, pid} = GenServer.start(Probe, state())
        monitor = Process.monitor(pid)
        :ok = :sys.log(pid, true)
        input = {:input, %{token: "synthetic-session-token"}, "synthetic-private-input"}
        catch_exit(GenServer.call(pid, {:crash, input}))
        assert_receive {:DOWN, ^monitor, :process, ^pid, ^input}
      end)

    assert log =~ "redacted"

    for marker <-
          ~w(synthetic-session-token synthetic-private-input synthetic-private-board synthetic-private-key) do
      refute log =~ marker
    end
  end
end
