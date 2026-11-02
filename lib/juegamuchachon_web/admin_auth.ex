defmodule JuegamuchachonWeb.AdminAuth do
  @moduledoc "Fresh administrator authorization for HTTP and connected LiveView boundaries."
  import Plug.Conn
  import Phoenix.Controller
  alias Juegamuchachon.{Admin, RateLimit}
  alias Juegamuchachon.Accounts.Scope

  def init(mode), do: mode

  def call(conn, :owner) do
    conn = no_store(conn)
    id = Admin.session_id(get_session(conn, :user_token))

    case Admin.session_status(id) do
      {:ok, session, state} ->
        conn
        |> assign(:admin_session_id, id)
        |> assign(:admin_user, session.user)
        |> assign(:admin_mfa_state, state)

      {:error, reason} when reason in [:unauthenticated, :reauthenticate] ->
        conn
        |> put_session(:user_return_to, "/admin")
        |> put_flash(:error, "Inicia sesión para acceder a la administración.")
        |> redirect(to: "/users/log-in")
        |> halt()

      {:error, :onboarding_required} ->
        conn |> redirect(to: "/users/onboarding") |> halt()

      _ ->
        conn |> put_status(:forbidden) |> html("No tienes acceso a la administración.") |> halt()
    end
  end

  def call(conn, :mfa) do
    case Admin.session_status(conn.assigns[:admin_session_id]) do
      {:ok, _session, :verified} ->
        conn

      {:ok, _session, :enroll} ->
        conn |> redirect(to: "/admin/mfa/enroll") |> halt()

      {:ok, _session, :reenroll} ->
        conn |> redirect(to: "/admin/mfa/enroll") |> halt()

      {:ok, _session, :recover} ->
        conn |> redirect(to: "/admin/mfa/recovery") |> halt()

      {:ok, _session, :challenge} ->
        conn |> redirect(to: "/admin/mfa/challenge") |> halt()

      _ ->
        conn |> put_status(:forbidden) |> html("No tienes acceso a la administración.") |> halt()
    end
  end

  def no_store(conn) do
    conn
    |> put_resp_header("cache-control", "private, no-store")
    |> put_resp_header("pragma", "no-cache")
    |> put_resp_header("referrer-policy", "no-referrer")
  end

  def allow_attempt?(conn) do
    RateLimit.allow?({:admin_mfa_ip, conn.remote_ip}, 100) and
      RateLimit.allow?({:admin_mfa_user, conn.assigns.admin_user.id}, 10)
  end

  def on_mount(:require_mfa, _params, session, socket) do
    id = Admin.session_id(session["user_token"])

    case Admin.session_status(id) do
      {:ok, current, :verified} ->
        socket =
          socket
          |> Phoenix.Component.assign(:current_scope, Scope.for_user(current.user))
          |> Phoenix.Component.assign(:admin_session_id, id)
          |> Phoenix.LiveView.attach_hook(:admin_events, :handle_event, &authorize_event/3)
          |> Phoenix.LiveView.attach_hook(:admin_navigation, :handle_params, &authorize_params/3)

        {:cont, socket}

      result ->
        {:halt, deny_socket(socket, result)}
    end
  end

  defp authorize_event(_event, _params, socket), do: authorize_socket(socket)
  defp authorize_params(_params, _uri, socket), do: authorize_socket(socket)

  defp authorize_socket(socket) do
    case Admin.session_status(socket.assigns.admin_session_id) do
      {:ok, _session, :verified} -> {:cont, socket}
      result -> {:halt, deny_socket(socket, result)}
    end
  end

  defp deny_socket(socket, result) do
    destination =
      case result do
        {:ok, _, :enroll} -> "/admin/mfa/enroll"
        {:ok, _, :reenroll} -> "/admin/mfa/enroll"
        {:ok, _, :recover} -> "/admin/mfa/recovery"
        {:ok, _, :challenge} -> "/admin/mfa/challenge"
        {:error, reason} when reason in [:unauthenticated, :reauthenticate] -> "/users/log-in"
        {:error, :onboarding_required} -> "/users/onboarding"
        _ -> "/"
      end

    socket
    |> JuegamuchachonWeb.Notices.put_flash(
      :error,
      "Confirma tu acceso de administración para continuar."
    )
    |> Phoenix.LiveView.redirect(to: destination)
  end
end
