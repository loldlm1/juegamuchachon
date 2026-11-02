defmodule Juegamuchachon.Practice do
  @moduledoc "Platform launch eligibility only. Practice simulation has no server runtime or financial result."
  alias Juegamuchachon.{
    Repo,
    Accounts.User,
    Accounts.Scope,
    Rooms.Settings,
    Games.InternalFixture
  }

  def available?(%Scope{user: %{id: id}}) do
    InternalFixture.enabled?() and match?(%User{}, Repo.get(User, id)) and mode_enabled?()
  end

  def available?(_), do: false

  defp mode_enabled? do
    case Repo.get(Settings, 1) do
      nil -> true
      settings -> settings.practice_enabled
    end
  end
end
