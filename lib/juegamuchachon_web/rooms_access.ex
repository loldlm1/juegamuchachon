defmodule JuegamuchachonWeb.RoomsAccess do
  @moduledoc false
  import Plug.Conn
  def init(options), do: options

  def call(conn, _options) do
    conn = put_resp_header(conn, "cache-control", "private, no-store")

    if Juegamuchachon.Rooms.enabled?() or saved_result_read?(conn),
      do: conn,
      else: conn |> send_resp(404, "No disponible.") |> halt()
  end

  defp saved_result_read?(%{method: "GET", path_info: ["partidas", id, "resultado"]}),
    do: match?({:ok, _}, Ecto.UUID.cast(id))

  defp saved_result_read?(_), do: false
end
