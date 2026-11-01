defmodule Juegamuchachon.Clock do
  @moduledoc "Server time boundary, replaceable by a controlled clock in isolated tests."
  @callback utc_now() :: DateTime.t()

  def utc_now do
    Application.get_env(:juegamuchachon, :clock, Juegamuchachon.Clock.System).utc_now()
  end
end

defmodule Juegamuchachon.Clock.System do
  @behaviour Juegamuchachon.Clock
  @impl true
  def utc_now, do: DateTime.utc_now(:second)
end
