defmodule JuegamuchachonDesign.Components.Account do
  use Phoenix.Component
  import JuegamuchachonDesign.Components.UI
  attr :account, :map, required: true

  slot :inner_block

  def page(assigns) do
    ~H"""
    <section class="account-layout" aria-labelledby="account-heading">
      <aside class="account-intro">
        <p class="eyebrow">MI CUENTA</p><h1 id="account-heading">{@account.title}</h1><p class="lede">
          {@account.intro}
        </p><img src="/brand/mascot-small.webp" width="160" height="107" alt="" /><p class="account-boundary">
          Puedes explorar y practicar sin confirmar el correo. Para competir y usar operaciones con chapitas, confirma tu correo.
        </p>
      </aside>
      <div class="account-card">
        <.notice
          :if={@account[:notice]}
          message={@account.notice.message}
          kind={@account.notice.kind}
        />
        <dl :if={@account.facts != []} class="account-facts">
          <div :for={fact <- @account.facts}>
            <dt>{fact.label}</dt><dd id={fact[:id]}>{fact.value}</dd>
          </div>
        </dl>
        <section :for={section <- @account.sections} class="account-section">
          <h2>{section.title}</h2><p>{section.copy}</p>
        </section>
        <form
          :for={form <- @account.forms}
          id={form.id}
          action={form.action}
          method="post"
          class="account-form"
        >
          <h2>{form.title}</h2>
          <.field :for={field <- form.fields} field={field} disabled={form.disabled} />
          <p :if={form[:help]} class="help">{form.help}</p>
          <button type="submit" class="btn btn-primary" disabled={form.disabled}>{form.submit}</button>
        </form>
        {render_slot(@inner_block)}
        <nav aria-label="Opciones de cuenta" class="account-actions">
          <a :for={link <- @account.links} href={link.href} class="text-link">{link.label}</a>
        </nav>
      </div>
    </section>
    """
  end
end
