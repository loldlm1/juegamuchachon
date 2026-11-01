defmodule Juegamuchachon.Benchmarks do
  @moduledoc "Explicit private fixture measurement gates; never enabled in production."
  def enabled? do
    Application.get_env(:juegamuchachon, :environment) in [:test, :staging] and
      Application.get_env(:juegamuchachon, :benchmark_enabled, false) == true
  end

  def fixtures_enabled? do
    Juegamuchachon.Games.InternalFixture.enabled?() and
      Application.get_env(:juegamuchachon, :benchmark_fixture_enabled, false) == true
  end
end
