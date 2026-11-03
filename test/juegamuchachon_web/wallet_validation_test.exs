defmodule JuegamuchachonWeb.WalletValidationTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Repo, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Entry, Operation, Wallet}

  for {kind, path, corrected} <- [
        {"recharge", "/saldo/recargas", "2,34"},
        {"withdrawal", "/saldo/retiros", "2,34"}
      ] do
    @kind kind
    @path path
    @corrected corrected

    test "#{kind} associates rejected amounts with the field and corrects once using the same identity",
         %{conn: conn} do
      user = user_fixture()
      conn = log_in_user(conn, user)

      {:ok, _} =
        Wallets.recharge(Scope.for_user(user), %{
          "amount" => "12,34",
          "operation_id" => Ecto.UUID.generate()
        })

      id = Ecto.UUID.generate()
      before = projection(user.id)
      response = post(conn, @path, %{@kind => %{"amount" => "0,001", "operation_id" => id}})
      assert redirected_to(response) == "/saldo"
      {:ok, view, _} = live(recycle(response), "/saldo")

      assert has_element?(
               view,
               "##{@kind}-amount[aria-invalid=true][aria-describedby='#{@kind}-amount-errors'][value='0,001']"
             )

      assert has_element?(view, "##{@kind}-amount-errors", "Importe inválido")
      assert has_element?(view, "input[name='#{@kind}[operation_id]'][value='#{id}']")
      other = if @kind == "recharge", do: "withdrawal", else: "recharge"
      refute has_element?(view, "##{other}-amount[aria-invalid=true]")
      assert projection(user.id) == before

      render_hook(view, "validate_#{@kind}", ["malformed"])
      assert has_element?(view, "##{@kind}-amount[value='0,001'][aria-invalid=true]")
      assert projection(user.id) == before

      view |> form("##{@kind}-form", %{@kind => %{"amount" => @corrected}}) |> render_change()
      refute has_element?(view, "##{@kind}-amount[aria-invalid=true]")
      refute has_element?(view, "##{@kind}-amount-errors")
      assert has_element?(view, "input[name='#{@kind}[operation_id]'][value='#{id}']")
      assert projection(user.id) == before

      params = %{@kind => %{"amount" => @corrected, "operation_id" => id}}
      accepted = post(conn, @path, params)
      assert redirected_to(accepted) == "/saldo"
      after_first = projection(user.id)
      assert redirected_to(post(conn, @path, params)) == "/saldo"
      assert projection(user.id) == after_first
      assert %{amount_minor: 234, user_id: owner} = Repo.get!(Operation, id)
      assert owner == user.id
      {:ok, cleared, _} = live(recycle(accepted), "/saldo")
      refute has_element?(cleared, "##{@kind}-amount-errors")
      assert has_element?(cleared, "##{@kind}-amount[value='']")
    end

    test "#{kind} invalid submissions retain CSRF and attempt-budget enforcement", %{conn: conn} do
      user = user_fixture()
      conn = log_in_user(conn, user)
      {:ok, _} = Wallets.overview(Scope.for_user(user))
      before = projection(user.id)
      params = %{@kind => %{"amount" => "0,001", "operation_id" => Ecto.UUID.generate()}}

      assert_error_sent 403, fn ->
        conn |> put_private(:plug_skip_csrf_protection, false) |> post(@path, params)
      end

      for _ <- 1..20, do: assert(redirected_to(post(conn, @path, params)) == "/saldo")
      assert post(conn, @path, params).status == 429
      assert projection(user.id) == before
    end

    test "#{kind} rejects malformed values without reflecting unsafe or oversized form state", %{
      conn: conn
    } do
      user = user_fixture()
      conn = log_in_user(conn, user)
      {:ok, _} = Wallets.overview(Scope.for_user(user))
      before = projection(user.id)

      for amount <- [String.duplicate("9", 5000), %{"nested" => "1"}, ["1"], "1\n", "<script>"] do
        response =
          post(conn, @path, %{
            @kind => %{"amount" => amount, "operation_id" => Ecto.UUID.generate()}
          })

        assert redirected_to(response) == "/saldo"
        {:ok, view, _} = live(recycle(response), "/saldo")
        assert has_element?(view, "##{@kind}-amount[aria-invalid=true]")
        assert has_element?(view, "##{@kind}-amount[value='']")
        render_change(view, "validate_#{@kind}", %{@kind => %{"amount" => amount}})
        assert has_element?(view, "##{@kind}-amount[value='']")
        assert projection(user.id) == before
      end
    end
  end

  defp projection(user_id) do
    {Repo.get!(Wallet, user_id),
     Repo.all(from op in Operation, where: op.user_id == ^user_id, order_by: op.id),
     Repo.all(from entry in Entry, order_by: entry.id)}
  end
end
