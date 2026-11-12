defmodule Juegamuchachon.BolasBrowserHarness.Clock do
  @behaviour Juegamuchachon.GameRuntime.Clock

  # Paired historical time is selected only by T11's isolated combined harness.
  # Its controlled finish stays no later than ordinary database UTC.
  def utc_now do
    true = System.get_env("E2E_BOLAS_DOMAIN_CLOCK") == "1"

    true =
      System.fetch_env!("PGDATABASE") in [
        "juegamuchachon_e2e_spec117_i128",
        "juegamuchachon_e2e_spec148_t08"
      ]

    DateTime.add(DateTime.utc_now(:second), offset() - 180_000, :millisecond)
    |> DateTime.truncate(:second)
  end

  def monotonic_ms do
    database = System.fetch_env!("PGDATABASE")

    true =
      database == "juegamuchachon_e2e_spec117_i127" or
        (database in ["juegamuchachon_e2e_spec117_i128", "juegamuchachon_e2e_spec148_t08"] and
           System.get_env("E2E_BOLAS_DOMAIN_CLOCK") == "1")

    System.monotonic_time(:millisecond) + offset()
  end

  defp offset do
    offset =
      System.fetch_env!("E2E_BOLAS_CLOCK_FILE")
      |> File.read!()
      |> String.trim()
      |> String.to_integer()

    true = offset in 0..180_000
    offset
  end
end
