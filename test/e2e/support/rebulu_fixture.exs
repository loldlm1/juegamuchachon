defmodule Juegamuchachon.RebuluBrowserHarness do
  def seed do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec117_i121"
    true = System.get_env("E2E_REBULU") == "1"
    false = Juegamuchachon.Games.InternalFixture.enabled?()
    false = Juegamuchachon.Games.SnakePreview.enabled?()
    Logger.configure(level: :warning)
    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 8)

    users =
      for side <- ["one", "two"] do
        user =
          Juegamuchachon.AccountsFixtures.user_fixture(%{
            email: "rebulu-native-#{side}-#{suffix}@example.test",
            username: "rebulu_#{side}_#{suffix}",
            password: "synthetic player password 2026"
          })

        {:ok, _} =
          Juegamuchachon.Wallets.recharge(Juegamuchachon.Accounts.Scope.for_user(user), %{
            "amount" => "300",
            "operation_id" => Ecto.UUID.generate()
          })

        user.username
      end

    {:ok, room} = Juegamuchachon.Rooms.open_game_room("rebulu")
    IO.puts("REBULU_NATIVE:" <> Jason.encode!(%{room: room.id, users: users}))
  end
end
