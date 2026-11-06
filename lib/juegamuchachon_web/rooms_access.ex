defmodule JuegamuchachonWeb.RoomsAccess do
  @moduledoc false
  import Plug.Conn
  def init(options), do: options

  def call(conn, _options) do
    conn = put_resp_header(conn, "cache-control", "private, no-store")

    if Juegamuchachon.Rooms.enabled?(),
      do: conn,
      else: conn |> send_resp(404, "No disponible.") |> halt()
  end
end
