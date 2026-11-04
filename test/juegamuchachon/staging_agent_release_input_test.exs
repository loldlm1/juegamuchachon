defmodule Juegamuchachon.StagingAgentReleaseInputTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.{Accounts, Release, Repo}

  test "private staging provision input is bounded, exact and never printed" do
    for input <- [
          "",
          "not json",
          String.duplicate("x", 4097),
          ~s({"email":"staging-agent@juegamuchachon.invalid","password":"synthetic private password","role":"admin"}),
          ~s({"email":null,"password":"synthetic private password"})
        ] do
      assert {:error, :invalid_input} = Release.provision_staging_agent_result(input)
    end

    output =
      ExUnit.CaptureIO.capture_io(fn ->
        assert {:error, :requires_isolated_vm} =
                 Release.provision_staging_agent_result(
                   Jason.encode!(%{
                     email: "staging-agent@juegamuchachon.invalid",
                     password: "synthetic private password"
                   })
                 )
      end)

    assert output == ""
    refute Repo.exists?(Accounts.User)
  end
end
