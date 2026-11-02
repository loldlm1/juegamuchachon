defmodule Juegamuchachon.Admin.Secret do
  @moduledoc "Authenticated encryption of 20-byte TOTP secrets; key material is supplied at runtime."
  @version 1

  def encrypt(user_id, secret) when is_integer(user_id) and byte_size(secret) == 20 do
    with {:ok, key} <- key() do
      nonce = :crypto.strong_rand_bytes(12)

      {ciphertext, tag} =
        :crypto.crypto_one_time_aead(:aes_256_gcm, key, nonce, secret, aad(user_id), 16, true)

      {:ok,
       <<@version, nonce::binary-size(12), tag::binary-size(16), ciphertext::binary-size(20)>>}
    end
  rescue
    _ -> {:error, :secret_unavailable}
  end

  # Fixed envelope sizes also enforce the tag length that OTP's decrypt API
  # deliberately leaves for the caller to validate.
  def decrypt(
        user_id,
        <<@version, nonce::binary-size(12), tag::binary-size(16), ciphertext::binary-size(20)>>
      )
      when is_integer(user_id) do
    with {:ok, key} <- key(),
         plaintext when is_binary(plaintext) <-
           :crypto.crypto_one_time_aead(
             :aes_256_gcm,
             key,
             nonce,
             ciphertext,
             aad(user_id),
             tag,
             false
           ) do
      {:ok, plaintext}
    else
      _ -> {:error, :secret_unavailable}
    end
  rescue
    _ -> {:error, :secret_unavailable}
  end

  def decrypt(_user_id, _envelope), do: {:error, :secret_unavailable}

  defp key do
    case Application.get_env(:juegamuchachon, :mfa_encryption_key) do
      key when is_binary(key) and byte_size(key) == 32 -> {:ok, key}
      _ -> {:error, :secret_unavailable}
    end
  end

  defp aad(user_id) do
    environment = Application.fetch_env!(:juegamuchachon, :environment)
    :erlang.term_to_binary({:juegamuchachon_admin_mfa, @version, environment, user_id})
  end
end
