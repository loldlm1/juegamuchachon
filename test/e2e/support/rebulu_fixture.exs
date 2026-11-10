defmodule Juegamuchachon.RebuluBrowserHarness do
  def seed do
    true =
      System.fetch_env!("PGDATABASE") in [
        "juegamuchachon_e2e_spec117_i123",
        "juegamuchachon_e2e_spec117_i123rev"
      ]

    true = System.get_env("E2E_REBULU") == "1"
    false = Juegamuchachon.Games.InternalFixture.enabled?()
    false = Juegamuchachon.Games.SnakePreview.enabled?()
    Logger.configure(level: :warning)
    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 8)

    users =
      for side <- 1..6 do
        user =
          Juegamuchachon.AccountsFixtures.user_fixture(%{
            email: "rebulu-native-#{side}-#{suffix}@example.test",
            username:
              if(side == 1, do: "PlayerName_#{suffix}1", else: "rebulu_#{side}_#{suffix}"),
            password: "synthetic player password 2026"
          })

        {:ok, _} =
          Juegamuchachon.Wallets.recharge(Juegamuchachon.Accounts.Scope.for_user(user), %{
            "amount" => "300",
            "operation_id" => Ecto.UUID.generate()
          })

        user.username
      end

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

    IO.puts("REBULU_NATIVE:" <> Jason.encode!(%{room: room.id, users: users}))
  end
end
