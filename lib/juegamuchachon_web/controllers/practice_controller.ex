defmodule JuegamuchachonWeb.PracticeController do
  use JuegamuchachonWeb, :controller
  plug :eligible

  def bolas(conn, _params), do: render(conn, :bolas)

  def rebulu(conn, _params), do: render(conn, :rebulu)

  def show(conn, _params), do: render(conn, :show)

  def worker(conn, _params) do
    path = Path.join(:code.priv_dir(:juegamuchachon), "practice/worker.js")
    conn |> put_resp_content_type("text/javascript") |> send_file(200, path)
  end

  defp eligible(conn, _options) do
    conn = put_resp_header(conn, "cache-control", "private, no-store")

    available =
      case action_name(conn) do
        :bolas ->
          Juegamuchachon.Practice.available?(conn.assigns.current_scope, "que-bolas")

        :rebulu ->
          Juegamuchachon.Practice.available?(conn.assigns.current_scope, "rebulu")

        _ ->
          Juegamuchachon.Practice.available?(conn.assigns.current_scope)
      end

    if available,
      do: conn,
      else: conn |> put_status(:not_found) |> html("No disponible.") |> halt()
  end
end
