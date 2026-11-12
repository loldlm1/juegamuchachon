defmodule JuegamuchachonDesign.Components.Discovery do
  use Phoenix.Component
  import JuegamuchachonDesign.Components.UI
  attr :games, :list, required: true
  attr :notice, :map, default: nil

  attr :title, :string, default: "Tu próxima jugada"

  def catalog(assigns) do
    ~H"""
    <section aria-labelledby="catalog-title">
      <div class="welcome">
        <div>
          <p class="eyebrow">ENCUENTRA TU ESPACIO</p><h1 id="catalog-title">{@title}</h1><p class="lede">
            Descubre los juegos, conoce sus reglas y elige tu próximo reto, a tu ritmo.
          </p>
        </div>
        <img src="/brand/mascot.webp" width="640" height="427" alt="" class="welcome-mascot" />
      </div>
      <.notice :if={@notice} message={@notice.message} kind={@notice.kind} />
      <div class="catalog-grid">
        <article :for={game <- @games} id={"game-" <> game.slug} class="game-card">
          <div class="game-placeholder" aria-hidden="true">
            <span class={game.icon}></span><span>Ilustración pendiente de integración</span>
          </div>
          <div class="game-card-copy">
            <p class="eyebrow">{game.category}</p><h2>{game.title}</h2><p>{game.description}</p><p class="availability">
              {game.status}
            </p>
            <div :for={action <- game[:actions] || []}>
              <.action action={action} kind="primary" />
              <p :if={action[:status]} class="availability">{action.status}</p>
            </div>
            <a :for={link <- game[:links] || []} href={link.href} class="text-link">{link.label}</a>
            <a href={game.href} class="btn btn-outline">{"Ver " <> game.title}</a>
          </div>
        </article>
      </div>
    </section>
    """
  end

  attr :game, :map, required: true
  attr :back_href, :string, required: true
  attr :actions, :map, required: true

  def information(assigns) do
    ~H"""
    <article class="game-information">
      <a href={@back_href} class="text-link">← Volver a juegos</a>
      <p class="eyebrow">{@game.category}</p><h1>{@game.title}</h1><p class="lede">
        {@game.description}
      </p>
      <p class="availability">{@game.status}</p>
      <section class="content-panel">
        <h2>Cómo se juega</h2><p>{@game.rules}</p>
      </section>
      <div class="mode-grid">
        <section class="content-panel">
          <h2>Práctica</h2><p>
            Requiere iniciar sesión; puedes practicar aunque tu correo aún no esté confirmado. Sin entrada, premios ni cambios en tus chapitas o ranking.
          </p><.action action={@actions.practice} kind="primary" />
        </section>
        <section class="content-panel">
          <h2>Competición</h2><p>
            Requiere correo confirmado. Revisa siempre las condiciones de la sala antes de reservar una entrada con chapitas de prueba.
          </p><.action action={@actions.competition} kind="outline" />
        </section>
      </div>
    </article>
    """
  end
end
