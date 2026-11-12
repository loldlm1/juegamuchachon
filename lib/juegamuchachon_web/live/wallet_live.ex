defmodule JuegamuchachonWeb.WalletLive do
  use JuegamuchachonWeb, :live_view
  alias Juegamuchachon.{Wallets, Money}
  alias JuegamuchachonWeb.WalletForm

  def mount(_params, session, socket) do
    if connected?(socket),
      do:
        Phoenix.PubSub.subscribe(
          Juegamuchachon.PubSub,
          "wallet:#{socket.assigns.current_scope.user.id}"
        )

    rejected = Phoenix.Flash.get(socket.assigns.flash, :wallet_amount_error)

    socket = %{
      socket
      | private:
          Map.merge(socket.private, %{
            wallet_token: session["user_token"],
            wallet_owner: socket.assigns.current_scope.user.id,
            wallet_watch: [],
            wallet_recent_watch: [],
            wallet_retry: nil
          })
    }

    socket =
      socket
      |> assign(
        history: nil,
        current: nil,
        operations: [],
        settlements: %{},
        history_state: :unavailable,
        current_state: :unavailable
      )
      |> load_history(nil)
      |> assign(:recharge, amount_form("recharge", rejected))
      |> assign(:withdrawal, amount_form("withdrawal", rejected))

    {:ok, if(connected?(socket), do: clear_flash(socket, :wallet_amount_error), else: socket)}
  end

  def handle_info(:wallet_updated, socket) do
    if socket.assigns.history &&
         (socket.assigns.history.first > 1 or socket.assigns.history_state != :confirmed),
       do: {:noreply, load_current(socket)},
       else: {:noreply, load_history(socket, nil)}
  end

  def handle_info(_, socket), do: {:noreply, socket}

  def handle_event(event, params, socket)
      when event in [
             "wallet_older",
             "wallet_refresh",
             "wallet_history_retry",
             "wallet_current_refresh"
           ] do
    if params == %{} or params == %{"value" => ""} do
      if Juegamuchachon.RateLimit.allow?({:wallet_read, socket.private.wallet_owner}, 60) do
        socket =
          case event do
            "wallet_refresh" ->
              load_history(socket, nil)

            "wallet_history_retry" ->
              load_history(socket, socket.private.wallet_retry)

            "wallet_current_refresh" ->
              load_current(socket)

            "wallet_older" ->
              if socket.assigns.history && socket.assigns.history.next_cursor,
                do: load_history(socket, socket.assigns.history.next_cursor),
                else: socket
          end

        {:noreply, socket}
      else
        {:noreply, put_flash(socket, :error, "Demasiados intentos. Intenta más tarde.")}
      end
    else
      {:noreply, put_flash(socket, :error, "Solicitud de consulta inválida.")}
    end
  end

  def handle_event("validate_" <> kind, params, socket)
      when kind in ["recharge", "withdrawal"] and is_map(params) do
    key = if kind == "recharge", do: :recharge, else: :withdrawal
    attrs = params[kind]
    amount = if is_map(attrs), do: attrs["amount"]
    state = socket.assigns[key]

    errors =
      if match?({:ok, _}, WalletForm.parse_amount(kind, amount)), do: [], else: state.errors

    socket =
      assign(socket, key, %{state | amount: WalletForm.amount_value(amount), errors: errors})

    socket =
      if state.errors != [] and errors == [] and
           Phoenix.Flash.get(socket.assigns.flash, :error) == WalletForm.amount_error(kind),
         do: clear_flash(socket, :error),
         else: socket

    {:noreply, socket}
  end

  def handle_event("validate_" <> kind, _params, socket)
      when kind in ["recharge", "withdrawal"],
      do: {:noreply, socket}

  defp amount_form(kind, %{"kind" => kind} = rejected) do
    %{
      amount: WalletForm.amount_value(rejected["amount"]),
      operation_id: WalletForm.operation_id(rejected["operation_id"]),
      errors: [WalletForm.amount_error(kind)]
    }
  end

  defp amount_form(_, _), do: %{amount: "", operation_id: Ecto.UUID.generate(), errors: []}

  defp load_history(socket, cursor) do
    socket = %{socket | private: Map.put(socket.private, :wallet_retry, cursor)}

    case Wallets.activity(socket.private.wallet_token, cursor, socket.private.wallet_recent_watch) do
      {:ok, %{history: %{owner_id: owner} = history, current: current}}
      when owner == socket.private.wallet_owner ->
        socket
        |> assign(
          history: history,
          operations: history.operations,
          settlements: history.settlements,
          history_state: :confirmed,
          current: current,
          current_state: :confirmed
        )
        |> watch(current)

      {:error, :ineligible} ->
        deny(socket)

      _ ->
        assign(socket, :history_state, if(socket.assigns.history, do: :stale, else: :unavailable))
        |> maybe_current_unknown()
    end
  end

  defp load_current(%{assigns: %{history: nil}} = socket), do: load_history(socket, nil)

  defp load_current(socket) do
    case Wallets.current_activity(
           socket.private.wallet_token,
           socket.assigns.history.context,
           socket.private.wallet_watch
         ) do
      {:ok, %{owner_id: owner} = current} when owner == socket.private.wallet_owner ->
        socket |> assign(current: current, current_state: :confirmed) |> watch(current)

      {:error, :ineligible} ->
        deny(socket)

      _ ->
        assign(socket, :current_state, if(socket.assigns.current, do: :stale, else: :unavailable))
    end
  end

  defp maybe_current_unknown(%{assigns: %{current: nil}} = socket),
    do: assign(socket, :current_state, :unavailable)

  defp maybe_current_unknown(socket), do: assign(socket, :current_state, :stale)

  defp watch(socket, current) do
    page_ids =
      for o <- socket.assigns.operations,
          o.kind in ["recharge", "withdrawal"],
          o.status == "pending",
          do: o.id

    recent_sources = current.recent_pending_ids ++ socket.private.wallet_recent_watch

    recent_ids =
      current.statuses
      |> Enum.filter(&(&1.id in recent_sources))
      |> Enum.sort_by(&{DateTime.to_unix(&1.inserted_at), &1.id}, :desc)
      |> Enum.take(current.status_limit)
      |> Enum.map(& &1.id)

    ids = Enum.uniq(page_ids ++ recent_ids)

    %{
      socket
      | private: Map.merge(socket.private, %{wallet_watch: ids, wallet_recent_watch: recent_ids})
    }
  end

  defp deny(socket) do
    socket
    |> assign(history: nil, current: nil, operations: [], settlements: %{})
    |> put_flash(:error, "Confirma tu acceso para continuar.")
    |> redirect(to: ~p"/users/log-in")
  end

  def render(assigns) do
    ~H"""
    <Layouts.player flash={@flash} current_scope={@current_scope}>
      <JuegamuchachonDesign.Components.Utilities.activity wallet={%{}}>
        <:current_details>
          <section
            id="wallet-current"
            class="space-y-3"
            aria-label="Saldo y solicitudes actuales"
            data-read-at={@current && DateTime.to_iso8601(@current.read_at)}
          >
            <p :if={@current_state != :confirmed} id="wallet-current-error" role="status">
              {if @current,
                do: "Últimos datos confirmados; no pudimos actualizar el saldo ni las solicitudes.",
                else: "Sin confirmar. No pudimos consultar el saldo ni las solicitudes."}
            </p>
            <%= if @current do %>
              <dl class="grid min-w-0 gap-4 sm:grid-cols-2">
                <div>
                  <dt>Disponible</dt><dd id="available-balance" class="text-xl font-bold break-words">
                    {Money.format(@current.wallet.available_minor)}
                  </dd>
                </div>
                <div>
                  <dt>Reservado</dt><dd id="reserved-balance" class="text-xl font-bold break-words">
                    {Money.format(@current.wallet.reserved_minor)}
                  </dd>
                </div>
                <div class="sm:col-span-2">
                  <dt>Capacidad de recepción comprometida</dt><dd id="incoming-capacity">
                    {Money.format(@current.wallet.incoming_capacity_minor)} · No es saldo disponible.
                  </dd>
                </div>
              </dl>
              <p class="text-sm">
                Lectura de saldo y estados: {timestamp(@current.read_at)} UTC. Fuente: tu saldo guardado, independiente de la página de movimientos.
              </p>
              <p>{@current.pending_count} solicitudes simuladas pendientes.</p>
              <p class="text-sm">
                Estados de hasta {@current.status_limit} pendientes recientes. Seguimos hasta {@current.status_limit} solicitudes de esta página y {@current.status_limit} solicitudes recientes observadas, con un máximo de {@current.watch_limit} en seguimiento.
              </p>
              <p class="text-sm">
                El seguimiento reciente conserva las solicitudes más nuevas; las anteriores siguen en tus movimientos.
              </p>
              <p :if={@current.pending_has_more}>
                Además de los estados mostrados, hay más pendientes.
              </p>
              <div
                :for={operation <- @current.statuses}
                data-status-id={operation.id}
                class="break-words border-t border-base-300 py-2"
              >
                {kind_label(operation.kind)} · {Money.format(operation.amount_minor)} · {status_label(
                  operation
                )}
                <small class="block break-all">{operation.id}</small>
              </div>
            <% end %>
            <button
              type="button"
              id="wallet-current-refresh"
              phx-click="wallet_current_refresh"
              class="btn h-auto min-h-11 whitespace-normal"
            >Consultar saldo y solicitudes</button>
          </section>
          <a href="#wallet-history-region" class="text-link">Ir a mis movimientos</a>
        </:current_details>
        <:forms>
          <.form
            for={%{}}
            as={:recharge}
            action={~p"/saldo/recargas"}
            id="recharge-form"
            phx-change="validate_recharge"
            aria-labelledby="recharge-heading"
            class="account-form"
          >
            <h2 id="recharge-heading" class="text-xl font-semibold">Recarga simulada</h2>
            <p>Usa un importe positivo de chapitas enteras, sin fracciones.</p>
            <input type="hidden" name="recharge[operation_id]" value={@recharge.operation_id} />
            <PlayerPresentation.input
              id="recharge-amount"
              name="recharge[amount]"
              value={@recharge.amount}
              errors={@recharge.errors}
              label="Importe en chapitas"
              inputmode="decimal"
              maxlength="16"
              placeholder="10"
              required
            />
            <button class="btn btn-primary mt-3">Recarga simulada gratuita</button>
          </.form>
          <.form
            for={%{}}
            as={:withdrawal}
            action={~p"/saldo/retiros"}
            id="withdrawal-form"
            phx-change="validate_withdrawal"
            aria-labelledby="withdrawal-heading"
            class="account-form"
          >
            <h2 id="withdrawal-heading" class="text-xl font-semibold">Retiro simulado</h2>
            <p>No se transfiere dinero real. El importe queda reservado mientras se procesa.</p>
            <p>Usa un importe positivo, entero o con hasta dos decimales.</p>
            <input type="hidden" name="withdrawal[operation_id]" value={@withdrawal.operation_id} />
            <PlayerPresentation.input
              id="withdrawal-amount"
              name="withdrawal[amount]"
              value={@withdrawal.amount}
              errors={@withdrawal.errors}
              label="Importe en chapitas"
              inputmode="decimal"
              maxlength="16"
              placeholder="0,00"
              required
            />
            <button class="btn mt-3">Solicitar retiro simulado</button>
          </.form>
        </:forms>
        <:history_details>
          <section id="wallet-history-region" aria-label="Movimientos de saldo" class="space-y-3">
            <div class="flex flex-wrap items-center gap-3">
              <button
                type="button"
                id="wallet-refresh"
                phx-click="wallet_refresh"
                class="btn h-auto min-h-11 whitespace-normal"
              >Volver a los últimos movimientos</button>
              <button
                :if={@history && @history.next_cursor}
                type="button"
                id="wallet-older"
                phx-click="wallet_older"
                class="btn h-auto min-h-11 whitespace-normal"
              >Ver movimientos anteriores</button>
            </div>
            <p :if={@current && @current.new_count > 0} id="wallet-new-activity" role="status">
              {@current.new_count} {if @current.new_count == 1,
                do: "movimiento nuevo disponible",
                else: "movimientos nuevos disponibles"}. Tu página se conserva; vuelve a los últimos cuando quieras.
            </p>
            <p :if={@history_state != :confirmed} id="wallet-history-error" role="status">
              {if @history,
                do: "Última página confirmada; no pudimos cargar la página solicitada.",
                else: "Movimientos sin confirmar. No pudimos cargar esta consulta."}
              <button
                type="button"
                id="wallet-history-retry"
                phx-click="wallet_history_retry"
                class="btn h-auto min-h-11 whitespace-normal"
              >Reintentar esta página</button>
            </p>
            <div
              id="wallet-history"
              data-total={@history && @history.total}
              data-first={@history && @history.first}
              data-last={@history && @history.last}
              data-complete={@history && to_string(@history.complete)}
              data-read-at={@history && DateTime.to_iso8601(@history.read_at)}
              class="space-y-3"
            >
              <%= if @history do %>
                <p>
                  Página {@history.page_number}: movimientos {@history.first}–{@history.last} de {@history.total} en esta consulta. Esta página no determina tu saldo ni tus totales de toda la cuenta.
                </p>
                <p class="text-sm">
                  Consulta iniciada: {timestamp(@history.cohort_at)} UTC. Página leída: {timestamp(
                    @history.read_at
                  )} UTC. Los estados de esta página corresponden a esa lectura.
                </p>
                <p :if={@history.complete}>
                  Fin de esta consulta. Puede haber movimientos nuevos fuera de ella.
                </p>
                <p :if={@operations == []}>Todavía no hay movimientos.</p>
              <% end %>
              <ul id="wallet-movements" class="utility-list">
                <li
                  :for={operation <- @operations}
                  data-operation-id={operation.id}
                  class="min-w-0 break-words"
                >
                  <span>{kind_label(operation.kind)}</span>
                  <span :if={operation.kind not in ["match_settlement", "match_refund"]}> · {Money.format(
                    operation.amount_minor
                  )} · {status_label(operation)}</span>
                  <span :if={operation.kind == "match_settlement" && @settlements[operation.id]}>
                    · Entrada ya comprometida {Money.format(operation.amount_minor)} · Premio {Money.format(
                      @settlements[operation.id]["prize_minor"]
                    )} · Beneficio neto de una partida {Money.format(
                      @settlements[operation.id]["net_minor"]
                    )}
                    <.link href={~p"/partidas/#{@settlements[operation.id]["match_id"]}/resultado"}>Ver resultado y comisión</.link>
                  </span>
                  <small class="block break-all text-base-content/80">{operation.id}</small>
                  <span :if={operation.kind == "match_refund" && @settlements[operation.id]}>
                    · Entrada ya comprometida {Money.format(operation.amount_minor)} · Reembolso {Money.format(
                      @settlements[operation.id]["refund_minor"]
                    )} · Beneficio neto de una partida {Money.format(
                      @settlements[operation.id]["net_minor"]
                    )} ·
                    <.link href={~p"/partidas/#{@settlements[operation.id]["match_id"]}/resultado"}>Ver resultado</.link>
                  </span>
                </li>
              </ul>
            </div>
          </section>
        </:history_details>
      </JuegamuchachonDesign.Components.Utilities.activity>
    </Layouts.player>
    """
  end

  defp timestamp(time), do: Calendar.strftime(time, "%d/%m/%Y %H:%M:%S")

  defp kind_label("match_settlement"), do: "Liquidación de entrada"
  defp kind_label("match_refund"), do: "Reembolso de entrada"
  defp kind_label("recharge"), do: "Recarga simulada"
  defp kind_label("withdrawal"), do: "Retiro simulado"
  defp kind_label("withdrawal_completion"), do: "Retiro simulado completado"
  defp kind_label("withdrawal_release"), do: "Liberación de retiro simulado"
  defp kind_label("room_reservation"), do: "Reserva de entrada"
  defp kind_label("room_commit"), do: "Entrada comprometida"
  defp kind_label("room_release"), do: "Liberación de reserva de entrada"
  defp kind_label("room_cancellation"), do: "Cancelación de sala"
  defp kind_label(_), do: "Movimiento de chapitas de prueba"
  defp status_label(%{status: "pending"}), do: "Pendiente"
  defp status_label(%{status: "completed"}), do: "Completada"
  defp status_label(%{status: "failed", kind: "recharge"}), do: "Fallida: sin acreditar saldo"
  defp status_label(%{status: "failed"}), do: "Fallida: reserva liberada"
  defp status_label(_), do: "Pendiente de confirmación"
end
