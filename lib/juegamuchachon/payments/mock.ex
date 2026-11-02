defmodule Juegamuchachon.Payments.Mock do
  @moduledoc "No network, bank data or real funds. Repeated requests have the same identity."
  @behaviour Juegamuchachon.Payments.Adapter
  @impl true
  def submit(operation), do: reply(operation)
  @impl true
  def reconcile(operation), do: reply(operation)

  defp reply(op) do
    alias Juegamuchachon.Payments.{MockTransfer, MockControl}

    case Juegamuchachon.Repo.get(MockTransfer, op.id) do
      nil ->
        {:ok, op.id}

      receipt ->
        eligible =
          MockControl.enabled?() and
            {receipt.user_id, receipt.kind, receipt.amount_minor, receipt.currency} ==
              {op.user_id, op.kind, op.amount_minor, op.currency}

        if eligible do
          case receipt.outcome do
            "completed" -> {:ok, op.id}
            "failed" -> {:error, :definitive_failure}
            _ -> {:pending, op.id}
          end
        else
          # A fixture receipt never becomes ordinary default success when an
          # environment flag changes or the caller/payload does not match it.
          {:pending, op.id}
        end
    end
  end
end
