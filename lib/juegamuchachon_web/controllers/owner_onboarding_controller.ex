defmodule JuegamuchachonWeb.OwnerOnboardingController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.Accounts
  alias Juegamuchachon.Accounts.User

  plug :private_page

  def new(conn, _params) do
    user = conn.assigns.current_scope.user

    cond do
      User.eligible?(user) ->
        redirect(conn, to: if(user.role == :admin, do: "/admin", else: "/"))

      User.declarations_complete?(user) ->
        render(conn, :confirmation)

      true ->
        render(conn, :edit,
          form: Phoenix.Component.to_form(Ecto.Changeset.change(user), as: "user")
        )
    end
  end

  def update(conn, params) do
    attrs = if is_map(params["user"]), do: params["user"], else: %{}

    case Accounts.complete_onboarding(get_session(conn, :user_token), attrs) do
      {:ok, user} ->
        conn =
          if not User.email_verified?(user) do
            case Accounts.deliver_verification_instructions(
                   user,
                   &url(~p"/users/verify-email/#{&1}")
                 ) do
              {:ok, _} ->
                put_flash(
                  conn,
                  :info,
                  "Declaraciones guardadas. Confirma tu correo para continuar."
                )

              {:error, _} ->
                put_flash(
                  conn,
                  :error,
                  "No pudimos confirmar el envío del enlace. Espera al menos un minuto antes de solicitarlo de nuevo."
                )
            end
          else
            conn
          end

        conn
        |> put_session(:user_return_to, if(user.role == :admin, do: "/admin", else: "/"))
        |> redirect(to: ~p"/users/onboarding")

      {:error, %Ecto.Changeset{} = changeset} ->
        conn
        |> put_status(:unprocessable_entity)
        |> render(:edit,
          form: Phoenix.Component.to_form(%{changeset | action: :update}, as: "user")
        )

      {:error, _} ->
        conn
        |> put_flash(:error, "Inicia sesión para completar tu cuenta.")
        |> redirect(to: ~p"/users/log-in")
    end
  end

  defp private_page(conn, _), do: JuegamuchachonWeb.AdminAuth.no_store(conn)
end
