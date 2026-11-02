defmodule Juegamuchachon.Staging.QATest do
  use JuegamuchachonWeb.ConnCase, async: false

  import Ecto.Query
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Mailer, Repo, Staging.QA}

  @recipient "configured-qa-owner@example.test"

  defmodule FailingStorage do
    def push(_email), do: raise("synthetic-sensitive-delivery-detail")
  end

  setup do
    previous =
      for key <- [:environment, :payment_adapter, :owner_email, Mailer],
          into: %{},
          do: {key, Application.fetch_env(:juegamuchachon, key)}

    Application.put_env(:juegamuchachon, :owner_email, @recipient)
    Application.put_env(:juegamuchachon, :environment, :staging)
    Application.put_env(:juegamuchachon, :payment_adapter, Juegamuchachon.Payments.Mock)
    Application.put_env(:juegamuchachon, Mailer, adapter: Swoosh.Adapters.Local)

    {:ok, _} = Swoosh.Adapters.Local.Storage.Memory.start()
    id = Ecto.UUID.generate()
    directory = "/tmp/jm-staging-qa-#{id}"

    on_exit(fn ->
      Swoosh.Adapters.Local.Storage.Memory.stop()
      File.rm(Path.join(directory, "link.json"))
      File.rmdir(directory)

      for {key, value} <- previous do
        case value do
          {:ok, old} -> Application.put_env(:juegamuchachon, key, old)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    %{id: id, directory: directory}
  end

  test "private standard link leaves confirmation and password setup to the browser", %{
    conn: conn,
    id: id,
    directory: directory
  } do
    user = unconfirmed_user_fixture(email: @recipient)
    assert {:ok, %{path: path}} = QA.handoff(@recipient, id)
    assert path == Path.join(directory, "link.json")
    assert Bitwise.band(File.stat!(directory).mode, 0o777) == 0o700
    assert Bitwise.band(File.stat!(path).mode, 0o777) == 0o600
    data = File.read!(path) |> Jason.decode!()
    assert data["schema"] == "jm-staging-qa-link-v1"
    assert data["purpose"] == "access"
    assert data["email"] == @recipient
    assert data["expires_in_seconds"] == 900
    assert data["url"] =~ "https://juegamuchachon-staging.duckdns.org/users/log-in/"

    unchanged = Repo.get!(Accounts.User, user.id)
    refute unchanged.confirmed_at
    refute unchanged.hashed_password
    assert unchanged.role == :player
    refute Repo.exists?(Juegamuchachon.Admin.Credential)

    uri = URI.parse(data["url"])
    token = Path.basename(uri.path)
    {:ok, view, _} = live(conn, uri.path)
    assert has_element?(view, "#confirmation_form")
    assert Repo.get!(Accounts.User, user.id).confirmed_at == nil

    response = post(conn, ~p"/users/log-in", %{"user" => %{"token" => token}})
    assert get_session(response, :user_token)
    confirmed = Repo.get!(Accounts.User, user.id)
    assert confirmed.confirmed_at
    refute confirmed.hashed_password
    assert {:error, :not_found} = Accounts.login_user_by_magic_link(token)

    refute Accounts.User.email_verified?(confirmed)
    assert get(recycle(response), ~p"/users/settings") |> redirected_to() == "/users/onboarding"
  end

  test "confirmed accounts get ordinary access links with unchanged credentials", %{id: id} do
    user = legacy_user_fixture(email: @recipient) |> set_password()
    assert {:ok, %{path: path}} = QA.handoff(@recipient, id)
    data = File.read!(path) |> Jason.decode!()
    assert data["purpose"] == "access"
    token = data["url"] |> URI.parse() |> Map.fetch!(:path) |> Path.basename()
    assert {:ok, {accessed, _}} = Accounts.login_user_by_magic_link(token)
    assert accessed.hashed_password == user.hashed_password
    assert accessed.confirmed_at == user.confirmed_at
    assert accessed.role == :player
    refute Repo.exists?(Juegamuchachon.Admin.Credential)
  end

  test "links retain the ordinary fifteen minute expiry", %{id: id} do
    user = unconfirmed_user_fixture(email: @recipient)
    assert {:ok, %{path: path}} = QA.handoff(@recipient, id)
    data = File.read!(path) |> Jason.decode!()
    token = data["url"] |> URI.parse() |> Map.fetch!(:path) |> Path.basename()

    Repo.update_all(from(t in Accounts.UserToken, where: t.user_id == ^user.id),
      set: [inserted_at: DateTime.add(DateTime.utc_now(:second), -901)]
    )

    assert {:error, :not_found} = Accounts.login_user_by_magic_link(token)
    refute Repo.get!(Accounts.User, user.id).confirmed_at
  end

  test "only the explicitly approved registered QA identity can receive a handoff", %{
    id: id,
    directory: directory
  } do
    assert {:error, :recipient_not_approved} = QA.handoff("other@gmail.com", id)
    assert {:error, :recipient_not_approved} = QA.handoff("loldlm1@gmail.com", id)
    assert {:error, :recipient_not_approved} = QA.handoff("", id)
    assert {:error, :registration_required} = QA.handoff(@recipient, id)
    refute File.exists?(directory)
    refute Repo.exists?(Accounts.User)
    refute Repo.exists?(Accounts.UserToken)
  end

  test "missing configured identity denies even an existing matching legacy account", %{id: id} do
    unconfirmed_user_fixture(email: @recipient)
    Application.delete_env(:juegamuchachon, :owner_email)
    assert {:error, :recipient_not_approved} = QA.handoff(@recipient, id)
    refute Repo.exists?(Accounts.UserToken)
  end

  test "historical terms remain accepted for the approved private handoff", %{id: id} do
    user = unconfirmed_user_fixture(email: @recipient)

    Repo.update_all(from(u in Accounts.User, where: u.id == ^user.id),
      set: [terms_version: "old"]
    )

    assert {:ok, %{path: _path}} = QA.handoff(@recipient, id)
    assert Repo.get!(Accounts.User, user.id).terms_version == "old"
  end

  test "production, test delivery, SMTP and nonmock payment configurations fail closed", %{
    id: id,
    directory: directory
  } do
    unconfirmed_user_fixture(email: @recipient)

    for environment <- [:production, :prod, :dev, :test] do
      Application.put_env(:juegamuchachon, :environment, environment)
      assert {:error, :handoff_disabled} = QA.handoff(@recipient, id)
    end

    Application.put_env(:juegamuchachon, :environment, :staging)

    for adapter <- [Swoosh.Adapters.Test, Juegamuchachon.Mail.SMTP] do
      Application.put_env(:juegamuchachon, Mailer, adapter: adapter)
      assert {:error, :handoff_disabled} = QA.handoff(@recipient, id)
    end

    Application.put_env(:juegamuchachon, Mailer, adapter: Swoosh.Adapters.Local)
    Application.put_env(:juegamuchachon, :payment_adapter, :external)
    assert {:error, :handoff_disabled} = QA.handoff(@recipient, id)
    refute File.exists?(directory)
    refute Repo.exists?(Accounts.UserToken)
  end

  test "invalid run identifiers and existing or symlinked output are refused", %{
    id: id,
    directory: directory
  } do
    unconfirmed_user_fixture(email: @recipient)
    assert {:error, :invalid_run} = QA.handoff(@recipient, "../../escape")
    File.mkdir!(directory)
    File.write!(Path.join(directory, "link.json"), "preserved")
    assert {:error, :output_unavailable} = QA.handoff(@recipient, id)
    assert File.read!(Path.join(directory, "link.json")) == "preserved"
    File.rm!(Path.join(directory, "link.json"))
    File.rmdir!(directory)
    File.ln_s!(System.tmp_dir!(), directory)
    assert {:error, :output_unavailable} = QA.handoff(@recipient, id)
    File.rm!(directory)
    refute Repo.exists?(Accounts.UserToken)
  end

  test "release entrypoint refuses a second full application VM", %{id: id, directory: directory} do
    assert {:error, :requires_isolated_vm} = QA.execute(@recipient, id)
    refute File.exists?(directory)
  end

  test "failed delivery after private writing removes only its new token and artifact", %{
    id: id,
    directory: directory
  } do
    user = unconfirmed_user_fixture(email: @recipient)
    earlier = extract_user_token(&Accounts.deliver_login_instructions(user, &1))
    previous_tokens = Repo.all(Accounts.UserToken) |> Enum.map(& &1.id)

    Application.put_env(:juegamuchachon, Mailer,
      adapter: Swoosh.Adapters.Local,
      storage_driver: FailingStorage
    )

    log =
      ExUnit.CaptureLog.capture_log(fn ->
        assert ExUnit.CaptureIO.capture_io(fn ->
                 assert {:error, :handoff_failed} = QA.handoff(@recipient, id)
               end) == ""
      end)

    refute log =~ "synthetic-sensitive-delivery-detail"
    refute File.exists?(directory)
    assert Repo.all(Accounts.UserToken) |> Enum.map(& &1.id) == previous_tokens
    assert Accounts.get_user_by_magic_link_token(earlier).id == user.id
    refute Repo.get!(Accounts.User, user.id).confirmed_at
  end
end
