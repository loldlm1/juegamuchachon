defmodule JuegamuchachonWeb.Notices do
  @moduledoc false

  import Phoenix.LiveView, only: [attach_hook: 4, clear_flash: 2, detach_hook: 3]

  # Keep ordinary flash values as strings for existing renderers and redirects.
  # Separate metadata distinguishes even consecutive identical messages.
  def put_flash(socket, kind, message) when kind in [:info, :error, "info", "error"] do
    socket
    |> Phoenix.LiveView.put_flash(kind, message)
    |> Phoenix.LiveView.put_flash(
      version_key(kind),
      Base.url_encode64(:crypto.strong_rand_bytes(12))
    )
  end

  def put_flash(socket, kind, message), do: Phoenix.LiveView.put_flash(socket, kind, message)

  def id(flash, kind) do
    if message = Phoenix.Flash.get(flash, kind) do
      Phoenix.Flash.get(flash, version_key(kind)) ||
        "static-" <> Base.url_encode64(:crypto.hash(:sha256, message))
    end
  end

  def on_mount(:default, _params, _session, socket) do
    # Module-level authorization mounts may run after this shared mount. Attach
    # dismissal only once all mounts have finished so their event guards run first.
    {:cont,
     attach_hook(socket, :notice_setup, :after_render, fn socket ->
       socket
       |> detach_hook(:notice_setup, :after_render)
       |> attach_hook(:notices, :handle_event, &dismiss/3)
     end)}
  end

  defp dismiss("dismiss_notice", %{"key" => key, "id" => expected}, socket)
       when key in ["info", "error"] and is_binary(expected) and byte_size(expected) <= 128 do
    socket =
      if id(socket.assigns.flash, key) == expected do
        socket |> clear_flash(key) |> clear_flash(version_key(key))
      else
        socket
      end

    {:halt, socket}
  end

  defp dismiss("dismiss_notice", _params, socket), do: {:halt, socket}
  defp dismiss(_event, _params, socket), do: {:cont, socket}

  defp version_key(kind), do: "_notice_#{kind}_id"
end
