defmodule JuegamuchachonWeb.UsernameHTML do
  use JuegamuchachonWeb, :html

  def edit(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <PlayerPresentation.account title="Elige tu nombre de usuario">
        <p>
          Será tu nombre público en partidas y rankings. Elígelo antes de competir; no se podrá cambiar.
        </p>
        <p>Usa entre 3 y 20 letras de la A a la Z, números o guiones bajos.</p>
        <.form
          :let={f}
          for={@form}
          id="username_form"
          action={~p"/users/username"}
          method="post"
          class="account-form"
        >
          <PlayerPresentation.input
            field={f[:username]}
            type="text"
            label="Nombre de usuario"
            autocomplete="username"
            minlength="3"
            maxlength="20"
            spellcheck="false"
            required
          />
          <.button>Guardar nombre de usuario</.button>
        </.form>
      </PlayerPresentation.account>
    </Layouts.player>
    """
  end
end
