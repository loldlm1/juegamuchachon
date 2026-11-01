defmodule JuegamuchachonWeb.WalletLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Wallets, Money}

  def mount(_params, _session, socket) do
    if connected?(socket),
      do:
        Phoenix.PubSub.subscribe(
          Juegamuchachon.PubSub,
          "wallet:#{socket.assigns.current_scope.user.id}"
        )

    {:ok, load(socket) |> assign(:operation_id, Ecto.UUID.generate())}
  end

  def handle_info(:wallet_updated, socket), do: {:noreply, load(socket)}

  defp load(socket) do
    case Wallets.overview(socket.assigns.current_scope) do
      {:ok, overview} ->
        assign(socket, overview)

      {:error, _} ->
        socket
        |> put_flash(:error, "Confirma tu acceso para continuar.")
        |> redirect(to: ~p"/users/log-in")
    end
  end

  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash} current_scope={@current_scope}>
      <section class="space-y-6">
        <h1 class="text-3xl font-bold">Saldo de prueba</h1>
        <p>
          Gratuito y sin valor monetario. No se compra, canjea, retira como dinero real ni convierte posteriormente.
        </p>
        <dl class="grid grid-cols-2 gap-4">
          <div>
            <dt>Disponible</dt><dd id="available-balance" class="text-xl font-bold">
              {Money.format(@wallet.available_minor)}
            </dd>
          </div>
          <div>
            <dt>Reservado</dt><dd id="reserved-balance" class="text-xl font-bold">
              {Money.format(@wallet.reserved_minor)}
            </dd>
          </div>
        </dl>
        <.form for={%{}} as={:recharge} action={~p"/saldo/recargas"} id="recharge-form">
          <input type="hidden" name="recharge[operation_id]" value={@operation_id} />
          <label for="recharge-amount">Importe en Bs</label>
          <input
            id="recharge-amount"
            name="recharge[amount]"
            class="input block"
            inputmode="decimal"
            maxlength="16"
            placeholder="0,00"
            required
          />
          <button class="btn btn-primary mt-3">Recarga simulada gratuita</button>
        </.form>
        <section aria-label="Movimientos de saldo">
          <h2 class="text-xl font-semibold">Movimientos</h2>
          <p>Últimos 100 movimientos. Nueva cuenta: Bs 0,00 disponibles y reservados.</p>
          <p :if={@operations == []}>Todavía no hay movimientos.</p>
          <ul class="space-y-3">
            <li :for={operation <- @operations}>
              <span>Recarga simulada</span>
              · {Money.format(operation.amount_minor)} · Completada
              <small class="block">{operation.id}</small>
            </li>
          </ul>
        </section>
      </section>
    </Layouts.app>
    """
  end
end
