defmodule Juegamuchachon.Practice do
  @moduledoc "Platform launch eligibility only. Practice simulation has no server runtime or financial result."
  alias Juegamuchachon.{
    Repo,
    Accounts.User,
    Accounts.Scope,
    Rooms.Settings,
    Rooms.GameSettings,
    Games.InternalFixture
  }

  def available?(%Scope{user: %{id: id}}) do
    InternalFixture.enabled?() and match?(%User{}, Repo.get(User, id)) and mode_enabled?()
  end

  def available?(_), do: false

  defp mode_enabled? do
    gate = Repo.get(Settings, 1) || %Settings{}
    gate.practice_enabled and GameSettings.get("internal-integration", gate).practice_enabled
  end
end
