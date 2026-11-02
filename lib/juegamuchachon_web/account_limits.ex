defmodule JuegamuchachonWeb.AccountLimits do
  @moduledoc "Limits HTTP login and password changes before credential processing."
  import Plug.Conn
  alias Juegamuchachon.RateLimit

  @paths [
    "/users/log-in",
    "/users/update-password",
    "/users/onboarding",
    "/users/username",
    "/users/verification",
    "/users/verify-email"
  ]
  @max_body_bytes 8_192

  def init(opts), do: opts

  def call(%Plug.Conn{method: "POST", request_path: path} = conn, _opts)
      when path in @paths do
    with true <- RateLimit.allow?({:account_http_ip, conn.remote_ip}, 100),
         :ok <- bounded_body(conn.body_params),
         {:ok, subject} <- subject(conn),
         true <- RateLimit.allow?({:account_http_subject, conn.remote_ip, subject}) do
      conn
    else
      false -> reject(conn, 429, "Demasiados intentos. Intenta más tarde.")
      :invalid -> reject(conn, 422, "Solicitud inválida.")
    end
  end

  def call(conn, _opts), do: conn

  defp bounded_body(params) do
    if :erlang.external_size(params) <= @max_body_bytes, do: :ok, else: :invalid
  end

  defp subject(%{request_path: "/users/verification"} = conn) do
    {:ok,
     {:verification, get_in(conn.assigns, [:current_scope, Access.key(:user), Access.key(:id)])}}
  end

  defp subject(%{request_path: "/users/verify-email", body_params: %{"token" => token}}) do
    if bounded_string?(token, 512) and byte_size(token) > 0,
      do: {:ok, {:verification_token, token}},
      else: :invalid
  end

  defp subject(%{request_path: "/users/username"} = conn) do
    case conn.assigns[:current_scope] do
      %{user: %{id: id}} -> {:ok, {:username, id}}
      _ -> {:ok, {:username, :anonymous}}
    end
  end

  defp subject(%{request_path: "/users/onboarding"} = conn) do
    case conn.assigns[:current_scope] do
      %{user: %{id: id}} -> {:ok, {:onboarding, id}}
      _ -> {:ok, {:onboarding, :anonymous}}
    end
  end

  defp subject(%{
         request_path: "/users/log-in",
         body_params: %{"user" => %{"token" => token}}
       }) do
    if bounded_string?(token, 256) and byte_size(token) > 0,
      do: {:ok, {:token, token}},
      else: :invalid
  end

  defp subject(%{body_params: %{"user" => %{"password" => password} = params}} = conn) do
    email =
      if conn.request_path == "/users/update-password" do
        get_in(conn.assigns, [:current_scope, Access.key(:user), Access.key(:email)]) ||
          params["email"]
      else
        params["email"]
      end

    if bounded_string?(email, 160) and bounded_string?(password, 72) do
      {:ok, {:email, email |> String.trim() |> String.downcase()}}
    else
      :invalid
    end
  end

  defp subject(_conn), do: :invalid

  defp bounded_string?(value, max_bytes),
    do: is_binary(value) and byte_size(value) <= max_bytes and String.valid?(value)

  defp reject(conn, status, message) do
    conn = if status == 429, do: put_resp_header(conn, "retry-after", "60"), else: conn

    conn
    |> put_resp_content_type("text/html")
    |> send_resp(status, message)
    |> halt()
  end
end
