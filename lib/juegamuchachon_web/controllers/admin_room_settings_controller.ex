defmodule JuegamuchachonWeb.AdminRoomSettingsController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.{Catalog, RateLimit, Rooms.GameSettings, Admin.Inspection}
  alias Juegamuchachon.Admin.RoomSettings
  alias JuegamuchachonWeb.AdminAuth
  plug :limit_write when action in [:update, :modes, :admission]

  def edit(conn, params),
    do: render_current(assign(conn, :selected_game, params["game"] || "internal-integration"))

  def update(conn, params) do
    conn = assign(conn, :selected_game, params["game"] || "internal-integration")

    attrs =
      case params do
        %{"settings" => values} ->
          if Enum.all?(Map.keys(params), &(&1 in ["settings", "_csrf_token", "game"])),
            do: values,
            else: nil

        _ ->
          nil
      end

    updated(
      conn,
      RoomSettings.update(conn.assigns.admin_session_id, attrs, conn.assigns.selected_game),
      attrs
    )
  end

  def modes(conn, params) do
    conn = assign(conn, :selected_game, params["game"] || "internal-integration")

    attrs =
      case params do
        %{"modes" => values} ->
          if Enum.all?(Map.keys(params), &(&1 in ["modes", "_csrf_token", "game"])), do: values

        _ ->
          nil
      end

    updated(
      conn,
      RoomSettings.update_modes(conn.assigns.admin_session_id, attrs, conn.assigns.selected_game),
      %{}
    )
  end

  def admission(conn, params) do
    conn = assign(conn, :selected_game, params["game"] || "internal-integration")

    attrs =
      case params do
        %{"admission" => values} ->
          if Enum.all?(Map.keys(params), &(&1 in ["admission", "_csrf_token", "game"])),
            do: values

        _ ->
          nil
      end

    result =
      if GameSettings.supported?(conn.assigns.selected_game),
        do: RoomSettings.update_admission(conn.assigns.admin_session_id, attrs),
        else: {:error, :invalid_request}

    updated(conn, result, %{})
  end

  defp updated(conn, result, attrs) do
    case result do
      {:ok, _settings} ->
        conn
        |> put_flash(
          :info,
          "Configuración guardada. Las salas en espera afectadas se cancelan y liberan sus reservas; las partidas en curso continúan. Entrada, comisión y reglas cambian solo para nuevas ofertas."
        )
        |> redirect(to: settings_path(conn))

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
    key = conn.assigns[:selected_game] || "internal-integration"

    with {:ok, settings} <- RoomSettings.fetch(conn.assigns.admin_session_id, key),
         {:ok, statistics} <- Inspection.game_summary(conn.assigns.admin_session_id, key),
         {:ok, admission} <- RoomSettings.fetch_admission(conn.assigns.admin_session_id) do
      render(conn, :edit,
        values: RoomSettings.values(settings, attrs),
        errors: errors,
        capacity_limit: RoomSettings.capacity_limit(),
        capacity_status: RoomSettings.capacity_status(admission),
        games: Catalog.list_public_games(),
        availability: Juegamuchachon.Rooms.availability(key),
        game_modes: settings,
        rules: GameSettings.rules(key),
        selected_game: key,
        selected_title: GameSettings.title(key),
        configured_games: Enum.map(GameSettings.keys(), &{GameSettings.title(&1), &1}),
        statistics: statistics,
        admission: admission
      )
    else
      {:error, :invalid_request} ->
        conn |> put_status(:unprocessable_entity) |> html("Juego no compatible.")

      {:error, _reason} ->
        reauthorize(conn)
    end
  end

  defp settings_path(conn) do
    if conn.params["game"],
      do: ~p"/admin/salas/configuracion?game=#{conn.assigns.selected_game}",
      else: ~p"/admin/salas/configuracion"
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
