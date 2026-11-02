defmodule Juegamuchachon.Mail.ConfigurationTest do
  use ExUnit.Case, async: true

  alias Juegamuchachon.Mail.Configuration

  @smtp %{
    "MAIL_DELIVERY_MODE" => "smtp",
    "MAIL_FROM" => "sender@gmail.com",
    "SMTP_USERNAME" => "sender@gmail.com",
    "SMTP_PASSWORD" => "abcdefghijklmnop",
    "SMTP_RECIPIENT_ALLOWLIST" => "owner@realmail.com, reviewer@gmail.com"
  }

  defp build(environment, env), do: Configuration.build(environment, &Map.get(env, &1))

  test "fake delivery is the default and needs no SMTP credentials" do
    config = build(:staging, %{})
    assert config.mailer[:adapter] == Swoosh.Adapters.Local
    assert config.from == "no-reply@juegamuchachon.invalid"
    refute Keyword.has_key?(config.mailer, :password)
  end

  test "tests remain isolated even if copied SMTP flags and secrets are present" do
    config = build(:test, @smtp)
    assert config.mailer[:adapter] == Swoosh.Adapters.Test
    refute inspect(config) =~ @smtp["SMTP_PASSWORD"]
  end

  test "SMTP uses mandatory verified Gmail STARTTLS with bounded attempts" do
    config = build(:staging, @smtp)
    assert config.from == "sender@gmail.com"
    assert config.mailer[:adapter] == Juegamuchachon.Mail.SMTP
    assert config.mailer[:relay] == "smtp.gmail.com"
    assert config.mailer[:port] == 587
    assert config.mailer[:ssl] == false
    assert config.mailer[:tls] == :always
    assert config.mailer[:auth] == :always
    assert config.mailer[:retries] == 0
    assert config.mailer[:timeout] <= 5_000
    assert config.mailer[:delivery_timeout] <= 10_000
    assert config.mailer[:no_mx_lookups]
    tls = config.mailer[:tls_options]
    assert tls[:verify] == :verify_peer
    assert tls[:server_name_indication] == ~c"smtp.gmail.com"
    assert tls[:versions] == [:"tlsv1.2", :"tlsv1.3"]
    assert is_list(tls[:cacerts]) and tls[:cacerts] != []
    assert is_function(tls[:customize_hostname_check][:match_fun], 2)
    assert config.mailer[:recipient_allowlist] == ["owner@realmail.com", "reviewer@gmail.com"]
  end

  test "same release supports explicit future production SMTP without a staging allowlist" do
    config = build(:production, Map.delete(@smtp, "SMTP_RECIPIENT_ALLOWLIST"))
    assert config.mailer[:adapter] == Juegamuchachon.Mail.SMTP
    assert config.mailer[:recipient_allowlist] == nil
  end

  test "rejects invalid modes, sender mismatch and incomplete credentials without echo" do
    for {key, value} <- [
          {"MAIL_DELIVERY_MODE", "synthetic-secret"},
          {"MAIL_FROM", nil},
          {"MAIL_FROM", "other@gmail.com"},
          {"MAIL_FROM", "synthetic-secret\r\nBcc: attacker@evil.com"},
          {"SMTP_USERNAME", nil},
          {"SMTP_USERNAME", "synthetic-secret@example.com"},
          {"SMTP_PASSWORD", nil},
          {"SMTP_PASSWORD", "synthetic-secret"},
          {"SMTP_RECIPIENT_ALLOWLIST", nil},
          {"SMTP_RECIPIENT_ALLOWLIST", ""},
          {"SMTP_RECIPIENT_ALLOWLIST", "acceptance@example.test"},
          {"SMTP_RECIPIENT_ALLOWLIST", "fixture@example.com"}
        ] do
      error = assert_raise ArgumentError, fn -> build(:staging, Map.put(@smtp, key, value)) end
      refute Exception.message(error) =~ "synthetic-secret"
      refute Exception.message(error) =~ "abcdefghijklmnop"
    end

    assert_raise ArgumentError, fn -> build(:dev, @smtp) end
  end

  test "reserved example domains and every subdomain cannot be real recipients" do
    for domain <- ~w(example.com example.net example.org), prefix <- ["", "sub.", "deep.sub."] do
      address = "fixture@#{prefix}#{domain}"
      refute Configuration.real_recipient?(address)

      assert_raise ArgumentError, fn ->
        build(:staging, Map.put(@smtp, "SMTP_RECIPIENT_ALLOWLIST", address))
      end
    end

    assert Configuration.real_recipient?("owner@examplemail.com")
  end
end
