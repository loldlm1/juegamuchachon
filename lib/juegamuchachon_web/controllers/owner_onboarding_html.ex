defmodule JuegamuchachonWeb.OwnerOnboardingHTML do
  use JuegamuchachonWeb, :html

  def edit(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section class="mx-auto max-w-sm space-y-5">
        <h1 class="text-3xl font-bold">Completa tu cuenta</h1>
        <p>Lee los términos y confirma estas declaraciones para continuar.</p>
        <a href={~p"/terminos"}>Leer los términos</a>
        <.form
          :let={f}
          for={@form}
          id="owner_onboarding_form"
          action={~p"/users/onboarding"}
          method="post"
        >
          <input
            type="hidden"
            name="user[terms_version]"
            value={Juegamuchachon.Accounts.User.terms_version()}
          />
          <.input field={f[:accept_terms]} type="checkbox" label="Acepto los términos" />
          <.input
            field={f[:adult_declaration]}
            type="checkbox"
            label="Declaro que tengo 18 años o más"
          />
          <.button>Guardar declaraciones</.button>
        </.form>
      </section>
    </Layouts.app>
    """
  end

  def confirmation(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section class="mx-auto max-w-sm space-y-5">
        <h1 class="text-3xl font-bold">Confirma tu correo</h1>
        <p>
          Completa la confirmación del correo para continuar. Abre el enlace en este navegador con tu sesión iniciada.
        </p>
        <.form for={%{}} action={~p"/users/verification"} method="post" id="owner_confirmation_resend">
          <.button>Reenviar verificación</.button>
        </.form>
      </section>
    </Layouts.app>
    """
  end
end
