defmodule JuegamuchachonWeb.UserAuth do
  use JuegamuchachonWeb, :verified_routes

  import Plug.Conn
  import Phoenix.Controller

  alias Juegamuchachon.Accounts
  alias Juegamuchachon.Accounts.Scope

  # How old the session token should be before a new one is issued. When a request is made
  # with a session token older than this value, then a new session token will be created
  # and the session and remember-me cookies (if set) will be updated with the new token.
  # Lowering this value will result in more tokens being created by active users. Increasing
  # it will result in less time before a session token expires for a user to get issued a new
  # token. This can be set to a value greater than the 14-day cookie validity to disable
  # the reissuing of tokens completely.
  @session_reissue_age_in_days 7

  @doc """
  Logs the user in.

  Redirects to the session's `:user_return_to` path
  or falls back to the `signed_in_path/1`.
  """
  def log_in_user(conn, user, params \\ %{}) do
    user_return_to = get_session(conn, :user_return_to)

    destination =
      if Accounts.User.declarations_complete?(user),
        do: user_return_to || signed_in_path(conn),
        else: ~p"/users/onboarding"

    case create_or_extend_session(conn, user, params) do
      {:ok, conn} ->
        conn |> delete_session(:user_return_to) |> redirect(to: destination)

      {:error, :reauthenticate} ->
        conn
        |> clear_flash()
        |> put_flash(:error, "El acceso cambió. Inicia sesión con tu contraseña actual.")
        |> redirect(to: ~p"/users/log-in")
    end
  end

  @doc "Installs an already rotated database token without creating an unbound login session."
  def install_recovery_session(conn, user, token) do
    remember_me = get_session(conn, :user_remember_me)

    conn
    |> renew_session(nil)
    |> assign(:current_scope, Scope.for_user(user))
    |> put_token_in_session(token)
    |> maybe_write_remember_me_cookie(token, %{}, remember_me)
  end

  @doc """
  Logs the user out.

  It clears all session data for safety. See renew_session.
  """
  def log_out_user(conn) do
    user_token = get_session(conn, :user_token)
    Juegamuchachon.Games.disconnect_token(user_token)
    user_token && Accounts.delete_user_session_token(user_token)

    if live_socket_id = get_session(conn, :live_socket_id) do
      JuegamuchachonWeb.Endpoint.broadcast(live_socket_id, "disconnect", %{})
    end

    conn |> clear_user_session() |> redirect(to: ~p"/")
  end

  @doc "Clears this browser after credential revocation, without granting a replacement session."
  def clear_user_session(conn) do
    conn
    |> renew_session(nil)
    |> delete_resp_cookie(
      JuegamuchachonWeb.CookieConfig.remember_me_cookie(),
      JuegamuchachonWeb.CookieConfig.remember_me_options()
    )
  end

  @doc """
  Authenticates the user by looking into the session and remember me token.

  Will reissue the session token if it is older than the configured age.
  """
  def fetch_current_scope_for_user(conn, _opts) do
    with {token, conn} <- ensure_user_token(conn),
         {user, token_inserted_at} <- Accounts.get_user_by_session_token(token) do
      conn
      |> assign(:current_scope, Scope.for_user(user))
      |> maybe_reissue_user_session_token(user, token_inserted_at)
    else
      nil -> assign(conn, :current_scope, Scope.for_user(nil))
    end
  end

  defp ensure_user_token(conn) do
    if token = get_session(conn, :user_token) do
      {token, conn}
    else
      conn = fetch_cookies(conn, signed: [JuegamuchachonWeb.CookieConfig.remember_me_cookie()])

      if token = conn.cookies[JuegamuchachonWeb.CookieConfig.remember_me_cookie()] do
        {token, conn |> put_token_in_session(token) |> put_session(:user_remember_me, true)}
      else
        nil
      end
    end
  end

  # Reissue the session token if it is older than the configured reissue age.
  defp maybe_reissue_user_session_token(conn, _user, token_inserted_at) do
    token_age = DateTime.diff(Juegamuchachon.Clock.utc_now(), token_inserted_at, :day)

    if token_age >= @session_reissue_age_in_days do
      case Accounts.renew_user_session_token(get_session(conn, :user_token)) do
        {:ok, renewed} ->
          disconnect_sessions(renewed.expired_tokens)

          conn
          |> assign(:current_scope, Scope.for_user(renewed.user))
          |> put_token_in_session(renewed.token)
          |> maybe_write_remember_me_cookie(
            renewed.token,
            %{},
            get_session(conn, :user_remember_me)
          )

        {:error, _} ->
          # A competing request may have already rotated this token. Deny this
          # stale request without overwriting the winner's newly issued cookies.
          # Ignore also suppresses writes made by remember-only restoration.
          conn
          |> assign(:current_scope, Scope.for_user(nil))
          |> configure_session(ignore: true)
      end
    else
      conn
    end
  end

  # This function is the one responsible for creating session tokens
  # and storing them safely in the session and cookies. It may be called
  # either when logging in, during sudo mode, or to renew a session which
  # will soon expire.
  #
  # When the session is created, rather than extended, the renew_session
  # function will clear the session to avoid fixation attacks. See the
  # renew_session function to customize this behaviour.
  defp create_or_extend_session(conn, user, params) do
    case Accounts.generate_user_session_token(user) do
      nil ->
        {:error, :reauthenticate}

      token ->
        # Explicit authentication replaces this browser's predecessor, never its MFA.
        if previous = get_session(conn, :user_token) do
          Juegamuchachon.Games.disconnect_token(previous)
          Accounts.delete_user_session_token(previous)
          JuegamuchachonWeb.Endpoint.broadcast(user_session_topic(previous), "disconnect", %{})
        end

        remember_me = get_session(conn, :user_remember_me)

        conn =
          conn
          |> renew_session(user)
          |> put_token_in_session(token)
          |> maybe_write_remember_me_cookie(token, params, remember_me)

        {:ok, conn}
    end
  end

  # Do not renew session if the user is already logged in
  # to prevent CSRF errors or data being lost in tabs that are still open
  defp renew_session(conn, user) when conn.assigns.current_scope.user.id == user.id do
    conn
  end

  # This function renews the session ID and erases the whole
  # session to avoid fixation attacks. If there is any data
  # in the session you may want to preserve after log in/log out,
  # you must explicitly fetch the session data before clearing
  # and then immediately set it after clearing, for example:
  #
  #     defp renew_session(conn, _user) do
  #       delete_csrf_token()
  #       preferred_locale = get_session(conn, :preferred_locale)
  #
  #       conn
  #       |> configure_session(renew: true)
  #       |> clear_session()
  #       |> put_session(:preferred_locale, preferred_locale)
  #     end
  #
  defp renew_session(conn, _user) do
    delete_csrf_token()

    conn
    |> configure_session(renew: true)
    |> clear_session()
  end

  defp maybe_write_remember_me_cookie(conn, token, %{"remember_me" => "true"}, _),
    do: write_remember_me_cookie(conn, token)

  defp maybe_write_remember_me_cookie(conn, token, _params, true),
    do: write_remember_me_cookie(conn, token)

  defp maybe_write_remember_me_cookie(conn, _token, _params, _), do: conn

  defp write_remember_me_cookie(conn, token) do
    conn
    |> put_session(:user_remember_me, true)
    |> put_resp_cookie(
      JuegamuchachonWeb.CookieConfig.remember_me_cookie(),
      token,
      JuegamuchachonWeb.CookieConfig.remember_me_options()
    )
  end

  defp put_token_in_session(conn, token) do
    conn
    |> put_session(:user_token, token)
    |> put_session(:live_socket_id, user_session_topic(token))
  end

  @doc """
  Disconnects existing sockets for the given tokens.
  """
  def disconnect_sessions(tokens) do
    Enum.each(tokens, fn %{token: token} = row ->
      if Map.get(row, :id), do: Juegamuchachon.Games.disconnect_session(row.id)
      JuegamuchachonWeb.Endpoint.broadcast(user_session_topic(token), "disconnect", %{})
    end)
  end

  defp user_session_topic(token), do: "users_sessions:#{Base.url_encode64(token)}"

  @doc """
  Handles mounting and authenticating the current_scope in LiveViews.

  ## `on_mount` arguments

    * `:mount_current_scope` - Assigns current_scope
      to socket assigns based on user_token, or nil if
      there's no user_token or no matching user.

    * `:require_authenticated` - Authenticates the user from the session,
      and assigns the current_scope to socket assigns based
      on user_token.
      Redirects to login page if there's no logged user.

  ## Examples

  Use the `on_mount` lifecycle macro in LiveViews to mount or authenticate
  the `current_scope`:

      defmodule JuegamuchachonWeb.PageLive do
        use JuegamuchachonWeb, :live_view

        on_mount {JuegamuchachonWeb.UserAuth, :mount_current_scope}
        ...
      end

  Or use the `live_session` of your router to invoke the on_mount callback:

      live_session :authenticated, on_mount: [{JuegamuchachonWeb.UserAuth, :require_authenticated}] do
        live "/profile", ProfileLive, :index
      end
  """
  def on_mount(:mount_current_scope, _params, session, socket) do
    {:cont, mount_current_scope(socket, session)}
  end

  def on_mount(:require_authenticated, _params, session, socket) do
    socket = mount_current_scope(socket, session)

    if socket.assigns.current_scope && socket.assigns.current_scope.user do
      {:cont, socket}
    else
      socket =
        socket
        |> JuegamuchachonWeb.Notices.put_flash(
          :error,
          "Debes iniciar sesión para acceder a esta página."
        )
        |> Phoenix.LiveView.redirect(to: ~p"/users/log-in")

      {:halt, socket}
    end
  end

  def on_mount(:require_confirmed, _params, session, socket) do
    socket = mount_current_scope(socket, session)

    case socket.assigns.current_scope do
      %{user: %Accounts.User{} = user} ->
        if Accounts.User.eligible?(user) do
          {:cont, socket}
        else
          {:halt,
           socket
           |> JuegamuchachonWeb.Notices.put_flash(
             :error,
             "Completa y confirma tu cuenta antes de continuar."
           )
           |> Phoenix.LiveView.redirect(to: ~p"/users/onboarding")}
        end

      _ ->
        {:halt,
         socket
         |> JuegamuchachonWeb.Notices.put_flash(:error, "Confirma tu correo antes de continuar.")
         |> Phoenix.LiveView.redirect(to: ~p"/users/log-in")}
    end
  end

  def on_mount(:require_sudo_mode, _params, session, socket) do
    socket = mount_current_scope(socket, session)

    cond do
      not Accounts.User.eligible?(socket.assigns.current_scope.user) ->
        {:halt, Phoenix.LiveView.redirect(socket, to: ~p"/users/onboarding")}

      Accounts.sudo_mode?(socket.assigns.current_scope.user, -10) ->
        {:cont, socket}

      true ->
        socket =
          socket
          |> JuegamuchachonWeb.Notices.put_flash(
            :error,
            "Debes confirmar tu acceso para entrar a esta página."
          )
          |> Phoenix.LiveView.redirect(to: ~p"/users/log-in")

        {:halt, socket}
    end
  end

  defp mount_current_scope(socket, session) do
    Phoenix.Component.assign_new(socket, :current_scope, fn ->
      {user, _} =
        if user_token = session["user_token"] do
          Accounts.get_user_by_session_token(user_token)
        end || {nil, nil}

      Scope.for_user(user)
    end)
    |> JuegamuchachonWeb.AccountGuards.attach()
  end

  @doc "Returns the path to redirect to after log in."
  # the user was already logged in, redirect to settings
  def signed_in_path(%Plug.Conn{assigns: %{current_scope: %Scope{user: %Accounts.User{}}}}) do
    ~p"/users/settings"
  end

  def signed_in_path(_), do: ~p"/"

  @doc """
  Plug for routes that require the user to be authenticated.
  """
  def require_authenticated_user(conn, _opts) do
    if conn.assigns.current_scope && conn.assigns.current_scope.user do
      conn
    else
      conn
      |> put_flash(:error, "Debes iniciar sesión para acceder a esta página.")
      |> maybe_store_return_to()
      |> redirect(to: ~p"/users/log-in")
      |> halt()
    end
  end

  def require_confirmed_user(conn, _opts) do
    case conn.assigns.current_scope do
      %{user: %Accounts.User{} = user} ->
        if Accounts.User.eligible?(user), do: conn, else: deny_unconfirmed(conn)

      _ ->
        deny_unconfirmed(conn)
    end
  end

  def require_completed_onboarding(conn, _opts) do
    conn = JuegamuchachonWeb.AdminAuth.no_store(conn)

    if Accounts.User.eligible?(conn.assigns.current_scope.user),
      do: conn,
      else: conn |> redirect(to: ~p"/users/onboarding") |> halt()
  end

  defp deny_unconfirmed(conn),
    do:
      conn
      |> put_resp_content_type("text/html")
      |> send_resp(403, "Confirma tu correo y completa tu cuenta antes de continuar.")
      |> halt()

  defp maybe_store_return_to(%{method: "GET"} = conn) do
    put_session(conn, :user_return_to, current_path(conn))
  end

  defp maybe_store_return_to(conn), do: conn
end
