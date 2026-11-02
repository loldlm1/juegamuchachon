defmodule Juegamuchachon.Mail.SMTPTest do
  use ExUnit.Case, async: false
  import ExUnit.CaptureLog
  import Swoosh.Email

  alias Juegamuchachon.{Mailer, Mail.SMTP}

  defmodule Transport do
    def deliver(_email, config) do
      send(config[:test_pid], {:worker, self()})

      case config[:test_result] do
        :sleep -> Process.sleep(:infinity)
        :raise -> raise "synthetic-smtp-secret"
        :throw -> throw({:password, "synthetic-smtp-secret"})
        :exit -> exit({:password, "synthetic-smtp-secret"})
        result -> result
      end
    end
  end

  setup do
    previous = Application.fetch_env!(:juegamuchachon, Mailer)
    on_exit(fn -> Application.put_env(:juegamuchachon, Mailer, previous) end)
    :ok
  end

  defp email do
    new()
    |> from({"Juegamuchachon", "sender@gmail.com"})
    |> to("owner@realmail.com")
    |> subject("Confirma tu cuenta")
    |> text_body("https://staging.invalid/users/log-in/synthetic-login-token")
  end

  defp configure(extra) do
    Application.put_env(
      :juegamuchachon,
      Mailer,
      Keyword.merge(
        [
          adapter: SMTP,
          environment: :staging,
          recipient_allowlist: ["owner@realmail.com"],
          smtp_adapter: Transport,
          test_pid: self(),
          delivery_timeout: 50
        ],
        extra
      )
    )
  end

  test "public boundary discards server receipts and normalizes failures before telemetry" do
    id = "smtp-redaction-#{System.unique_integer()}"
    test_pid = self()

    :ok =
      :telemetry.attach(
        id,
        [:swoosh, :deliver, :stop],
        fn _, _, metadata, _ ->
          send(test_pid, {:delivery_metadata, metadata})
        end,
        nil
      )

    on_exit(fn -> :telemetry.detach(id) end)

    for result <- [
          {:error, {:auth_failed, "synthetic-smtp-secret"}},
          :raise,
          :throw,
          :exit,
          {:ok, "synthetic-smtp-secret"}
        ] do
      configure(test_result: result)

      log =
        capture_log(fn ->
          if match?({:ok, _}, result) do
            assert Mailer.deliver(email()) == {:ok, %{}}
          else
            assert Mailer.deliver(email()) == {:error, :delivery_failed}
          end
        end)

      refute log =~ "synthetic-smtp-secret"
      assert_receive {:worker, _}
      assert_receive {:delivery_metadata, metadata}
      refute inspect(metadata) =~ "synthetic-smtp-secret"
    end
  end

  test "total deadline kills blocked SMTP worker and leaves no late messages" do
    configure(test_result: :sleep)
    started = System.monotonic_time(:millisecond)
    assert Mailer.deliver(email()) == {:error, :delivery_timeout}
    assert System.monotonic_time(:millisecond) - started < 1_000
    assert_receive {:worker, pid}
    refute Process.alive?(pid)
    refute_receive {_, {:ok, _}}, 20
  end

  test "expired public response deadline never starts another SMTP attempt" do
    configure(
      test_result: {:ok, "accepted"},
      delivery_deadline: System.monotonic_time(:millisecond) - 1
    )

    assert Mailer.deliver(email()) == {:error, :delivery_timeout}
    refute_receive {:worker, _}, 20
  end

  test "SMTP workers still expire after their caller exits" do
    configure(test_result: :sleep)
    caller = spawn(fn -> Mailer.deliver(email()) end)
    assert_receive {:worker, worker}
    on_exit(fn -> Process.exit(worker, :kill) end)
    Process.exit(caller, :kill)
    monitor = Process.monitor(worker)
    assert_receive {:DOWN, ^monitor, :process, ^worker, _}, 500
  end

  test "staging refuses any non-allowlisted to, cc or bcc before opening transport" do
    configure(test_result: {:ok, "accepted"})

    for message <- [
          email() |> to("fixture@example.test"),
          email() |> cc("someone@realmail.com"),
          email() |> bcc("someone@realmail.com")
        ] do
      assert Mailer.deliver(message) == {:error, :recipient_not_allowed}
      refute_receive {:worker, _}, 10
    end
  end

  test "production recipients are unrestricted and successful sends are sanitized" do
    configure(environment: :production, recipient_allowlist: nil, test_result: {:ok, "accepted"})
    assert Mailer.deliver(email()) == {:ok, %{}}
  end

  test "real SMTP refuses missing STARTTLS before authenticating" do
    {port, server} =
      server(fn socket ->
        :ok = :gen_tcp.send(socket, "220 loopback SMTP\r\n")
        {:ok, ehlo} = :gen_tcp.recv(socket, 0, 1_000)
        :ok = :gen_tcp.send(socket, "250-loopback\r\n250 AUTH PLAIN\r\n")
        {:ok, quit} = :gen_tcp.recv(socket, 0, 1_000)
        send(self_test_pid(), {:commands, [ehlo, quit]})
      end)

    configure_real(port)
    assert Mailer.deliver(email()) == {:error, :delivery_failed}
    assert_receive {:commands, commands}
    assert Enum.any?(commands, &String.starts_with?(&1, "EHLO "))
    assert "QUIT\r\n" in commands
    refute Enum.any?(commands, &String.starts_with?(&1, "AUTH "))
    assert_receive {:DOWN, ^server, :process, _, :normal}
  end

  test "real SMTP total deadline closes an unresponsive connection" do
    {port, server} =
      server(fn socket ->
        send(self_test_pid(), {:accepted_socket, self()})
        assert {:error, :closed} = :gen_tcp.recv(socket, 0, 1_000)
      end)

    configure_real(port, delivery_timeout: 500)
    assert Mailer.deliver(email()) == {:error, :delivery_timeout}
    assert_receive {:accepted_socket, _}
    assert_receive {:DOWN, ^server, :process, _, :normal}, 1_000
  end

  test "real STARTTLS rejects untrusted and wrong-host certificates without sending AUTH" do
    for trust_fixture? <- [false, true] do
      {port, server} =
        server(fn socket ->
          :ok = :gen_tcp.send(socket, "220 loopback SMTP\r\n")
          {:ok, _} = :gen_tcp.recv(socket, 0, 1_000)
          :ok = :gen_tcp.send(socket, "250-loopback\r\n250 STARTTLS\r\n")
          assert {:ok, "STARTTLS\r\n"} = :gen_tcp.recv(socket, 0, 1_000)
          :ok = :gen_tcp.send(socket, "220 Ready for TLS\r\n")

          result =
            :ssl.handshake(
              socket,
              [
                certfile: fixture("localhost-cert.pem"),
                keyfile: fixture("localhost-key.pem"),
                active: false,
                verify: :verify_none
              ],
              1_000
            )

          send(self_test_pid(), {:handshake_failed, match?({:error, _}, result)})
        end)

      extra =
        if trust_fixture? do
          [{:Certificate, der, _}] =
            :public_key.pem_decode(File.read!(fixture("localhost-cert.pem")))

          [tls_options: Keyword.put(secure_tls_options(), :cacerts, [der])]
        else
          []
        end

      configure_real(port, extra)
      capture_log(fn -> assert Mailer.deliver(email()) == {:error, :delivery_failed} end)
      assert_receive {:handshake_failed, true}
      assert_receive {:DOWN, ^server, :process, _, :normal}
    end
  end

  defp configure_real(port, extra \\ []) do
    config = [
      adapter: SMTP,
      environment: :staging,
      recipient_allowlist: ["owner@realmail.com"],
      relay: "127.0.0.1",
      port: port,
      username: "sender@gmail.com",
      password: "abcdefghijklmnop",
      ssl: false,
      tls: :always,
      auth: :always,
      retries: 0,
      no_mx_lookups: true,
      timeout: 500,
      delivery_timeout: 2_000,
      tls_options: secure_tls_options()
    ]

    Application.put_env(:juegamuchachon, Mailer, Keyword.merge(config, extra))
  end

  defp secure_tls_options do
    [
      versions: [:"tlsv1.2", :"tlsv1.3"],
      verify: :verify_peer,
      cacerts: :public_key.cacerts_get(),
      server_name_indication: ~c"smtp.gmail.com",
      depth: 10,
      customize_hostname_check: [match_fun: :public_key.pkix_verify_hostname_match_fun(:https)]
    ]
  end

  defp fixture(name), do: Path.expand("../../support/fixtures/mail/#{name}", __DIR__)
  defp self_test_pid, do: Process.get(:smtp_test_pid)

  defp server(handler) do
    {:ok, listener} =
      :gen_tcp.listen(0, [
        :binary,
        packet: :line,
        active: false,
        ip: {127, 0, 0, 1},
        reuseaddr: true
      ])

    {:ok, {_, port}} = :inet.sockname(listener)
    test_pid = self()

    {pid, monitor} =
      spawn_monitor(fn ->
        Process.put(:smtp_test_pid, test_pid)
        {:ok, socket} = :gen_tcp.accept(listener, 2_000)

        try do
          handler.(socket)
        after
          :gen_tcp.close(socket)
        end
      end)

    on_exit(fn ->
      :gen_tcp.close(listener)
      Process.exit(pid, :kill)
    end)

    {port, monitor}
  end
end
