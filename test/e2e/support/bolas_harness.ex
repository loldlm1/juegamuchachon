defmodule Juegamuchachon.BolasBrowserHarness.Clock do
  @behaviour Juegamuchachon.GameRuntime.Clock
  def monotonic_ms do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec117_i127"

    offset =
      System.fetch_env!("E2E_BOLAS_CLOCK_FILE")
      |> File.read!()
      |> String.trim()
      |> String.to_integer()

    true = offset in 0..180_000
    System.monotonic_time(:millisecond) + offset
  end
end
