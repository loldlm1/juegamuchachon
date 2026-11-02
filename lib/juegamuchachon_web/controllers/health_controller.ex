defmodule JuegamuchachonWeb.HealthController do
  use JuegamuchachonWeb, :controller

  def show(conn, _params) do
    case Ecto.Adapters.SQL.query(Juegamuchachon.Repo, "SELECT 1", [], timeout: 2_000, log: false) do
      {:ok, _} ->
        json(conn, %{
          status: "ok",
          environment: Application.get_env(:juegamuchachon, :environment, :dev),
          revision: Application.get_env(:juegamuchachon, :release_revision, "development")
        })

      {:error, _} ->
        unavailable(conn)
    end
  rescue
    _ -> unavailable(conn)
  end

  defp unavailable(conn),
    do: conn |> put_status(:service_unavailable) |> json(%{status: "unavailable"})
end
