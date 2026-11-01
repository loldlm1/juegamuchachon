defmodule JuegamuchachonWeb.RoomsAccess do
  @moduledoc false
  import Plug.Conn
  def init(options), do: options

  def call(conn, _options) do
    if Juegamuchachon.Rooms.enabled?(),
      do: conn,
      else: conn |> send_resp(404, "No disponible.") |> halt()
  end
end
