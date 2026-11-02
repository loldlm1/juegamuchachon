defmodule Juegamuchachon.Mail.Configuration do
  @moduledoc false

  @fake_sender "no-reply@juegamuchachon.invalid"
  @address ~r/\A[A-Za-z0-9.!\#$%&'*+\/=\?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\z/
  @reserved_domains ~w(example.com example.net example.org localhost)

  # Tests must never inherit an operator's real-delivery environment flags.
  def build(environment, get_env \\ &System.get_env/1)
  def build(:test, _get_env), do: %{mailer: [adapter: Swoosh.Adapters.Test], from: @fake_sender}

  def build(environment, get_env) do
    case get_env.("MAIL_DELIVERY_MODE") || "fake" do
      "fake" ->
        sender = get_env.("MAIL_FROM") || @fake_sender
        unless address?(sender), do: invalid!("MAIL_FROM must be one email address")
        %{mailer: [adapter: Swoosh.Adapters.Local], from: sender}

      "smtp" when environment in [:staging, :production] ->
        smtp(environment, get_env)

      _ ->
        invalid!("MAIL_DELIVERY_MODE must be fake, or smtp in a release environment")
    end
  end

  def real_recipient?(address) do
    if address?(address) do
      [_, domain] = String.split(String.downcase(address), "@", parts: 2)

      not Enum.any?(@reserved_domains, &(domain == &1 or String.ends_with?(domain, "." <> &1))) and
        String.contains?(domain, ".") and
        not Enum.any?(~w(.test .invalid .example .localhost), &String.ends_with?(domain, &1))
    else
      false
    end
  end

  defp smtp(environment, get_env) do
    sender = get_env.("MAIL_FROM")
    username = get_env.("SMTP_USERNAME")
    password = get_env.("SMTP_PASSWORD")

    unless address?(sender) and String.ends_with?(String.downcase(sender), "@gmail.com") do
      invalid!("MAIL_FROM must be one Gmail address in SMTP mode")
    end

    unless is_binary(username) and String.downcase(username) == String.downcase(sender) do
      invalid!("SMTP_USERNAME must match MAIL_FROM")
    end

    unless is_binary(password) and Regex.match?(~r/\A[A-Za-z0-9]{16}\z/, password) do
      invalid!("SMTP_PASSWORD must be a 16-character Gmail app password without spaces")
    end

    allowlist =
      if environment == :staging, do: allowlist(get_env.("SMTP_RECIPIENT_ALLOWLIST")), else: nil

    %{
      from: sender,
      mailer: [
        adapter: Juegamuchachon.Mail.SMTP,
        environment: environment,
        recipient_allowlist: allowlist,
        relay: "smtp.gmail.com",
        port: 587,
        username: username,
        password: password,
        ssl: false,
        tls: :always,
        auth: :always,
        no_mx_lookups: true,
        retries: 0,
        timeout: 5_000,
        delivery_timeout: 10_000,
        tls_options: [
          versions: [:"tlsv1.2", :"tlsv1.3"],
          verify: :verify_peer,
          cacerts: :public_key.cacerts_get(),
          server_name_indication: ~c"smtp.gmail.com",
          depth: 10,
          customize_hostname_check: [
            match_fun: :public_key.pkix_verify_hostname_match_fun(:https)
          ]
        ]
      ]
    }
  end

  defp allowlist(value) when is_binary(value) and byte_size(value) <= 5_120 do
    recipients = value |> String.split(",") |> Enum.map(&String.trim/1)

    unless length(recipients) in 1..20 and Enum.all?(recipients, &real_recipient?/1) do
      invalid!("SMTP_RECIPIENT_ALLOWLIST must contain 1 to 20 real email addresses")
    end

    recipients |> Enum.map(&String.downcase/1) |> Enum.uniq()
  end

  defp allowlist(_),
    do: invalid!("SMTP_RECIPIENT_ALLOWLIST is required for staging SMTP")

  defp address?(value) when is_binary(value),
    do: byte_size(value) in 3..254 and Regex.match?(@address, value)

  defp address?(_), do: false
  defp invalid!(message), do: raise(ArgumentError, message)
end
