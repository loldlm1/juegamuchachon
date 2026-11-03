defmodule JuegamuchachonWeb.WalletController do
  use JuegamuchachonWeb, :controller
  alias Juegamuchachon.{Wallets, RateLimit}
  alias JuegamuchachonWeb.WalletForm

  def withdraw(conn, %{"withdrawal" => attrs}) when is_map(attrs) do
    scope = conn.assigns.current_scope

    if RateLimit.allow?({:simulated_withdrawal, scope.user.id}, 20) do
      case Juegamuchachon.Payments.request_withdrawal(scope, attrs) do
        {:ok, _} ->
          conn
          |> put_flash(
            :info,
            "Retiro simulado recibido. Consulta su estado. No se transfiere dinero real."
          )
          |> redirect(to: ~p"/saldo")

        {:error, :insufficient_funds} ->
          conn |> put_flash(:error, "Saldo disponible insuficiente.") |> redirect(to: ~p"/saldo")

        {:error, :invalid_amount} ->
          invalid_amount(conn, "withdrawal", attrs)

        {:error, _} ->
          conn
          |> put_flash(:error, "Operación inválida. Revisa la solicitud.")
          |> redirect(to: ~p"/saldo")
      end
    else
      conn |> put_status(:too_many_requests) |> text("Demasiados intentos. Intenta más tarde.")
    end
  end

  def withdraw(conn, _),
    do: conn |> put_status(:unprocessable_entity) |> text("Solicitud inválida.")

  def recharge(conn, %{"recharge" => attrs}) when is_map(attrs) do
    scope = conn.assigns.current_scope

    if RateLimit.allow?({:simulated_recharge, scope.user.id}, 20) do
      case Wallets.recharge(scope, attrs) do
        {:ok, %{operation: %{status: "completed"}}} ->
          conn
          |> put_flash(:info, "Recarga simulada completada. No se transfirió dinero real.")
          |> redirect(to: ~p"/saldo")

        {:ok, %{operation: %{status: "pending"}}} ->
          conn
          |> put_flash(
            :info,
            "Recarga simulada pendiente. El saldo se acredita solo al confirmarse."
          )
          |> redirect(to: ~p"/saldo")

        {:ok, %{operation: %{status: "failed"}}} ->
          conn
          |> put_flash(:error, "Recarga simulada fallida. No se acreditó saldo.")
          |> redirect(to: ~p"/saldo")

        {:error, :invalid_amount} ->
          invalid_amount(conn, "recharge", attrs)

        {:error, _} ->
          conn
          |> put_flash(:error, "Operación inválida. Revisa la solicitud.")
          |> redirect(to: ~p"/saldo")
      end
    else
      conn |> put_status(:too_many_requests) |> text("Demasiados intentos. Intenta más tarde.")
    end
  end

  def recharge(conn, _params),
    do: conn |> put_status(:unprocessable_entity) |> text("Solicitud inválida.")

  defp invalid_amount(conn, kind, attrs) do
    conn
    |> put_flash(:error, WalletForm.amount_error(kind))
    |> put_flash(:wallet_amount_error, %{
      "kind" => kind,
      "amount" => WalletForm.amount_value(attrs["amount"]),
      "operation_id" => WalletForm.operation_id(attrs["operation_id"])
    })
    |> redirect(to: ~p"/saldo")
  end
end
