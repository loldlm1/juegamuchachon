defmodule Juegamuchachon.Staging.QA do
  @moduledoc "Retired access-link helper. Owner access uses its existing password and dedicated genuine verification."

  @doc "Compatibility failure for earlier operator commands; starts no services and issues no credential."
  def run do
    IO.puts("STAGING_QA_JSON:" <> Jason.encode!(%{ok: false, reason: "access_links_retired"}))
    {:error, :access_links_retired}
  end

  def handoff(_email, _run_id), do: {:error, :access_links_retired}
end
