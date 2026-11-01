defmodule Juegamuchachon.Games.Adapter do
  @moduledoc "Server-only finite adapter. Contract selection is a fixed whitelist."
  @callback init([integer()], map(), integer()) :: map()
  @callback input(map(), integer(), String.t(), integer()) :: map()
  @callback tick(map(), integer()) :: map()
  @callback snapshot(map()) :: map()
  @callback outcome(map()) :: map()
end
