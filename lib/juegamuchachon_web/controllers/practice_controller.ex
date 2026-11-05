defmodule JuegamuchachonWeb.PracticeController do
  use JuegamuchachonWeb, :controller
  plug :eligible

  def show(conn, _params), do: render(conn, :show)

  def snake(conn, _params) do
    case Juegamuchachon.Practice.snake_profile() do
      {:ok, profile} ->
        render(conn, :snake,
          profile: profile,
          diagnostic:
            Juegamuchachon.Diagnostics.practice_context(
              conn.assigns.current_scope.user.id,
              profile
            )
        )

      _ ->
        conn |> put_status(:not_found) |> html("No disponible.")
    end
  end

  def snake_worker(conn, _params) do
    path = Path.join(:code.priv_dir(:juegamuchachon), "practice/snake-worker.js")
    conn |> put_resp_content_type("text/javascript") |> send_file(200, path)
  end

  def worker(conn, _params) do
    path = Path.join(:code.priv_dir(:juegamuchachon), "practice/worker.js")
    conn |> put_resp_content_type("text/javascript") |> send_file(200, path)
  end

  defp eligible(conn, _options) do
    conn = put_resp_header(conn, "cache-control", "private, no-store")

    available =
      if action_name(conn) in [:snake, :snake_worker],
        do: Juegamuchachon.Practice.available?(conn.assigns.current_scope, "snake-primitive"),
        else: Juegamuchachon.Practice.available?(conn.assigns.current_scope)

    if available,
      do: conn,
      else: conn |> put_status(:not_found) |> html("No disponible.") |> halt()
  end
end
