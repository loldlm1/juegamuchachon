defmodule JuegamuchachonWeb.WithdrawalJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Payments, Repo, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation}

  defmodule FailureAdapter do
    def submit(_operation), do: {:error, :definitive_failure}
    def reconcile(operation), do: submit(operation)
  end

  defmodule UncertainAdapter do
    def submit(operation), do: {:pending, operation.id}
    def reconcile(operation), do: submit(operation)
  end

  defmodule BrokenAdapter do
    def submit(_operation), do: exit(:timeout)
    def reconcile(operation), do: submit(operation)
  end

  defmodule MixedAdapter do
    def submit(%{amount_minor: 1} = op), do: {:pending, op.id}
    def submit(op), do: {:ok, op.id}
    def reconcile(operation), do: submit(operation)
  end

  setup %{conn: conn} do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "10,00", "operation_id" => Ecto.UUID.generate()})

    on_exit(fn -> Application.delete_env(:juegamuchachon, :payment_adapter) end)
    %{authed: log_in_user(conn, user), user: user, scope: scope}
  end

  defp request(conn, id, amount \\ "6,00", extra \\ %{}) do
    post(conn, "/saldo/retiros", %{
      "withdrawal" => Map.merge(%{"operation_id" => id, "amount" => amount}, extra)
    })
  end

  test "request reserves first, completion is once-only and visible in the owner's Spanish history",
       %{authed: conn, user: user} do
    id = Ecto.UUID.generate()
    assert request(conn, id) |> redirected_to() == "/saldo"
    assert %{available_minor: 400, reserved_minor: 600} = Repo.get!(Wallet, user.id)
    {:ok, view, body} = live(conn, "/saldo")
    assert has_element?(view, "#available-balance", "4 chapitas")
    assert has_element?(view, "#reserved-balance", "6 chapitas")
    assert body =~ "Retiro simulado"
    assert body =~ "Pendiente"
    assert body =~ id
    assert body =~ "No se transfiere dinero real"
    assert {:ok, %{status: "completed"}} = Payments.process(id)
    assert {:ok, %{status: "completed"}} = Payments.process(id)
    assert request(conn, id) |> redirected_to() == "/saldo"
    assert %{available_minor: 400, reserved_minor: 0} = Repo.get!(Wallet, user.id)
    assert has_element?(view, "#available-balance", "4 chapitas")
    assert has_element?(view, "#reserved-balance", "0 chapitas")
    assert Repo.aggregate(from(op in Operation, where: op.parent_id == ^id), :count) == 1

    assert [[true]] =
             Repo.query!(
               "SELECT bool_and(total = 0) FROM (SELECT SUM(delta_minor) AS total FROM ledger_entries GROUP BY operation_id) totals"
             ).rows
  end

  test "definitive failure releases once, while an uncertain response keeps its hold", %{
    authed: conn,
    user: user
  } do
    id = Ecto.UUID.generate()
    request(conn, id)
    Application.put_env(:juegamuchachon, :payment_adapter, UncertainAdapter)
    assert {:ok, %{status: "pending"}} = Payments.process(id)
    assert %{available_minor: 400, reserved_minor: 600} = Repo.get!(Wallet, user.id)
    Application.put_env(:juegamuchachon, :payment_adapter, FailureAdapter)
    assert {:ok, %{status: "failed"}} = Payments.process(id)
    assert {:ok, %{status: "failed"}} = Payments.process(id)
    assert %{available_minor: 1000, reserved_minor: 0} = Repo.get!(Wallet, user.id)
    assert Repo.aggregate(from(op in Operation, where: op.parent_id == ^id), :count) == 1
  end

  test "insufficient, malformed and changed requests cannot consume or select another owner's funds",
       %{authed: conn, user: user} do
    for amount <- ["0", "-1", "1e3", "0.001", "11,00"] do
      response = request(conn, Ecto.UUID.generate(), amount)
      assert Phoenix.Flash.get(response.assigns.flash, :error)
    end

    assert request(conn, "invalid") |> redirected_to() == "/saldo"
    other = user_fixture()
    id = Ecto.UUID.generate()

    request(conn, id, "6,00", %{
      "user_id" => other.id,
      "status" => "completed",
      "adapter" => "success"
    })

    assert %{user_id: owner, status: "pending"} = Repo.get!(Operation, id)
    assert owner == user.id
    assert Phoenix.Flash.get(request(conn, id, "1,00").assigns.flash, :error)
    other_conn = log_in_user(build_conn(), other)
    assert Phoenix.Flash.get(request(other_conn, id).assigns.flash, :error)
    refute get(other_conn, "/saldo") |> html_response(200) =~ id
    assert %{available_minor: 400, reserved_minor: 600} = Repo.get!(Wallet, user.id)
  end

  test "anonymous and unconfirmed requests are rejected", %{conn: conn} do
    assert post(conn, "/saldo/retiros", %{}) |> redirected_to() == "/users/log-in"
    unconfirmed = log_in_user(build_conn(), unconfirmed_user_fixture())
    assert post(unconfirmed, "/saldo/retiros", %{}) |> html_response(403) =~ "Confirma tu correo"
  end

  test "durable polling retries safely and unknown operations cannot be processed", %{
    authed: conn,
    user: user
  } do
    id = Ecto.UUID.generate()
    request(conn, id)
    Application.put_env(:juegamuchachon, :payment_adapter, BrokenAdapter)
    assert :ok = Payments.process_pending()
    assert %{available_minor: 400, reserved_minor: 600} = Repo.get!(Wallet, user.id)
    Application.delete_env(:juegamuchachon, :payment_adapter)
    assert :ok = Payments.process_pending()
    assert :ok = Payments.process_pending()
    assert %{available_minor: 400, reserved_minor: 0} = Repo.get!(Wallet, user.id)
    assert {:error, :not_found} = Payments.process("malformed")
    assert {:error, :not_found} = Payments.process(Ecto.UUID.generate())
    assert post(conn, "/saldo/retiros", %{}) |> response(422) =~ "Solicitud inválida"
    for _ <- 1..20, do: request(conn, id)
    assert request(conn, id).status == 429
    assert Repo.aggregate(from(op in Operation, where: op.parent_id == ^id), :count) == 1
  end

  test "ten uncertain older operations cannot starve a later payment forever", %{authed: conn} do
    now = DateTime.utc_now(:second)

    ids =
      for index <- 1..11 do
        id = Ecto.UUID.generate()
        request(conn, id, if(index == 11, do: "0,02", else: "0,01"))

        Repo.update_all(from(op in Operation, where: op.id == ^id),
          set: [inserted_at: DateTime.add(now, index - 20, :second)]
        )

        id
      end

    Application.put_env(:juegamuchachon, :payment_adapter, MixedAdapter)
    Payments.process_pending()
    Payments.process_pending()
    assert Repo.get!(Operation, List.last(ids)).status == "completed"
    assert Enum.all?(Enum.take(ids, 10), &(Repo.get!(Operation, &1).status == "pending"))
  end
end
