defmodule JuegamuchachonWeb.AdminController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.Admin

  plug :limit_attempts when action in [:start_enrollment, :confirm_enrollment, :verify]

  def enroll(%{assigns: %{admin_mfa_state: state}} = conn, _params) when state != :enroll,
    do: redirect(conn, to: "/admin/mfa/challenge")

  def enroll(conn, _params), do: render_enrollment(conn)

  def start_enrollment(conn, _params) do
    case Admin.begin_enrollment(conn.assigns.admin_session_id) do
      {:ok, _secret} -> render_enrollment(conn)
      {:error, reason} -> failure(conn, reason, :enrollment)
    end
  end

  def confirm_enrollment(conn, params) do
    with {:ok, code} <- code(params),
         {:ok, codes} <- Admin.confirm_enrollment(conn.assigns.admin_session_id, code) do
      render(conn, :recovery_codes, codes: codes)
    else
      {:error, reason} -> failure(conn, reason, :enrollment)
    end
  end

  def challenge(%{assigns: %{admin_mfa_state: :enroll}} = conn, _params),
    do: redirect(conn, to: "/admin/mfa/enroll")

  def challenge(conn, _params), do: render(conn, :challenge)

  def verify(conn, params) do
    with {:ok, value} <- code(params),
         {:ok, :verified} <- Admin.verify_code(conn.assigns.admin_session_id, value) do
      redirect(conn, to: "/admin")
    else
      {:error, reason} -> failure(conn, reason, :challenge)
    end
  end

  defp code(%{"mfa" => %{"code" => value}})
       when is_binary(value) and byte_size(value) == 6 do
    if value =~ ~r/^[0-9]{6}$/, do: {:ok, value}, else: {:error, :invalid_code}
  end

  defp code(_params), do: {:error, :invalid_code}

  defp render_enrollment(conn) do
    setup =
      case Admin.enrollment(conn.assigns.admin_session_id) do
        {:ok, secret} ->
          %{
            key: Base.encode32(secret, padding: false),
            uri:
              NimbleTOTP.otpauth_uri("Juegamuchachon:" <> conn.assigns.admin_user.email, secret,
                issuer: "Juegamuchachon"
              )
          }

        _ ->
          nil
      end

    render(conn, :enroll, setup: setup)
  end

  defp failure(conn, :secret_unavailable, _page),
    do:
      conn
      |> put_status(:service_unavailable)
      |> html("Verificación temporalmente no disponible.")

  defp failure(conn, _reason, :enrollment) do
    conn
    |> put_status(:unprocessable_entity)
    |> put_flash(
      :error,
      "Código inválido, ya utilizado o configuración caducada. Intenta de nuevo."
    )
    |> render_enrollment()
  end

  defp failure(conn, _reason, :challenge) do
    conn
    |> put_status(:unprocessable_entity)
    |> put_flash(:error, "Código inválido, ya utilizado o caducado. Intenta de nuevo.")
    |> render(:challenge)
  end

  defp limit_attempts(conn, _opts) do
    cond do
      not JuegamuchachonWeb.AdminAuth.allow_attempt?(conn) ->
        conn
        |> put_resp_header("retry-after", "60")
        |> put_status(:too_many_requests)
        |> html("Demasiados intentos. Intenta más tarde.")
        |> halt()

      :erlang.external_size(conn.body_params) > 2_048 ->
        conn |> put_status(:unprocessable_entity) |> html("Solicitud inválida.") |> halt()

      true ->
        conn
    end
  end
end
