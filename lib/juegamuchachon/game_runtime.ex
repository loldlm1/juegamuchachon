defmodule Juegamuchachon.GameRuntime do
  @moduledoc "Opt-in authoritative runtime for allowlisted games. Clients never create or resume a Partida."
  alias Juegamuchachon.{Games, GameRuntime}

  def enabled?,
    do:
      Games.Integration.enabled?() and
        Application.get_env(:juegamuchachon, :game_runtime_enabled, false)

  def boot_id, do: if(enabled?(), do: :persistent_term.get({__MODULE__, :boot}, nil))

  def birth(room) do
    with boot when not is_nil(boot) <- boot_id(),
         true <- Games.Integration.enabled?(room),
         {:ok, contract} <- Games.Contracts.freeze(room) do
      %{runtime_boot_id: boot, contract: contract}
    else
      _ -> %{}
    end
  end

  def launch(id) do
    if enabled?() do
      case GenServer.call(GameRuntime.Manager, {:launch, id}) do
        :ok ->
          :ok

        error ->
          failed_launch(id)
          error
      end
    else
      :ok
    end
  catch
    :exit, _ ->
      failed_launch(id)
      {:error, :unavailable}
  end

  defp failed_launch(id) do
    Games.unclaimed_interrupted(id)
    Juegamuchachon.Recovery.Worker.wake()
  rescue
    _ ->
      if pid = Process.whereis(GameRuntime.Manager), do: send(pid, {:retry_unclaimed, id})
      :pending
  end

  def pid(id) do
    case Registry.lookup(GameRuntime.Registry, id) do
      [{pid, _}] -> pid
      _ -> nil
    end
  rescue
    ArgumentError -> nil
  end

  def view(identity, id) do
    with {:ok, match} <- Games.authorize(identity, id) do
      case {match.status, pid(id)} do
        {"running", pid} when is_pid(pid) ->
          runtime_read(identity, id, pid, {:snapshot, identity.user_id})

        {"running", nil} ->
          terminal_read(identity, id, {:ok, %{"status" => "interrupted"}})

        _ ->
          saved_view(match, identity)
      end
    end
  end

  # A finite tick can save its outcome and stop while an authorized read waits
  # behind it. Reauthorize once and read the durable decision; never relaunch or
  # reinterpret a still-running match as a valid outcome.
  defp runtime_read(identity, id, pid, message) do
    case call(pid, message) do
      {:error, :unavailable} ->
        terminal_read(identity, id)

      reply ->
        # A request can wait behind work while the account/session is revoked.
        # Recheck immediately before returning an owned board or accepted reply.
        with {:ok, _} <- Games.authorize(identity, id), do: reply
    end
  end

  defp terminal_read(identity, id, running_reply \\ {:error, :unavailable}) do
    with {:ok, match} <- Games.authorize(identity, id),
         true <- match.status != "running" do
      saved_view(match, identity)
    else
      false -> running_reply
      error -> error
    end
  end

  # Rebulú's public game transport never contains saved IDs or financial
  # receipts. The independently authorized result page owns those details.
  defp saved_view(%{contract: %{"adapter" => adapter}} = match, identity)
       when adapter in ["rebulu-authoritative-v1", "bolas-authoritative-v1"] do
    result =
      if match.status in ["pending_settlement", "settled"] do
        names = Games.public_roster(match.id)

        case Games.Rebulu.Standings.saved(match.contract, names, match.outcome) do
          {:ok, prepared} ->
            {:ok,
             %{
               "status" => match.status,
               "completed" => true,
               "elapsed_ms" => 180_000,
               "duration_ms" => 180_000,
               "standings" => Games.Rebulu.Standings.personalize(prepared, identity.user_id)
             }}

          _ ->
            {:ok, %{"status" => match.status, "completed" => false}}
        end
      else
        {:ok, %{"status" => if(match.status == "refunded", do: "refunded", else: "interrupted")}}
      end

    with {:ok, _} <- Games.authorize(identity, match.id), do: result
  end

  defp saved_view(%{status: "pending_settlement"} = match, _identity),
    do: {:ok, %{"status" => "pending_settlement", "outcome" => match.outcome}}

  defp saved_view(%{status: "settled"} = match, identity),
    do:
      {:ok,
       %{
         "status" => "settled",
         "outcome" => match.outcome,
         "receipt" => Juegamuchachon.Settlements.owner_receipt(match, identity.user_id)
       }}

  defp saved_view(%{status: "refunded"} = match, identity),
    do:
      {:ok,
       %{
         "status" => "refunded",
         "receipt" => Juegamuchachon.Settlements.owner_receipt(match, identity.user_id)
       }}

  defp saved_view(_match, _identity), do: {:ok, %{"status" => "interrupted"}}

  def subscribe(identity, id, owner, diagnostic \\ nil) do
    started = System.monotonic_time(:millisecond)
    Juegamuchachon.Diagnostics.record(diagnostic, "authorize_start")

    with {:ok, match} <- Games.authorize(identity, id),
         _ <-
           Juegamuchachon.Diagnostics.record(
             Juegamuchachon.Diagnostics.match_context(match, diagnostic && diagnostic[:run_id])
             |> Map.merge(Map.take(diagnostic || %{}, [:connection_id, :socket_id])),
             "authorized",
             %{duration_ms: max(System.monotonic_time(:millisecond) - started, 0)}
           ),
         "running" <- match.status,
         pid when is_pid(pid) <- pid(id) do
      context =
        Juegamuchachon.Diagnostics.match_context(match, diagnostic && diagnostic[:run_id])
        |> Map.merge(Map.take(diagnostic || %{}, [:connection_id, :socket_id]))

      Juegamuchachon.Diagnostics.record(context, "subscribe_start")
      call_started = System.monotonic_time(:millisecond)
      result = runtime_read(identity, id, pid, {:subscribe, identity.user_id, owner})
      phase = if match?({:ok, _}, result), do: "subscribed", else: "subscribe_failed"

      Juegamuchachon.Diagnostics.record(context, phase, %{
        duration_ms: max(System.monotonic_time(:millisecond) - call_started, 0)
      })

      case result do
        {:ok, state} when not is_nil(diagnostic) ->
          {:ok,
           Map.put(
             state,
             "diagnostic",
             Map.new(context, fn {key, value} -> {Atom.to_string(key), value} end)
           )}

        _ ->
          result
      end
    else
      "pending_settlement" ->
        view(identity, id)

      {:error, _} = error ->
        Juegamuchachon.Diagnostics.record(diagnostic, "authorization_rejected", %{
          reason: "rejected"
        })

        error

      _ ->
        view(identity, id)
    end
  end

  def input(identity, id, attrs) do
    with {:ok, %{status: "running"}} <- Games.authorize(identity, id),
         pid when is_pid(pid) <- pid(id) do
      case call(pid, {:input, identity, attrs}) do
        {:ok, _} = reply ->
          with {:ok, _} <- Games.authorize(identity, id), do: reply

        error ->
          # Preserve legacy finite-close errors. The Channel separately reads
          # a fresh authorized terminal result; an error contains no own board.
          error
      end
    else
      _ -> {:error, :unauthorized}
    end
  end

  @doc false
  def advance(id) do
    case pid(id) do
      nil -> {:error, :unavailable}
      pid -> call(pid, :advance)
    end
  end

  defp call(pid, message) do
    GenServer.call(pid, message)
  catch
    :exit, _ -> {:error, :unavailable}
  end
end
