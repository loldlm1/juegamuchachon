defmodule Juegamuchachon.Games.SnakeBoost do
  @moduledoc "Explicit boost command vocabulary for saved boost rules; legacy steering stays unchanged."
  @behaviour Juegamuchachon.Games.Adapter
  alias Juegamuchachon.Games.Snake

  @impl true
  def validate_input(attrs) when is_map(attrs) and not is_struct(attrs) do
    if Enum.sort(Map.keys(attrs)) == ~w(angle boost seq) and is_boolean(attrs["boost"]) do
      with {:ok, angle} <- Snake.validate_input(Map.delete(attrs, "boost")),
           do: {:ok, %{angle: angle, boost: attrs["boost"]}}
    else
      {:error, :invalid_input}
    end
  end

  def validate_input(_), do: {:error, :invalid_input}
  @impl true
  defdelegate init(roster, contract, now), to: Snake
  @impl true
  defdelegate input(state, user, input, now), to: Snake
  @impl true
  defdelegate tick(state, now), to: Snake
  @impl true
  defdelegate finished?(state), to: Snake
  @impl true
  defdelegate snapshot(state), to: Snake
  @impl true
  defdelegate outcome(state), to: Snake
end
