defmodule JuegamuchachonWeb.PlayerPresentation do
  @moduledoc "Phoenix-owned data, route and form bindings for the pinned design presentation."
  use Phoenix.Component
  alias JuegamuchachonDesign.Components.{Account, UI}
  alias Juegamuchachon.{Accounts.User, Catalog}
  import JuegamuchachonWeb.CoreComponents, only: [translate_error: 1]

  attr :title, :string, required: true
  attr :intro, :string, default: ""
  slot :inner_block, required: true

  def account(assigns) do
    assigns =
      assign(assigns, :account, %{
        title: assigns.title,
        intro: assigns.intro,
        facts: [],
        sections: [],
        forms: [],
        links: []
      })

    ~H"""
    <Account.page account={@account}>{render_slot(@inner_block)}</Account.page>
    """
  end

  attr :id, :any, default: nil
  attr :name, :any
  attr :value, :any
  attr :label, :string, required: true
  attr :type, :string, default: "text"
  attr :errors, :list, default: []
  attr :field, Phoenix.HTML.FormField

  attr :rest, :global,
    include: ~w(autocomplete disabled form maxlength minlength placeholder readonly required)

  def input(%{field: %Phoenix.HTML.FormField{} = field} = assigns) do
    errors =
      if Map.get(field.form.source, :action) == :insert or Phoenix.Component.used_input?(field),
        do: field.errors,
        else: []

    assigns
    |> assign(
      field: nil,
      id: assigns.id || field.id,
      errors: Enum.map(errors, &translate_error/1)
    )
    |> assign_new(:name, fn -> field.name end)
    |> assign_new(:value, fn -> field.value end)
    |> input()
  end

  def input(assigns) do
    field = %{
      id: assigns.id || String.replace(assigns.name, ~r/[^a-zA-Z0-9_]/, "_"),
      name: assigns.name,
      label: assigns.label,
      type: assigns.type,
      value:
        if(assigns.type == "checkbox",
          do: "true",
          else: Phoenix.HTML.Form.normalize_value(assigns.type, assigns[:value])
        ),
      errors: assigns[:errors] || [],
      autocomplete: assigns.rest[:autocomplete],
      readonly: assigns.rest[:readonly],
      checked:
        assigns.type == "checkbox" &&
          Phoenix.HTML.Form.normalize_value("checkbox", assigns[:value]),
      unchecked_value: if(assigns.type == "checkbox", do: "false")
    }

    assigns =
      assign(assigns,
        design_field: field,
        disabled: assigns.rest[:disabled] || false,
        rest: Map.drop(assigns.rest, [:disabled, :autocomplete, :readonly])
      )

    ~H"""
    <UI.field field={@design_field} disabled={@disabled} {@rest} />
    """
  end

  def navigation(nil),
    do: [
      %{label: "Catálogo", href: "/"},
      %{label: "Ranking de ganancias", href: "/ranking"},
      %{label: "Crear cuenta", href: "/users/register"},
      %{label: "Iniciar sesión", href: "/users/log-in"}
    ]

  def navigation(%{user: user}) do
    navigation(nil)
    |> Enum.take(2)
    |> Kernel.++(
      if(User.username_complete?(user),
        do: [],
        else: [%{label: "Elegir nombre de usuario", href: "/users/username"}]
      )
    )
    |> Kernel.++([
      %{label: "Mi cuenta", href: "/users/settings"},
      %{label: "Chapitas de prueba", href: "/saldo"}
    ])
    |> Kernel.++(
      if(user.role == :admin, do: [%{label: "Administración", href: "/admin"}], else: [])
    )
    |> Kernel.++([%{label: "Cerrar sesión", href: "/users/log-out", method: "delete"}])
  end

  def public_user(nil), do: nil
  def public_user(%{user: user}), do: %{name: User.public_name(user), id: "public-username"}

  def game(game) do
    practice = Catalog.available?(game, :practice)
    competition = Catalog.available?(game, :competition)
    {description, rules, icon} = game_copy(game)

    %{
      slug: game.slug,
      title: game.title,
      category: game.category,
      description: description,
      rules: rules,
      icon: icon,
      status:
        if(practice || competition,
          do: "Consulta las modalidades disponibles.",
          else: "Competición: No disponible · Práctica: No disponible"
        ),
      href: "/juegos/#{game.slug}",
      actions: [
        mode_action(game, :competition, competition),
        mode_action(game, :practice, practice)
      ],
      links:
        if(Catalog.snake_preview?(game),
          do: [%{label: "Consultar ranking histórico", href: "/ranking"}],
          else: []
        )
    }
  end

  def actions(game) do
    presentation = game(game)
    [competition, practice] = presentation.actions
    %{practice: practice, competition: competition}
  end

  defp mode_action(game, mode, available) do
    playable = Catalog.rebulu?(game) || Catalog.que_bolas?(game)

    label =
      case {mode, playable} do
        {:practice, true} -> "Practicar #{game.title}"
        {:competition, true} -> "Ver salas de #{game.title}"
        {:practice, false} -> "Iniciar práctica"
        {:competition, false} -> "Entrar a competición"
      end

    %{
      label: label,
      href: "/juegos/#{game.slug}/#{if(mode == :practice, do: "practica", else: "competicion")}",
      method: if(playable || Catalog.staging_example?(game), do: "post"),
      disabled: !available,
      status:
        if(!available,
          do:
            cond do
              !playable && !Catalog.staging_example?(game) ->
                if(mode == :practice,
                  do: "Práctica: No disponible",
                  else: "Competición: No disponible"
                )

              mode == :practice ->
                "Práctica cerrada para nuevos accesos."

              true ->
                "Competición: No disponible para nuevas entradas."
            end
        )
    }
  end

  defp game_copy(game) do
    cond do
      Catalog.rebulu?(game) ->
        {"Intercambia piezas vecinas, forma combinaciones y encadena cascadas.",
         "Tres minutos, tres etapas de dificultad y tableros privados en competición. Práctica a solas en tu navegador. Sin entrada, premios ni cambios en tus chapitas o ranking.",
         "hero-squares-2x2"}

      Catalog.que_bolas?(game) ->
        {"Apunta, une bolas iguales y libera los grupos que quedan sin apoyo.",
         "Tres minutos, tres etapas de descenso y tableros privados en competición. Práctica a solas en tu navegador. Sin entrada, premios ni cambios en tus chapitas o ranking.",
         "hero-sparkles"}

      Catalog.snake_preview?(game) ->
        {"Antes llamado Serpientes. Estamos preparando una futura versión de Culebreo. Aún no está disponible. Puedes consultar tus resultados anteriores y el ranking.",
         "Aún no está disponible. Puedes consultar tus resultados anteriores y el ranking.",
         "hero-arrow-path"}

      Catalog.staging_example?(game) ->
        {"Juego temporal para probar salas y partidas en staging.",
         "Muévete para sumar puntos; consulta las condiciones de cada sala antes de reservar tu entrada. Competición con chapitas de prueba. Práctica a solas con un bot, sin entrada ni premios.",
         "hero-beaker"}

      true ->
        {"Estamos preparando este juego. Aún no está disponible.",
         "Las reglas se publicarán cuando el juego esté disponible.", "hero-puzzle-piece"}
    end
  end
end
