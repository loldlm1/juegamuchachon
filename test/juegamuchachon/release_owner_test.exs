defmodule Juegamuchachon.ReleaseOwnerTest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Admin, Release, Repo}
  alias Juegamuchachon.Admin.Credential

  test "repo-only release promotion targets a confirmed existing account and returns no credentials" do
    unconfirmed = unconfirmed_user_fixture()
    assert Release.promote_owner(unconfirmed.email) == {:error, :unconfirmed}
    assert Release.promote_owner("missing-owner@example.test") == {:error, :not_found}
    owner = user_fixture()
    assert Release.promote_owner(owner.email) == :ok
    assert Release.promote_owner(owner.email) == :ok
    assert Repo.get!(Accounts.User, owner.id).role == :admin
    assert Release.promote_owner(user_fixture().email) == {:error, :owner_already_assigned}
    refute Repo.exists?(Credential)
    assert Process.whereis(Juegamuchachon.Supervisor)
  end

  test "release promotion rejects invalid input without starting account or owner creation" do
    assert Release.promote_owner(nil) == {:error, :invalid_email}
    refute Repo.exists?(Accounts.User)
    assert Admin.promote_owner("") == {:error, :invalid_email}
  end
end
