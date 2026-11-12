defmodule JuegamuchachonDesign.Components.Shell do
  use Phoenix.Component
  attr :navigation, :list, required: true
  attr :user, :map, default: nil
  attr :brand_href, :string, required: true
  slot :inner_block, required: true

  def app(assigns) do
    ~H"""
    <a href="#main-content" class="skip-link">Ir al contenido</a>
    <header class="site-header">
      <div class="header-inner">
        <a href={@brand_href} class="brand" aria-label="Juegamuchachón, volver a juegos">
          <img src="/brand/wordmark.svg" alt="Juegamuchachón" width="280" height="45" />
        </a>
        <nav aria-label="Navegación principal" class="app-nav">
          <.link
            :for={link <- @navigation}
            href={link.href}
            method={link[:method] || "get"}
            aria-current={link[:current] && "page"}
          >{link.label}</.link>
        </nav>
        <p :if={@user} id={@user[:id]} class="header-user" title={@user.name}>{@user.name}</p>
      </div>
    </header>
    <main id="main-content" tabindex="-1" class="page">{render_slot(@inner_block)}</main>
    <footer class="site-footer">
      <p>Juega. Comparte. Pásala bien.</p>
      <p>Chapitas de prueba: gratis, simuladas y sin canje.</p>
    </footer>
    """
  end
end
