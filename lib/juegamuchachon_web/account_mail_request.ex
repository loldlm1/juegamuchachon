defmodule JuegamuchachonWeb.AccountMailRequest do
  @moduledoc "One bounded response window for public account-mail requests, independent of account eligibility."

  def run(deliver) when is_function(deliver, 1) do
    config = Application.get_env(:juegamuchachon, Juegamuchachon.Mailer, [])

    deadline =
      if config[:adapter] == Juegamuchachon.Mail.SMTP do
        window = min(config[:delivery_timeout] || 10_000, 10_000)
        System.monotonic_time(:millisecond) + window
      end

    options = if deadline, do: [delivery_deadline: deadline], else: []
    result = deliver.(options)

    if deadline do
      # Lookup, durable admission, delivery and padding share the same deadline.
      # Unknown, ineligible, capped and failed requests expose the same window.
      Process.sleep(max(deadline - System.monotonic_time(:millisecond), 0))
    end

    result
  end
end
