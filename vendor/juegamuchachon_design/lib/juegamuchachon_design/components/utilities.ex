defmodule JuegamuchachonDesign.Components.Utilities do
  @moduledoc "Pure utility presentation. Host authorizes reads, formats values and supplies native actions."
  use Phoenix.Component
  import JuegamuchachonDesign.Components.UI

  attr :wallet, :map, required: true
  attr :rest, :global
  slot :current_details
  slot :history_details
  slot :current_commands
  slot :forms
  slot :history_commands

  def activity(assigns) do
    ~H"""
    <article class="utility-page" aria-labelledby="activity-title" {@rest}>
      <h1 id="activity-title">Chapitas de prueba</h1>
      <p class="lede">
        Gratuitas, simuladas y sin valor monetario. No se compran, canjean, retiran como dinero real ni se convierten posteriormente en chapitas con valor monetario o bolívares reales.
      </p>
      <p>Referencia simulada: 1 chapita = Bs 1. No se transfiere dinero real.</p>
      <div class="utility-grid">
        <section class="utility-panel" aria-labelledby="balance-title">
          <h2 id="balance-title">Saldo y solicitudes actuales</h2>
          <%= if @current_details != [] do %>
            {render_slot(@current_details)}
          <% else %>
            <.feedback notice={@wallet.current_notice} />
            <.facts facts={@wallet.balance_facts} />
            <p class="help">{@wallet.balance_note}</p>
            <p>{@wallet.pending_note}</p>
            <ul class="utility-list" aria-label="Solicitudes recientes">
              <li :for={row <- @wallet.statuses}>
                <p class="utility-name">{row.title}</p><p>{row.detail}</p>
              </li>
            </ul>
          <% end %>
          <div class="utility-actions">{render_slot(@current_commands)}</div>
        </section>
        <section class="utility-panel" aria-label="Operaciones con chapitas de prueba">
          {render_slot(@forms)}
        </section>
      </div>
      <section class="utility-panel" aria-labelledby="activity-history-title">
        <h2 id="activity-history-title">Movimientos</h2>
        <%= if @history_details != [] do %>
          {render_slot(@history_details)}
        <% else %>
          <.feedback notice={@wallet.history_notice} />
          <p>{@wallet.history_note}</p><p class="help">{@wallet.history_freshness}</p>
          <ul class="utility-list" aria-label="Página de movimientos">
            <li :for={row <- @wallet.movements}>
              <p class="utility-name">{row.title}</p><p>{row.detail}</p>
              <p :if={row[:reference]} class="help utility-reference">{row.reference}</p>
              <a :if={row[:href]} href={row.href} class="text-link">Ver resultado y comisión</a>
            </li>
          </ul>
        <% end %>
        <div class="utility-actions">{render_slot(@history_commands)}</div>
      </section>
    </article>
    """
  end

  attr :result, :map, required: true
  attr :rest, :global
  slot :reading
  slot :participants
  slot :settlement
  attr :actions, :list, default: []
  slot :commands
  slot :instructions

  def receipt(assigns) do
    ~H"""
    <article class="utility-page" aria-labelledby="receipt-title" {@rest}>
      <p class="eyebrow">{@result.identity_label}</p>
      <h1 id="receipt-title">Resultado de la partida</h1>
      <p>Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje.</p>
      <%= if @reading != [] do %>
        {render_slot(@reading)}
      <% else %>
        <.feedback notice={@result.notice} />
        <p class="utility-state" role="status">{@result.status_label}</p>
        <p>{@result.points_label}</p>
      <% end %>
      <div class="utility-grid">
        <section class="utility-panel" aria-labelledby="result-players-title">
          <h2 id="result-players-title">Clasificación de participantes</h2>
          <%= if @participants != [] do %>
            {render_slot(@participants)}
          <% else %>
            <p class="help">{@result.participant_note}</p>
            <ul class="utility-list" aria-label="Participantes de esta partida">
              <li :for={player <- @result.players}>
                <p class="utility-name">{player.name}{if player.own, do: " · Tú"}</p>
                <p>{player.place_label} · {player.points_label}</p>
                <.facts facts={player.facts} />
                <p>{player.interpretation}</p>
              </li>
            </ul>
          <% end %>
        </section>
        <section class="utility-panel" aria-labelledby="receipt-own-title">
          <h2 id="receipt-own-title">Tu entrada y liquidación</h2>
          <%= if @settlement != [] do %>
            {render_slot(@settlement)}
          <% else %>
            <.facts facts={@result.facts} />
            <p>{@result.finality_note}</p>
          <% end %>
          {render_slot(@instructions)}
        </section>
      </div>
      <p :if={@result[:freshness]} class="help">{@result.freshness}</p>
      <p>
        El Neto provisional durante una partida puede cambiar; no es premio liquidado ni saldo disponible. El beneficio de una partida no equivale al ranking acumulado.
      </p>
      <div class="utility-actions">
        {render_slot(@commands)}<.action :for={action <- @actions} action={action} />
      </div>
    </article>
    """
  end

  attr :ranking, :map, required: true
  attr :rest, :global
  slot :reading
  slot :standings
  slot :private_result
  attr :actions, :list, default: []
  slot :filters
  slot :commands

  def ranking(assigns) do
    ~H"""
    <article class="utility-page" aria-labelledby="ranking-title" {@rest}>
      <h1 id="ranking-title">{@ranking.title}</h1>
      <p class="lede">
        Beneficio neto acumulado: Premio menos Entrada de partidas elegibles liquidadas.
      </p>
      <p>Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje. No son Bs reales.</p>
      {render_slot(@filters)}
      <%= if @reading != [] do %>
        {render_slot(@reading)}
      <% else %>
        <.feedback notice={@ranking.notice} />
      <% end %>
      <%= if @standings != [] do %>
        {render_slot(@standings)}
      <% else %>
        <section class="utility-panel" aria-labelledby="ranking-scope-title">
          <h2 id="ranking-scope-title">{@ranking.period_label}</h2>
          <p>{@ranking.scope_label}</p><p>{@ranking.history_label}</p>
          <p class="help">{@ranking.freshness}</p>
          <p>{@ranking.counts_label}</p>
          <p>
            Solo aparecen beneficios acumulados positivos tras sumar ganancias y pérdidas. Los empates comparten puesto. El premio ya refleja la comisión. Recargas y retiros no cuentan.
          </p>
          <p class="help">
            Las partidas cuentan por fecha de finalización. Una liquidación posterior o corrección puede cambiar un período anterior. Son cuentas, no personas únicas ni probabilidades.
          </p>
          <p :if={@ranking.empty_label} role="status">{@ranking.empty_label}</p>
          <ol class="utility-list" aria-label="Los diez primeros con beneficio positivo">
            <li :for={row <- @ranking.rows}>
              <p class="utility-name">{row.name}</p><p>{row.place_label}</p>
              <.facts facts={row.facts} />
            </li>
          </ol>
        </section>
      <% end %>
      <%= if @private_result != [] do %>
        {render_slot(@private_result)}
      <% else %>
        <section :if={@ranking.own} class="utility-panel" aria-labelledby="ranking-own-title">
          <h2 id="ranking-own-title">Tu resultado privado</h2>
          <p class="utility-name">{@ranking.own.name}</p>
          <p>{@ranking.own.state_label}</p><.facts facts={@ranking.own.facts} />
          <p class="help">Este resultado privado corresponde a tu cuenta y a esta selección.</p>
        </section>
      <% end %>
      <div class="utility-actions">
        {render_slot(@commands)}<.action :for={action <- @actions} action={action} />
      </div>
    </article>
    """
  end

  attr :facts, :list, required: true

  def facts(assigns) do
    ~H"""
    <dl class="utility-facts">
      <div :for={fact <- @facts}>
        <dt>{fact.label}</dt><dd>{fact.value}</dd>
      </div>
    </dl>
    """
  end

  attr :notice, :map, default: nil

  defp feedback(assigns) do
    ~H"""
    <.notice :if={@notice} message={@notice.message} kind={@notice.kind} />
    """
  end
end
