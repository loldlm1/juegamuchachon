defmodule JuegamuchachonWeb.WalletJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.Repo

  test "a valid recharge cannot overflow an existing wallet", %{conn: conn} do
    user = user_fixture()
    authed = log_in_user(conn, user)

    post(authed, "/saldo/recargas", %{
      "recharge" => %{"amount" => "90000000000,00", "operation_id" => Ecto.UUID.generate()}
    })

    rejected =
      post(authed, "/saldo/recargas", %{
        "recharge" => %{"amount" => "0,01", "operation_id" => Ecto.UUID.generate()}
      })

    assert Phoenix.Flash.get(rejected.assigns.flash, :error) =~ "Importe inválido"
    assert get(authed, "/saldo") |> html_response(200) =~ "Bs 90.000.000.000,00"

    assert Repo.aggregate(
             from(op in Juegamuchachon.Wallets.Operation, where: op.user_id == ^user.id),
             :count
           ) == 1
  end

  test "operation identity cannot be reused with another amount or owner", %{conn: conn} do
    authed = log_in_user(conn, user_fixture())
    other = log_in_user(build_conn(), user_fixture())
    id = Ecto.UUID.generate()

    params = %{
      "recharge" => %{
        "operation_id" => id,
        "amount" => "12,34",
        "currency" => "VES",
        "status" => "pending"
      }
    }

    assert post(authed, "/saldo/recargas", params) |> redirected_to() == "/saldo"
    changed = post(authed, "/saldo/recargas", put_in(params, ["recharge", "amount"], "99,99"))
    assert Phoenix.Flash.get(changed.assigns.flash, :error) =~ "Operación inválida"
    rejected = post(other, "/saldo/recargas", params)
    assert Phoenix.Flash.get(rejected.assigns.flash, :error) =~ "Operación inválida"
    assert get(authed, "/saldo") |> html_response(200) =~ "Bs 12,34"
    assert get(other, "/saldo") |> html_response(200) =~ "Bs 0,00"
    op = Repo.get!(Juegamuchachon.Wallets.Operation, id)
    assert op.currency == "VES_TEST"
    assert op.status == "completed"
  end

  test "a confirmed player starts at zero with separately labelled available and reserved balances",
       %{conn: conn} do
    authed = log_in_user(conn, user_fixture())
    {:ok, _view, body} = live(authed, "/saldo")
    assert body =~ "Saldo de prueba"
    assert body =~ "Disponible"
    assert body =~ "Reservado"
    assert body =~ "Bs 0,00"
    assert body =~ "sin valor monetario"
    assert body =~ "Recarga simulada gratuita"
  end

  test "recharge is durable and balanced, and retries preserve one exact effect", %{conn: conn} do
    authed = log_in_user(conn, user_fixture())
    operation_id = Ecto.UUID.generate()
    params = %{"recharge" => %{"amount" => "1250,55", "operation_id" => operation_id}}

    for _ <- 1..2 do
      response = post(authed, "/saldo/recargas", params)
      assert redirected_to(response) == "/saldo"
    end

    body = get(authed, "/saldo") |> html_response(200)
    assert body =~ "Bs 1.250,55"
    assert body =~ "Recarga simulada"
    assert body =~ operation_id

    assert [[0]] =
             Repo.query!(
               "SELECT SUM(delta_minor)::bigint FROM ledger_entries WHERE operation_id = $1",
               [Ecto.UUID.dump!(operation_id)]
             ).rows

    assert [[2]] =
             Repo.query!("SELECT COUNT(*) FROM ledger_entries WHERE operation_id = $1", [
               Ecto.UUID.dump!(operation_id)
             ]).rows
  end

  test "malformed and overflowing amounts cannot create credits", %{conn: conn} do
    authed = log_in_user(conn, user_fixture())

    for amount <- ["0", "-1", "1.001", "1e6", "NaN", "999999999999999999999", "1 000,00"] do
      response =
        post(authed, "/saldo/recargas", %{
          "recharge" => %{"amount" => amount, "operation_id" => Ecto.UUID.generate()}
        })

      assert redirected_to(response) == "/saldo"
      assert Phoenix.Flash.get(response.assigns.flash, :error) =~ "Importe inválido"
    end

    assert get(authed, "/saldo") |> html_response(200) =~ "Bs 0,00"
  end

  test "wallet views and credits use the authenticated owner", %{conn: conn} do
    owner = user_fixture()
    other = user_fixture()
    owned_conn = log_in_user(conn, owner)
    other_conn = log_in_user(build_conn(), other)
    id = Ecto.UUID.generate()

    post(owned_conn, "/saldo/recargas", %{
      "recharge" => %{"amount" => "10,10", "operation_id" => id, "user_id" => other.id}
    })

    owner_body = get(owned_conn, "/saldo?user_id=#{other.id}") |> html_response(200)
    other_body = get(other_conn, "/saldo?user_id=#{owner.id}") |> html_response(200)
    assert owner_body =~ "Bs 10,10"
    assert other_body =~ "Bs 0,00"
    refute other_body =~ id
  end

  test "anonymous and unconfirmed accounts cannot inspect or recharge a wallet", %{conn: conn} do
    assert get(conn, "/saldo") |> redirected_to() == "/users/log-in"
    unconfirmed = log_in_user(build_conn(), unconfirmed_user_fixture())
    assert get(unconfirmed, "/saldo") |> html_response(403) =~ "Confirma tu correo"
    assert post(unconfirmed, "/saldo/recargas", %{}) |> html_response(403) =~ "Confirma tu correo"
  end
end
