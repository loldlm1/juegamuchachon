defmodule Juegamuchachon.Payments.Adapter do
  @moduledoc "Constrained simulation boundary. A pending result never releases a hold."
  @callback submit(struct()) ::
              {:ok, String.t()} | {:pending, String.t()} | {:error, :definitive_failure}
  @callback reconcile(struct()) ::
              {:ok, String.t()} | {:pending, String.t()} | {:error, :definitive_failure}
end
