defmodule JuegamuchachonDesign.Components.Rooms do
  @moduledoc "Transferable room presentation. Callers own authorization, saved terms, formatting and commands."
  use Phoenix.Component
  import JuegamuchachonDesign.Components.UI

  attr :title, :string, required: true
  attr :intro, :string, required: true
  attr :back_href, :string, required: true
  attr :offers, :list, required: true
  attr :notice, :map, default: nil

  def selection(assigns) do
    ~H"""
    <section aria-labelledby="room-selection-title">
      <a href={@back_href} class="text-link">← Volver al juego</a>
      <p class="eyebrow">PRIMERO REVISA, DESPUÉS RESERVA</p>
      <h1 id="room-selection-title">{@title}</h1><p class="lede">{@intro}</p>
      <.notice :if={@notice} message={@notice.message} kind={@notice.kind} />
      <div class="room-offers">
        <article :for={offer <- @offers} id={offer.id} class="room-offer">
          <p class="eyebrow">{offer.status}</p><h2>{offer.name}</h2>
          <p>{offer.game_title} · {offer.release}</p>
          <dl class="room-facts">
            <div>
              <dt>Ocupación</dt><dd>{offer.occupancy}</dd>
            </div>
            <div>
              <dt>Entrada</dt><dd>{offer.entry}</dd>
            </div>
          </dl>
          <.action action={offer.inspect_action} />
        </article>
      </div>
    </section>
    """
  end

  attr :room, :map, required: true
  attr :back_href, :string, required: true
  attr :actions, :list, default: []
  slot :commands
  slot :instructions
  attr :rest, :global

  def conditions(assigns) do
    ~H"""
    <article aria-labelledby="room-conditions-title" {@rest}>
      <a href={@back_href} class="text-link">← Volver a las salas</a>
      <p class="eyebrow">{@room.game_title} · {@room.release}</p>
      <h1 id="room-conditions-title">Condiciones de la sala</h1>
      <p class="room-name">{@room.name}</p><p class="availability">{@room.status}</p>
      <.notice :if={@room[:notice]} message={@room.notice.message} kind={@room.notice.kind} />
      <div class="room-layout">
        <div>
          {render_slot(@instructions)}
          <section :for={section <- @room.sections} class="content-panel">
            <h2>{section.title}</h2><p :for={paragraph <- section.paragraphs}>{paragraph}</p>
          </section>
          <section :if={@room[:schedule]} class="content-panel room-schedule">
            <h2>Premios según el plantel real</h2>
            <p>
              Premios del primer al último puesto, en chapitas de prueba. Se aplica la fila del plantel fijado al inicio.
            </p>
            <.facts facts={@room.schedule} />
          </section>
        </div>
        <aside class="room-summary" aria-label="Resumen de condiciones guardadas">
          <h2>Antes de reservar</h2><.facts facts={@room.facts} />
          <p class="help">Leer estas condiciones no reserva una entrada ni una plaza.</p>
          <div class="room-actions">
            <%= if @commands != [] do %>
              {render_slot(@commands)}
            <% else %>
              <.action :for={action <- @actions} action={action} kind="primary" />
            <% end %>
          </div>
        </aside>
      </div>
    </article>
    """
  end

  attr :lobby, :map, required: true
  attr :back_href, :string, required: true
  attr :actions, :list, default: []
  slot :commands
  attr :rest, :global

  def lobby(assigns) do
    ~H"""
    <article aria-labelledby="lobby-title" {@rest}>
      <a href={@back_href} class="text-link">← Volver a las salas</a>
      <p class="eyebrow">{@lobby.phase_label}</p><h1 id="lobby-title">{@lobby.title}</h1>
      <p class="room-name">{@lobby.name}</p>
      <.notice :if={@lobby[:notice]} message={@lobby.notice.message} kind={@lobby.notice.kind} />
      <div class="room-layout">
        <section class="room-roster" aria-labelledby="roster-title">
          <h2 id="roster-title">{@lobby.roster_title}</h2>
          <p :if={@lobby[:roster_note]} class="help">{@lobby.roster_note}</p>
          <ul :if={@lobby.rows != []} class="room-members">
            <li :for={row <- @lobby.rows} id={row.row_key}>
              <p class="member-name">{row.name}{if row.is_self, do: " · Tú"}</p>
              <p class="member-state">
                {row.connection_label}<span :if={row[:ready_label]}> · {row.ready_label}</span>
              </p>
            </li>
          </ul>
          <.facts facts={@lobby.counts} />
          <p :if={@lobby[:countdown]} id={@lobby[:countdown_id]} class="room-countdown" role="status">
            {@lobby.countdown}
          </p>
          <p class="help">{@lobby.participation_note}</p>
          <div :if={@lobby[:placeholder]} class="room-placeholder">{@lobby.placeholder}</div>
        </section>
        <aside class="room-summary" aria-label="Tu participación">
          <h2>Tu participación</h2><p class="availability">{@lobby.entry_state}</p>
          <.facts facts={@lobby.balance_facts} />
          <a href={@lobby.conditions_href} class="text-link">Consultar condiciones guardadas</a>
          <div class="room-actions">
            <%= if @commands != [] do %>
              {render_slot(@commands)}
            <% else %>
              <.action :for={action <- @actions} action={action} />
            <% end %>
          </div>
        </aside>
      </div>
    </article>
    """
  end

  attr :facts, :list, required: true

  def facts(assigns) do
    ~H"""
    <dl class="room-facts">
      <div :for={fact <- @facts}>
        <dt>{fact.label}</dt><dd>{fact.value}</dd>
      </div>
    </dl>
    """
  end
end
