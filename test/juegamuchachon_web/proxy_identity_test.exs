defmodule Juegamuchachon.ProxyIdentityTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest

  setup %{gateway_octet: octet} do
    previous = Application.get_env(:juegamuchachon, :trusted_proxy_ips)
    gateway = {10, 201, 7, octet}
    # Explicit operator context; a request header alone never grants trust.
    Application.put_env(:juegamuchachon, :trusted_proxy_ips, [gateway])

    on_exit(fn ->
      if previous,
        do: Application.put_env(:juegamuchachon, :trusted_proxy_ips, previous),
        else: Application.delete_env(:juegamuchachon, :trusted_proxy_ips)
    end)

    %{gateway: gateway, marker: System.unique_integer([:positive])}
  end

  @tag gateway_octet: 1
  test "distinct edge-observed HTTP clients retain separate existing IP budgets", context do
    for attempt <- 1..100 do
      response = login(context.gateway, "198.51.100.10", "first-#{context.marker}-#{attempt}")
      assert response.status == 302
    end

    response = login(context.gateway, "198.51.100.11", "second-#{context.marker}")
    assert response.status == 302
  end

  @tag gateway_octet: 2
  test "untrusted HTTP callers cannot evade their subject budget with forged forwarding headers",
       context do
    peer = {203, 0, 113, rem(context.marker, 240) + 10}

    for attempt <- 1..10 do
      assert login(peer, "198.51.100.#{attempt}", "forged-#{context.marker}").status == 302
    end

    assert login(peer, "198.51.100.99", "forged-#{context.marker}").status == 429
  end

  @tag gateway_octet: 3
  test "distinct edge-observed connected clients retain separate existing event budgets",
       context do
    {:ok, first, _} = registration(context.gateway, "198.51.100.20")
    {:ok, second, _} = registration(context.gateway, "198.51.100.21")

    for attempt <- 1..120 do
      html =
        render_change(first, "validate", %{
          "user" => %{"email" => "validate-#{context.marker}-#{attempt}@example.test"}
        })

      refute html =~ "Demasiados intentos"
    end

    html =
      render_change(second, "validate", %{
        "user" => %{"email" => "other-#{context.marker}@example.test"}
      })

    refute html =~ "Demasiados intentos"
  end

  @tag gateway_octet: 4
  test "untrusted connected callers cannot choose identity through forwarding headers", context do
    peer = {203, 0, 114, rem(context.marker, 240) + 10}
    email = "forged-live-#{context.marker}@example.test"

    results =
      for attempt <- 1..11 do
        {:ok, view, _} = login_view(peer, "198.51.100.#{attempt}")

        render_submit(view, "submit_password", %{
          "user" => %{"identifier" => email, "password" => "invalid-password"}
        })
      end

    assert List.last(results) =~ "Demasiados intentos"
  end

  defp connection(peer, forwarded) do
    build_conn()
    |> Map.put(:remote_ip, peer)
    |> Plug.Test.put_peer_data(%{address: peer, port: 40_000, ssl_cert: nil})
    |> put_req_header("x-real-ip", forwarded)
    |> put_req_header("x-forwarded-for", forwarded)
    |> put_req_header("forwarded", "for=#{forwarded}")
    |> put_private(:live_view_connect_info, %{
      peer_data: %{address: peer, port: 40_000, ssl_cert: nil},
      x_headers: [{"x-real-ip", forwarded}, {"x-forwarded-for", forwarded}]
    })
  end

  defp login(peer, forwarded, subject) do
    post(connection(peer, forwarded), "/users/log-in", %{
      "user" => %{"email" => subject <> "@example.test", "password" => "not-a-user-password"}
    })
  end

  defp registration(peer, forwarded), do: live(connection(peer, forwarded), "/users/register")
  defp login_view(peer, forwarded), do: live(connection(peer, forwarded), "/users/log-in")
end
