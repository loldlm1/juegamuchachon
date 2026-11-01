defmodule JuegamuchachonWeb.ClientIP do
  @moduledoc "One-hop client identity from an exact trusted gateway and its overwritten header."
  @header "x-real-ip"
  @max_address_bytes 45

  def init(options), do: options

  def call(conn, _options),
    do: %{conn | remote_ip: resolve(conn.remote_ip, conn.req_headers)}

  @doc "Uses transport peer data, never browser connect params or a forwarded chain."
  def resolve(peer, headers) do
    peer = normalize(peer)

    if peer != :unknown and trusted?(peer) do
      case for({@header, value} <- headers || [], do: value) do
        [value] when is_binary(value) and byte_size(value) in 1..@max_address_bytes ->
          bytes = :binary.bin_to_list(value)

          with true <- Enum.all?(bytes, &(&1 in ~c"0123456789abcdefABCDEF:.")),
               {:ok, address} <- :inet.parse_strict_address(bytes) do
            normalize(address)
          else
            _ -> peer
          end

        _ ->
          peer
      end
    else
      peer
    end
  end

  defp trusted?(peer) do
    Enum.any?(Application.get_env(:juegamuchachon, :trusted_proxy_ips, []), fn address ->
      normalize(address) == peer
    end)
  end

  defp normalize({0, 0, 0, 0, 0, 65_535, high, low})
       when high in 0..65_535 and low in 0..65_535,
       do: {div(high, 256), rem(high, 256), div(low, 256), rem(low, 256)}

  defp normalize({a, b, c, d} = address)
       when a in 0..255 and b in 0..255 and c in 0..255 and d in 0..255,
       do: address

  defp normalize(address) when is_tuple(address) and tuple_size(address) == 8 do
    if Enum.all?(Tuple.to_list(address), &(is_integer(&1) and &1 in 0..65_535)),
      do: address,
      else: :unknown
  end

  defp normalize(_address), do: :unknown
end
