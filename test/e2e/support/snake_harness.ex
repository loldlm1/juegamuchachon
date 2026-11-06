# Loaded only by bin/e2e-mix's explicitly selected, isolated local snake harness.
defmodule Juegamuchachon.SnakeBrowserHarness do
  def initialize(roster, radius) do
    n = length(roster)

    if n == 2 and
         System.get_env("PGDATABASE") in [
           "juegamuchachon_e2e_spec97_i105",
           "juegamuchachon_e2e_spec97_i106"
         ] do
      %{seed: {105, 105, 105}, food: for(i <- 1..40, do: {-140.0 + i / 100, 0.0})}
    else
      if n == 2 and
           System.get_env("PGDATABASE") in [
             "juegamuchachon_e2e_spec46_52",
             "juegamuchachon_e2e_spec46_53",
             "juegamuchachon_e2e_spec46_54",
             "juegamuchachon_e2e_spec46_controls_fix"
           ] do
        %{
          seed: {52, 52, 52},
          food:
            for(i <- 1..9, do: {-100.0 + i / 100, 0.0}) ++
              for(i <- 1..31, do: {i * 2.0 - 40, -300.0})
        }
      else
        if n == 2 do
          %{
            seed: {49, 49, 49},
            food: [{-100.0, 0.0} | for(i <- 1..39, do: {i * 2.0 - 40, -300.0})]
          }
        else
          phi = :math.pi() / (2 * n)

          food = [
            {-150 * :math.sqrt(n / 2) + 50, 0.0}
            | for(
                i <- 1..(20 * n - 1),
                do:
                  {(radius - 40 - i / 1000) * :math.cos(phi),
                   (radius - 40 - i / 1000) * :math.sin(phi)}
              )
          ]

          %{seed: {50, 50, 50}, food: food}
        end
      end
    end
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
