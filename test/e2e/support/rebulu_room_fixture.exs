defmodule Juegamuchachon.RebuluRoomBrowserFixture do
  def seed do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec117_i122"
    true = System.get_env("E2E_REBULU") == "1"
    false = Juegamuchachon.Games.InternalFixture.enabled?()
    false = Juegamuchachon.Games.SnakePreview.enabled?()
    Logger.configure(level: :warning)
    import Ecto.Query
    alias Juegamuchachon.{Repo, Rooms.Room, Rooms.Participation}

    room =
      Repo.one!(
        from r in Room,
          as: :room,
          where:
            r.game_key == "rebulu" and r.status == "waiting" and
              not exists(from p in Participation, where: p.room_id == parent_as(:room).id),
          limit: 1
      )

    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 8)

    users =
      for side <- ["one", "two"] do
        user =
          Juegamuchachon.AccountsFixtures.user_fixture(%{
            email: "room-native-#{side}-#{suffix}@example.test",
            username: "room_#{side}_#{suffix}",
            password: "synthetic player password 2026"
          })

        {:ok, _} =
          Juegamuchachon.Wallets.recharge(Juegamuchachon.Accounts.Scope.for_user(user), %{
            "amount" => "300",
            "operation_id" => Ecto.UUID.generate()
          })

        user.username
      end

    IO.puts("REBULU_ROOM_NATIVE:" <> Jason.encode!(%{room: room.id, users: users}))
  end
end
