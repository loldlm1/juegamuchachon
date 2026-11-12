defmodule JuegamuchachonWeb.OwnerOnboardingHTML do
  use JuegamuchachonWeb, :html

  def edit(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <PlayerPresentation.account title="Completa tu cuenta">
        <p>Lee y acepta los términos para continuar.</p>
        <a href={~p"/terminos"} class="text-link">Leer los términos</a>
        <.form
          :let={f}
          for={@form}
          id="owner_onboarding_form"
          action={~p"/users/onboarding"}
          method="post"
          class="account-form"
        >
          <input
            type="hidden"
            name="user[terms_version]"
            value={Juegamuchachon.Accounts.User.terms_version()}
          />
          <PlayerPresentation.input
            field={f[:accept_terms]}
            type="checkbox"
            label="Acepto los términos"
          />
          <.button>Aceptar términos</.button>
        </.form>
      </PlayerPresentation.account>
    </Layouts.player>
    """
  end

  def confirmation(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <PlayerPresentation.account title="Confirma tu correo">
        <p>
          Completa la confirmación del correo para continuar. Abre el enlace en este navegador con tu sesión iniciada.
        </p>
        <.form
          for={%{}}
          action={~p"/users/verification"}
          method="post"
          id="owner_confirmation_resend"
          class="account-form"
        >
          <.button>Reenviar verificación</.button>
        </.form>
      </PlayerPresentation.account>
    </Layouts.player>
    """
  end
end
