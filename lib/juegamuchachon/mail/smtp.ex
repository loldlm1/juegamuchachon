defmodule Juegamuchachon.Mail.SMTP do
  @moduledoc false
  use Swoosh.Adapter, required_deps: [gen_smtp: :gen_smtp_client]

  alias Juegamuchachon.Mail.Configuration
  require Logger

  @max_timeout 10_000

  def deliver(email, config) do
    if recipients_allowed?(email, config) do
      config
      |> deliver_bounded(email)
      |> report_failure()
    else
      {:error, :recipient_not_allowed}
    end
  end

  defp recipients_allowed?(email, config) do
    recipients = Enum.map(email.to ++ email.cc ++ email.bcc, fn {_, address} -> address end)

    recipients != [] and Enum.all?(recipients, &Configuration.real_recipient?/1) and
      case config[:environment] do
        :production ->
          true

        :staging ->
          is_list(config[:recipient_allowlist]) and
            Enum.all?(recipients, &(String.downcase(&1) in config[:recipient_allowlist]))

        _ ->
          false
      end
  end

  defp deliver_bounded(config, email) do
    timeout =
      case config[:delivery_timeout] do
        value when is_integer(value) and value > 0 -> min(value, @max_timeout)
        _ -> @max_timeout
      end

    timeout =
      case config[:delivery_deadline] do
        deadline when is_integer(deadline) ->
          min(timeout, max(deadline - System.monotonic_time(:millisecond), 0))

        _ ->
          timeout
      end

    if timeout > 0,
      do: start_worker(config, email, timeout),
      else: {:error, :delivery_timeout}
  end

  defp start_worker(config, email, timeout) do
    cleanup_timeout = min(div(timeout, 10), 100)
    send_timeout = max(timeout - cleanup_timeout, 1)

    # Reply aliases discard results arriving after timeout. The SMTP socket is
    # owned by this worker and closes when it is killed, including stalled reads
    # whose gen_smtp timeout is otherwise twenty minutes.
    reply = :erlang.alias()
    tag = make_ref()

    {pid, monitor} =
      spawn_monitor(fn ->
        Process.flag(:sensitive, true)
        # The independent timer also expires a worker if its HTTP/LiveView
        # caller disconnects while gen_smtp is blocked.
        {:ok, timer} = :timer.kill_after(send_timeout, self())

        try do
          result = send_safely(email, config)
          send(reply, {tag, result})
        after
          :timer.cancel(timer)
        end
      end)

    try do
      receive do
        {^tag, result} -> result
        {:DOWN, ^monitor, :process, ^pid, :killed} -> {:error, :delivery_timeout}
        {:DOWN, ^monitor, :process, ^pid, _reason} -> {:error, :delivery_failed}
      after
        send_timeout ->
          Process.exit(pid, :kill)

          receive do
            {:DOWN, ^monitor, :process, ^pid, _reason} -> :ok
          after
            cleanup_timeout -> :ok
          end

          {:error, :delivery_timeout}
      end
    after
      :erlang.unalias(reply)
      Process.demonitor(monitor, [:flush])

      receive do
        {^tag, _result} -> :ok
      after
        0 -> :ok
      end
    end
  end

  defp send_safely(email, config) do
    try do
      adapter = Keyword.get(config, :smtp_adapter, Swoosh.Adapters.SMTP)

      # This private module override is for local contract tests only; no runtime
      # environment input can choose an SMTP host, adapter or deadline.
      smtp_config =
        Keyword.drop(config, [
          :adapter,
          :environment,
          :recipient_allowlist,
          :delivery_timeout,
          :delivery_deadline,
          :smtp_adapter
        ])

      case adapter.deliver(email, smtp_config) do
        {:ok, _untrusted_receipt} -> {:ok, %{}}
        _ -> {:error, :delivery_failed}
      end
    rescue
      _ -> {:error, :delivery_failed}
    catch
      _, _ -> {:error, :delivery_failed}
    end
  end

  defp report_failure({:error, _} = result) do
    # Never log the email, token URL, credentials, peer response or exception.
    Logger.warning("Transactional email delivery failed")
    result
  end

  defp report_failure(result), do: result
end
