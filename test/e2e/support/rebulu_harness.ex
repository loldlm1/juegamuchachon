defmodule Juegamuchachon.RebuluBrowserHarness.Clock do
  @behaviour Juegamuchachon.GameRuntime.Clock
  # T07's explicit historical clock pairs domain timestamps with accelerated
  # elapsed time. At the controlled end, domain UTC is near actual database UTC.
  # Other Rebulú harnesses retain their original real domain clock.
  def utc_now do
    true = System.get_env("E2E_REBULU_DOMAIN_CLOCK") == "1"
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec117_i124"

    DateTime.add(DateTime.utc_now(:second), offset() - 180_000, :millisecond)
    |> DateTime.truncate(:second)
  end

  def monotonic_ms, do: System.monotonic_time(:millisecond) + offset()

  defp offset do
    offset =
      System.fetch_env!("E2E_REBULU_CLOCK_FILE")
      |> File.read!()
      |> String.trim()
      |> String.to_integer()

    true = offset in 0..180_000
    offset
  end
end
