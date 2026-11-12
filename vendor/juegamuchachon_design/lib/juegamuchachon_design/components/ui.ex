defmodule JuegamuchachonDesign.Components.UI do
  use Phoenix.Component
  attr :message, :string, required: true
  attr :kind, :string, default: "info"

  def notice(assigns) do
    ~H"""
    <p
      class={["notice", @kind == "error" && "notice-error"]}
      role={if @kind == "error", do: "alert", else: "status"}
    >
      {@message}
    </p>
    """
  end

  attr :field, :map, required: true
  attr :disabled, :boolean, default: false
  attr :rest, :global, include: ~w(autocomplete readonly required minlength maxlength)

  def field(assigns) do
    errors = assigns.field[:errors] || List.wrap(assigns.field[:error])
    error_id = if errors != [], do: assigns.field.id <> "-errors"
    hint_id = if assigns.field[:hint], do: assigns.field[:hint_id] || assigns.field.id <> "-help"

    described_by =
      [assigns.rest[:"aria-describedby"], hint_id, error_id]
      |> Enum.reject(&is_nil/1)
      |> Enum.uniq()
      |> Enum.join(" ")

    assigns =
      assign(assigns,
        errors: errors,
        error_id: error_id,
        hint_id: hint_id,
        described_by: if(described_by != "", do: described_by),
        rest: Map.delete(assigns.rest, :"aria-describedby")
      )

    ~H"""
    <div class={["field", @field.type == "checkbox" && "field-checkbox"]}>
      <label for={@field.id}>{@field.label}</label>
      <input
        :if={@field.type == "checkbox" && @field[:unchecked_value]}
        type="hidden"
        name={@field[:name] || @field.id}
        value={@field.unchecked_value}
        disabled={@disabled}
      />
      <input
        type={@field.type}
        name={@field[:name] || @field.id}
        id={@field.id}
        value={@field[:value]}
        class={if @field.type == "checkbox", do: "checkbox", else: "input w-full"}
        autocomplete={@field[:autocomplete] || "off"}
        spellcheck="false"
        readonly={@field[:readonly]}
        checked={@field[:checked]}
        disabled={@disabled}
        required={@field[:required]}
        minlength={@field[:minlength]}
        maxlength={@field[:maxlength]}
        aria-invalid={@errors != [] && "true"}
        aria-describedby={@described_by}
        {@rest}
      />
      <p :if={@field[:hint]} id={@hint_id} class="help">{@field.hint}</p>
      <div :if={@errors != []} id={@error_id}>
        <p :for={error <- @errors} class="field-error">{error}</p>
      </div>
    </div>
    """
  end

  attr :action, :map, required: true
  attr :kind, :string, default: "outline"

  def action(assigns) do
    ~H"""
    <.form
      :if={@action[:method] == "post"}
      for={%{}}
      action={@action.href}
      method="post"
    >
      <button type="submit" disabled={@action.disabled} class={["btn", "btn-" <> @kind]}>{@action.label}</button>
    </.form>
    <button
      :if={@action.disabled && @action[:method] != "post"}
      type="button"
      disabled
      class={["btn", "btn-" <> @kind]}
    >{@action.label}</button>
    <a
      :if={!@action.disabled && @action[:method] != "post"}
      href={@action.href}
      class={["btn", "btn-" <> @kind]}
    >{@action.label}</a>
    """
  end
end
