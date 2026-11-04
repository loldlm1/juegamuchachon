defmodule JuegamuchachonWeb.AdminComponents do
  @moduledoc false
  use JuegamuchachonWeb, :html
  alias Juegamuchachon.Accounts.User

  attr :current, :atom, required: true

  def section_nav(assigns) do
    ~H"""
    <nav aria-label="Administración" class="my-5 flex flex-wrap gap-2 border-b border-base-300 pb-3">
      <.link
        :for={
          {section, label, path} <- [
            {:summary, "Resumen", ~p"/admin"},
            {:users, "Usuarios", ~p"/admin/usuarios"},
            {:games, "Juegos", ~p"/admin/salas/configuracion"}
          ]
        }
        href={path}
        aria-current={if @current == section, do: "page"}
        class={["btn btn-sm", if(@current == section, do: "btn-primary", else: "btn-ghost")]}
      >{label}</.link>
    </nav>
    """
  end

  def verification_label(user) do
    cond do
      Juegamuchachon.Admin.StagingAgent.verified?(user) and User.email_verified?(user) ->
        "Acceso técnico de staging"

      User.mailbox_verified?(user) ->
        "Verificado"

      User.email_verified?(user) ->
        "Verificación de prueba"

      true ->
        "Pendiente"
    end
  end
end
