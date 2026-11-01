defmodule Juegamuchachon.AdminSecretTest do
  use ExUnit.Case, async: false
  alias Juegamuchachon.Admin.Secret

  setup do
    key = Application.get_env(:juegamuchachon, :mfa_encryption_key)
    environment = Application.get_env(:juegamuchachon, :environment)

    on_exit(fn ->
      Application.put_env(:juegamuchachon, :mfa_encryption_key, key)
      Application.put_env(:juegamuchachon, :environment, environment)
    end)

    Application.put_env(:juegamuchachon, :mfa_encryption_key, :crypto.strong_rand_bytes(32))
    :ok
  end

  test "encryption uses fresh nonces and binds the secret to account and environment" do
    secret = :crypto.strong_rand_bytes(20)
    {:ok, first} = Secret.encrypt(123, secret)
    {:ok, second} = Secret.encrypt(123, secret)
    assert byte_size(first) == 49
    assert first != second
    assert {:ok, ^secret} = Secret.decrypt(123, first)
    assert Secret.decrypt(456, first) == {:error, :secret_unavailable}
    Application.put_env(:juegamuchachon, :environment, :another_environment)
    assert Secret.decrypt(123, first) == {:error, :secret_unavailable}
  end

  test "malformed envelopes, truncated tags and ciphertext tampering fail closed" do
    {:ok, envelope} = Secret.encrypt(123, :crypto.strong_rand_bytes(20))

    <<version, nonce::binary-size(12), tag::binary-size(16), ciphertext::binary-size(20)>> =
      envelope

    <<first, rest::binary>> = ciphertext
    corrupted = <<version, nonce::binary, tag::binary, Bitwise.bxor(first, 1), rest::binary>>
    short_tag = <<version, nonce::binary, binary_part(tag, 0, 1)::binary, ciphertext::binary>>

    for candidate <- [
          <<>>,
          nil,
          short_tag,
          corrupted,
          <<2, binary_part(envelope, 1, 48)::binary>>
        ] do
      assert Secret.decrypt(123, candidate) == {:error, :secret_unavailable}
    end
  end

  test "missing or wrong-length keys do not enable plaintext fallback" do
    for key <- [nil, <<0::128>>, "invalid"] do
      Application.put_env(:juegamuchachon, :mfa_encryption_key, key)
      assert Secret.encrypt(123, <<0::160>>) == {:error, :secret_unavailable}
    end
  end
end
