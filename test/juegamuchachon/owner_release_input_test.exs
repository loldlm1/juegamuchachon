defmodule Juegamuchachon.OwnerReleaseInputTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.{Accounts, Release, Repo}

  test "malformed and oversized operator payloads fail without account or credential output" do
    for value <- [
          "",
          "not json",
          String.duplicate("x", 4097),
          ~s({"email":"x@example.test","password":"synthetic owner password","role":"admin"})
        ] do
      assert {:error, :invalid_input} = Release.bootstrap_owner_result(value)
    end

    refute Repo.exists?(Accounts.User)
  end

  test "valid operator input cannot start a second full application or create an account inside it" do
    payload =
      Jason.encode!(%{
        email: "configured-owner@example.test",
        password: "synthetic private credential"
      })

    output =
      ExUnit.CaptureIO.capture_io(fn ->
        assert {:error, :requires_isolated_vm} = Release.bootstrap_owner_result(payload)
      end)

    assert output == ""
    refute Repo.exists?(Accounts.User)
  end
end
