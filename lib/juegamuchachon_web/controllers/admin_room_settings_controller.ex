defmodule JuegamuchachonWeb.AdminRoomSettingsController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.{Catalog, Games.InternalFixture, RateLimit}
  alias Juegamuchachon.Admin.RoomSettings
  alias JuegamuchachonWeb.AdminAuth
  plug :limit_write when action in [:update, :modes]

  def edit(conn, _params), do: render_current(conn)

  def update(conn, params) do
    attrs =
      case params do
        %{"settings" => values} ->
          if Enum.all?(Map.keys(params), &(&1 in ["settings", "_csrf_token"])),
            do: values,
            else: nil

        _ ->
          nil
      end

    updated(conn, RoomSettings.update(conn.assigns.admin_session_id, attrs), attrs)
  end

  def modes(conn, params) do
    attrs =
      case params do
        %{"modes" => values} ->
          if Enum.all?(Map.keys(params), &(&1 in ["modes", "_csrf_token"])), do: values

        _ ->
          nil
      end

    updated(conn, RoomSettings.update_modes(conn.assigns.admin_session_id, attrs), %{})
  end

  defp updated(conn, result, attrs) do
    case result do
      {:ok, _settings} ->
        conn
        |> put_flash(
          :info,
          "Configuración guardada. Las salas en espera afectadas se cancelan y liberan sus reservas; las partidas en curso continúan. Entrada, comisión y reglas cambian solo para nuevas ofertas."
        )
        |> redirect(to: ~p"/admin/salas/configuracion")

      {:error, %Ecto.Changeset{} = changeset} ->
        errors =
          Ecto.Changeset.traverse_errors(
            changeset,
            &JuegamuchachonWeb.CoreComponents.translate_error/1
          )

        errors =
          errors
          |> Map.put(:entry_amount, Map.get(errors, :entry_minor, []))
          |> Map.put(:fee_percent, Map.get(errors, :fee_basis_points, []))

        render_current(put_status(conn, :unprocessable_entity), attrs, errors)

      {:error, :invalid_request} ->
        conn
        |> put_status(:unprocessable_entity)
        |> put_flash(:error, "Solicitud inválida. Revisa los campos de configuración.")
        |> render_current()

      {:error, _reason} ->
        reauthorize(conn)
    end
  end

  defp render_current(conn, attrs \\ %{}, errors \\ %{}) do
    case RoomSettings.fetch(conn.assigns.admin_session_id) do
      {:ok, settings} ->
        render(conn, :edit,
          values: RoomSettings.values(settings, attrs),
          errors: errors,
          capacity_limit: RoomSettings.capacity_limit(),
          games: Catalog.list_public_games(),
          availability: Juegamuchachon.Rooms.availability(),
          rules: InternalFixture.supported_rules()
        )

      {:error, _reason} ->
        reauthorize(conn)
    end
  end

  defp reauthorize(conn) do
    conn = AdminAuth.call(conn, :owner)
    conn = if conn.halted, do: conn, else: AdminAuth.call(conn, :mfa)

    if conn.halted do
      conn
    else
      conn
      |> put_flash(:error, "El acceso cambió. Revisa la configuración e intenta de nuevo.")
      |> redirect(to: ~p"/admin/salas/configuracion")
    end
  end

  defp limit_write(conn, _opts) do
    cond do
      not (RateLimit.allow?({:admin_settings_ip, conn.remote_ip}, 100) and
               RateLimit.allow?({:admin_settings_user, conn.assigns.admin_user.id}, 30)) ->
        conn
        |> put_resp_header("retry-after", "60")
        |> put_status(:too_many_requests)
        |> html("Demasiados intentos. Intenta más tarde.")
        |> halt()

      :erlang.external_size(conn.body_params) > 2048 ->
        conn |> put_status(:unprocessable_entity) |> html("Solicitud inválida.") |> halt()

      true ->
        conn
    end
  end
end
