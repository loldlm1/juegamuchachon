# Loaded only by bin/e2e-mix's explicitly selected, isolated local snake harness.
defmodule Juegamuchachon.SnakeBrowserHarness do
  def initialize(_roster, _radius) do
    %{seed: {49, 49, 49}, food: [{-100.0, 0.0} | for(i <- 1..39, do: {i * 2.0 - 40, -300.0})]}
  end

  defmodule Clock do
    @behaviour Juegamuchachon.GameRuntime.Clock
    def monotonic_ms do
      offset =
        System.fetch_env!("E2E_SNAKE_CLOCK_FILE")
        |> File.read!()
        |> String.trim()
        |> String.to_integer()

      true = offset in 0..300_000
      System.monotonic_time(:millisecond) + offset
    end
  end
end
