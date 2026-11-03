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
          call(pid, :snapshot)

        {"pending_settlement", _} ->
          {:ok, %{"status" => "pending_settlement", "outcome" => match.outcome}}

        {"settled", _} ->
          {:ok,
           %{
             "status" => "settled",
             "outcome" => match.outcome,
             "receipt" => Juegamuchachon.Settlements.owner_receipt(match, identity.user_id)
           }}

        {"refunded", _} ->
          {:ok,
           %{
             "status" => "refunded",
             "receipt" => Juegamuchachon.Settlements.owner_receipt(match, identity.user_id)
           }}

        _ ->
          {:ok, %{"status" => "interrupted"}}
      end
    end
  end

  def subscribe(identity, id, owner) do
    with {:ok, match} <- Games.authorize(identity, id),
         "running" <- match.status,
         pid when is_pid(pid) <- pid(id) do
      call(pid, {:subscribe, identity.user_id, owner})
    else
      "pending_settlement" -> view(identity, id)
      {:error, _} = error -> error
      _ -> view(identity, id)
    end
  end

  def input(identity, id, attrs) do
    with {:ok, %{status: "running"}} <- Games.authorize(identity, id),
         pid when is_pid(pid) <- pid(id) do
      call(pid, {:input, identity.user_id, attrs})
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
