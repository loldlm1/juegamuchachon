defmodule JuegamuchachonWeb.UsernameHTML do
  use JuegamuchachonWeb, :html

  def edit(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section class="mx-auto max-w-sm space-y-5">
        <h1 class="text-3xl font-bold">Elige tu nombre de usuario</h1>
        <p>
          Será tu nombre público en partidas y rankings. Elígelo antes de competir; no se podrá cambiar.
        </p>
        <p>Usa entre 3 y 20 letras de la A a la Z, números o guiones bajos.</p>
        <.form :let={f} for={@form} id="username_form" action={~p"/users/username"} method="post">
          <.input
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
      </section>
    </Layouts.app>
    """
  end
end
