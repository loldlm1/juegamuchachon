defmodule JuegamuchachonWeb.DiagnosticBodyLimit do
  @moduledoc false
  import Plug.Conn
  def init(opts), do: opts

  def call(%{method: "POST", request_path: "/juegos/incidencias"} = conn, _) do
    Plug.Parsers.call(
      conn,
      Plug.Parsers.init(
        parsers: [:json, :urlencoded],
        pass: [],
        json_decoder: Jason,
        length: 4096,
        read_length: 4096,
        read_timeout: 1000
      )
    )
  rescue
    Plug.Parsers.RequestTooLargeError -> conn |> send_resp(413, "") |> halt()
    Plug.Parsers.ParseError -> conn |> send_resp(400, "") |> halt()
    Plug.Parsers.UnsupportedMediaTypeError -> conn |> send_resp(415, "") |> halt()
  end

  def call(conn, _), do: conn
end
