defmodule Juegamuchachon.Payments.Mock do
  @moduledoc "No network, bank data or real funds. Repeated requests have the same identity."
  @behaviour Juegamuchachon.Payments.Adapter
  @impl true
  def submit(operation), do: {:ok, operation.id}
end
