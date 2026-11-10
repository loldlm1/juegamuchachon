defmodule Juegamuchachon.RebuluBrowserHarness.Clock do
  @behaviour Juegamuchachon.GameRuntime.Clock
  def monotonic_ms do
    offset =
      System.fetch_env!("E2E_REBULU_CLOCK_FILE")
      |> File.read!()
      |> String.trim()
      |> String.to_integer()

    true = offset in 0..180_000
    System.monotonic_time(:millisecond) + offset
  end
end
