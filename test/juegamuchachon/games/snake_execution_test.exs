defmodule Juegamuchachon.Games.SnakeExecutionTest do
  use ExUnit.Case, async: false
  alias Juegamuchachon.Games.Integration

  test "only explicit isolated staging capability or development preview can execute snake" do
    keys = [:environment, :snake_staging_enabled, :snake_preview_enabled]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    for {environment, staging, preview, enabled} <- [
          {:staging, false, true, false},
          {:staging, true, false, true},
          {:production, true, true, false},
          {:dev, false, true, true},
          {:test, true, false, false}
        ] do
      Application.put_env(:juegamuchachon, :environment, environment)
      Application.put_env(:juegamuchachon, :snake_staging_enabled, staging)
      Application.put_env(:juegamuchachon, :snake_preview_enabled, preview)
      assert Integration.enabled?("snake-primitive") == enabled
    end
  end
end
