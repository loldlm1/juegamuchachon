defmodule JuegamuchachonWeb.AccountGuards do
  @moduledoc false
  alias Juegamuchachon.RateLimit

  @views [
    JuegamuchachonWeb.UserLive.Registration,
    JuegamuchachonWeb.UserLive.Login,
    JuegamuchachonWeb.UserLive.Settings
  ]
  @events ~w(save validate submit_password submit confirm_email update_email validate_email update_password validate_password)

  def attach(socket) do
    if socket.view in @views and not Map.get(socket.assigns, :account_guards_attached, false) do
      peer = Phoenix.LiveView.get_connect_info(socket, :peer_data)
      address = if is_map(peer), do: Map.get(peer, :address, :unknown), else: :unknown
      headers = Phoenix.LiveView.get_connect_info(socket, :x_headers)
      ip = JuegamuchachonWeb.ClientIP.resolve(address, headers)

      socket
      |> Phoenix.Component.assign(:account_guards_attached, true)
      |> Phoenix.Component.assign(:account_request_ip, ip)
      |> Phoenix.LiveView.attach_hook(:account_guards, :handle_event, &guard_event/3)
    else
      socket
    end
  end

  # UI-only dismissal is validated by the shared notice hook after these guards.
  defp guard_event("dismiss_notice", _params, socket), do: {:cont, socket}

  defp guard_event(event, %{"user" => attrs}, socket) when event in @events and is_map(attrs) do
    bounded? =
      map_size(attrs) <= 12 and
        Enum.all?(attrs, fn {k, v} ->
          is_binary(k) and byte_size(k) <= 64 and
            ((is_binary(v) and byte_size(v) <= 512 and String.valid?(v) and
                not String.contains?(v, <<0>>)) or
               (k in ["accept_terms", "remember_me"] and is_boolean(v)))
        end)

    if bounded? do
      ip = socket.assigns.account_request_ip

      subject =
        case socket.assigns.current_scope do
          %{user: %{id: id}} ->
            id

          _ ->
            attrs
            |> Map.get("identifier", Map.get(attrs, "email", "anonymous"))
            |> String.trim()
            |> String.downcase()
        end

      validation? = String.starts_with?(event, "validate")

      allowed? =
        RateLimit.allow?({:account_live_ip, ip}, 120, 60_000) and
          RateLimit.allow?(
            {:account_live, socket.view, event, ip, subject},
            if(validation?, do: 60, else: 10),
            60_000
          )

      if allowed?,
        do: {:cont, socket},
        else: reject(socket, "Demasiados intentos. Intenta más tarde.")
    else
      reject(socket, "Solicitud inválida.")
    end
  end

  defp guard_event(_event, _params, socket), do: reject(socket, "Solicitud inválida.")

  defp reject(socket, message),
    do: {:halt, JuegamuchachonWeb.Notices.put_flash(socket, :error, message)}
end
