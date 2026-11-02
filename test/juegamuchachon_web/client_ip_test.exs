defmodule JuegamuchachonWeb.ClientIPTest do
  use ExUnit.Case, async: false
  alias JuegamuchachonWeb.{ClientIP, Endpoint}
  @gateway {172, 30, 77, 2}

  setup do
    previous = Application.get_env(:juegamuchachon, :trusted_proxy_ips)
    Application.put_env(:juegamuchachon, :trusted_proxy_ips, [@gateway])

    on_exit(fn ->
      if previous,
        do: Application.put_env(:juegamuchachon, :trusted_proxy_ips, previous),
        else: Application.delete_env(:juegamuchachon, :trusted_proxy_ips)
    end)

    :ok
  end

  test "one overwritten numeric address resolves identically for HTTP and socket data" do
    for {header, expected} <- [
          {"198.51.100.23", {198, 51, 100, 23}},
          {"2001:db8::23", {8193, 3512, 0, 0, 0, 0, 0, 35}},
          {"::ffff:198.51.100.23", {198, 51, 100, 23}}
        ] do
      conn = Plug.Test.conn(:get, "/") |> Map.put(:remote_ip, @gateway)
      conn = Plug.Test.put_peer_data(conn, %{address: @gateway, port: 40_000, ssl_cert: nil})
      conn = Plug.Conn.put_req_header(conn, "x-real-ip", header)
      assert ClientIP.resolve(@gateway, conn.req_headers) == expected
      rewritten = ClientIP.call(conn, [])
      assert rewritten.remote_ip == expected
      assert Plug.Conn.get_peer_data(rewritten).address == @gateway
    end
  end

  test "direct peers never trust forwarding and the default proxy list is empty" do
    headers = [{"x-real-ip", "198.51.100.23"}, {"x-forwarded-for", "198.51.100.24"}]

    for peer <- [{127, 0, 0, 1}, {10, 0, 0, 1}, {172, 30, 77, 3}, {203, 0, 113, 2}] do
      assert ClientIP.resolve(peer, headers) == peer
    end

    Application.delete_env(:juegamuchachon, :trusted_proxy_ips)
    assert ClientIP.resolve(@gateway, headers) == @gateway
  end

  test "missing duplicate chained oversized invalid and nonnumeric values retain the raw peer" do
    for value <- [
          "",
          " ",
          "host.example",
          "127.1",
          "1",
          "1.2.3.4:123",
          "[::1]",
          "fe80::1%lo",
          " 198.51.100.23",
          "198.51.100.23 ",
          "198.51.100.23,203.0.113.2",
          "999.1.2.3",
          String.duplicate("1", 46),
          <<255>>
        ] do
      assert ClientIP.resolve(@gateway, [{"x-real-ip", value}]) == @gateway
    end

    assert ClientIP.resolve(@gateway, []) == @gateway
    assert ClientIP.resolve(@gateway, nil) == @gateway

    assert ClientIP.resolve(@gateway, [
             {"x-real-ip", "198.51.100.1"},
             {"x-real-ip", "198.51.100.2"}
           ]) == @gateway

    assert ClientIP.resolve(@gateway, [{"x-forwarded-for", "198.51.100.1"}]) == @gateway
  end

  test "equivalent mapped peers share an identity and invalid peer data cannot gain trust" do
    assert ClientIP.resolve({0, 0, 0, 0, 0, 65535, 44062, 19714}, [{"x-real-ip", "198.51.100.23"}]) ==
             {198, 51, 100, 23}

    for peer <- [nil, :unknown, {999, 0, 0, 1}, {1, 2, 3, 4, 5, 6, 7, -1}] do
      assert ClientIP.resolve(peer, [{"x-real-ip", "198.51.100.23"}]) == :unknown
    end
  end

  test "both connected transports declare server-side forwarded headers without changing session proof" do
    {_, _, options} = Enum.find(Endpoint.__sockets__(), fn {path, _, _} -> path == "/live" end)

    for transport <- [:websocket, :longpoll] do
      info = options[transport][:connect_info]
      assert :peer_data in info
      assert :x_headers in info
      assert {:session, {JuegamuchachonWeb.CookieConfig, :session_options, []}} in info
      refute options[transport][:check_csrf] == false
    end
  end
end
