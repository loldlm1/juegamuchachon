defmodule JuegamuchachonWeb.AdminHTML do
  use JuegamuchachonWeb, :html

  def enroll(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Configurar Authenticator</h1>
      <p>Protege la administración con una aplicación compatible con códigos de un solo uso.</p>
      <%= if @setup do %>
        <p>
          Escanea el código QR con tu aplicación Authenticator. La configuración caduca en cinco minutos.
        </p>
        <%!-- Supplement the encoder's two-module quiet zone on every side. --%>
        <div class="my-4 w-fit max-w-full bg-white p-6">
          <img
            id="mfa-setup-qr"
            src={enrollment_qr(@setup.uri)}
            alt="Código QR para configurar Authenticator"
            width="256"
            height="256"
            class="block h-auto w-64 max-w-full"
          />
        </div>
        <p>También puedes agregar esta clave manualmente o abrir una aplicación compatible.</p>
        <code id="mfa-setup-key" class="block break-all my-4">{@setup.key}</code>
        <a id="mfa-setup-uri" href={@setup.uri}>Abrir aplicación Authenticator</a>
        <.form for={%{}} as={:mfa} id="mfa-enrollment-form" action={~p"/admin/mfa/enroll"}>
          <.input
            id="mfa-code"
            name="mfa[code]"
            value=""
            type="text"
            label="Código de Authenticator"
            inputmode="numeric"
            autocomplete="one-time-code"
            pattern="[0-9]{6}"
            maxlength="6"
            required
          />
          <.button>Confirmar Authenticator</.button>
        </.form>
      <% else %>
        <.form for={%{}} id="mfa-start-form" action={~p"/admin/mfa/start"}>
          <.button>Preparar Authenticator</.button>
        </.form>
      <% end %>
    </Layouts.app>
    """
  end

  defp enrollment_qr(uri) do
    svg = uri |> EQRCode.encode() |> EQRCode.svg(width: 256)
    "data:image/svg+xml;base64," <> Base.encode64(svg)
  end

  def challenge(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Verificación de administración</h1>
      <p>Introduce un código nuevo de tu aplicación Authenticator para continuar.</p>
      <.form for={%{}} as={:mfa} id="mfa-challenge-form" action={~p"/admin/mfa/challenge"}>
        <.input
          id="mfa-code"
          name="mfa[code]"
          value=""
          type="text"
          label="Código de Authenticator"
          inputmode="numeric"
          autocomplete="one-time-code"
          pattern="[0-9]{6}"
          maxlength="6"
          required
        />
        <.button>Verificar código</.button>
      </.form>
      <.link href={~p"/admin/mfa/recovery"}>Usar un código de recuperación</.link>
    </Layouts.app>
    """
  end

  def recovery_codes(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Guarda tus códigos de recuperación</h1>
      <p>Se muestran una sola vez. Guárdalos en un lugar privado, fuera de este dispositivo.</p>
      <p>Cada código se usa una sola vez. Estos códigos reemplazan todos los anteriores.</p>
      <ul id="mfa-recovery-codes" class="font-mono my-4">
        <li :for={code <- @codes}>{code}</li>
      </ul>
      <.link href={~p"/admin"}>Continuar a administración</.link>
    </Layouts.app>
    """
  end

  def recovery(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <h1 class="text-2xl font-bold">Recuperar acceso de administración</h1>
      <p>
        Usa uno de tus códigos guardados. Se cerrarán las sesiones anteriores y deberás configurar un nuevo Authenticator.
      </p>
      <.form for={%{}} as={:recovery} id="mfa-recovery-form" action={~p"/admin/mfa/recovery"}>
        <.input
          id="recovery-code"
          name="recovery[code]"
          value=""
          type="text"
          label="Código de recuperación"
          maxlength="64"
          autocomplete="off"
          spellcheck="false"
          required
        />
        <.button>Verificar recuperación</.button>
      </.form>
      <p>
        Tendrás cinco minutos para completar la configuración. Si caduca, puedes volver a intentarlo con otro código guardado que no hayas usado.
      </p>
    </Layouts.app>
    """
  end
end
