defmodule Juegamuchachon.Games.Adapter do
  @moduledoc "Server-only finite adapter. Contract selection is a fixed whitelist."
  @callback init([integer()], map(), integer()) :: map()
  @callback validate_input(term()) :: {:ok, term()} | {:error, :invalid_input}
  @callback input(map(), integer(), term(), integer()) :: map()
  @callback tick(map(), integer()) :: map()
  @callback finished?(map()) :: boolean()
  @callback snapshot(map()) :: map()
  @callback outcome(map()) :: map()
end
