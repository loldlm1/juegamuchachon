defmodule JuegamuchachonWeb.Layouts do
  use JuegamuchachonWeb, :html
  embed_templates "layouts/*"

  # Adopted player routes share the complete design theme.
  # Administrator and game surfaces retain their separate presentation.
  def player_design_path?(path),
    do:
      path in ["/", "/terminos"] or String.starts_with?(path, "/users/") or
        String.match?(path, ~r{^/juegos/[^/]+$}) or
        path == "/salas" or String.match?(path, ~r{^/salas/[^/]+$}) or
        path in ["/saldo", "/ranking"] or String.match?(path, ~r{^/partidas/[^/]+/resultado$})

  attr :flash, :map, required: true
  attr :current_scope, :map, default: nil
  slot :inner_block, required: true

  def player(assigns) do
    ~H"""
    <JuegamuchachonDesign.Components.Shell.app
      brand_href="/"
      navigation={PlayerPresentation.navigation(@current_scope)}
      user={PlayerPresentation.public_user(@current_scope)}
    >
      <.flash_group flash={@flash} />
      {render_slot(@inner_block)}
    </JuegamuchachonDesign.Components.Shell.app>
    """
  end

  attr :flash, :map, required: true
  attr :current_scope, :map, default: nil
  attr :immersive, :boolean, default: false
  attr :rebulu_competition, :boolean, default: false
  slot :inner_block, required: true

  def app(assigns) do
    ~H"""
    <a href="#main-content" class="skip-link">Ir al contenido</a>
    <header :if={!@immersive} class="border-b border-base-300 bg-base-200 px-4 py-4 sm:px-6">
      <div class="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
        <a href="/" class="inline-flex min-h-11 items-center self-start font-bold">
          Juegamuchachon
        </a>
        <nav
          aria-label="Navegación principal"
          class="app-nav flex min-w-0 flex-wrap items-center gap-1 lg:ml-auto"
        >
          <a href="/">Catálogo</a>
          <.link href={~p"/ranking"}>Ranking de ganancias</.link>
          <%= if @current_scope do %>
            <span id="public-username" class="w-full break-words px-3 py-1 text-sm font-semibold">{Juegamuchachon.Accounts.User.public_name(
              @current_scope.user
            )}</span>
            <.link
              :if={!Juegamuchachon.Accounts.User.username_complete?(@current_scope.user)}
              href={~p"/users/username"}
            >Elegir nombre de usuario</.link>
            <.link href={~p"/users/settings"}>Mi cuenta</.link>
            <.link href={~p"/saldo"}>Chapitas de prueba</.link>
            <.link :if={@current_scope.user.role == :admin} href={~p"/admin"}>Administración</.link>
            <.link href={~p"/users/log-out"} method="delete">Cerrar sesión</.link>
          <% else %>
            <.link href={~p"/users/register"}>Crear cuenta</.link>
            <.link href={~p"/users/log-in"}>Iniciar sesión</.link>
          <% end %>
        </nav>
      </div>
    </header>
    <main
      id="main-content"
      tabindex="-1"
      class={
        cond do
          @immersive ->
            "game-layout"

          @rebulu_competition ->
            "rebulu-competition-layout mx-auto min-w-0 px-4 py-8 sm:px-6 sm:py-10"

          true ->
            "mx-auto min-w-0 max-w-3xl px-4 py-8 sm:px-6 sm:py-10"
        end
      }
    >
      <.flash_group flash={@flash} />
      {render_slot(@inner_block)}
    </main>
    """
  end

  attr :flash, :map, required: true
  attr :id, :string, default: "flash-group"

  def flash_group(assigns) do
    ~H"""
    <div id={@id} class="space-y-3">
      <.flash kind={:info} flash={@flash} />
      <.flash kind={:error} flash={@flash} />
      <.flash
        id="client-error"
        dismissible={false}
        kind={:error}
        title="Se perdió la conexión"
        phx-disconnected={
          JS.show(to: ".phx-client-error #client-error")
          |> JS.remove_attribute("hidden", to: ".phx-client-error #client-error")
        }
        phx-connected={
          JS.hide(to: "#client-error") |> JS.set_attribute({"hidden", ""}, to: "#client-error")
        }
        hidden
      >
        Intentando reconectar…
      </.flash>
      <.flash
        id="server-error"
        dismissible={false}
        kind={:error}
        title="Ocurrió un error"
        phx-disconnected={
          JS.show(to: ".phx-server-error #server-error")
          |> JS.remove_attribute("hidden", to: ".phx-server-error #server-error")
        }
        phx-connected={
          JS.hide(to: "#server-error") |> JS.set_attribute({"hidden", ""}, to: "#server-error")
        }
        hidden
      >
        Intentando reconectar…
      </.flash>
    </div>
    """
  end
end
