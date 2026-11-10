defmodule Juegamuchachon.BolasBrowserFixture do
  def seed do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec117_i127"
    true = System.get_env("E2E_BOLAS") == "1"
    false = Juegamuchachon.Games.InternalFixture.enabled?()
    false = Juegamuchachon.Games.Rebulu.enabled?()
    false = Juegamuchachon.Games.SnakePreview.enabled?()
    Logger.configure(level: :warning)
    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 8)

    users =
      for side <- 1..2 do
        user =
          Juegamuchachon.AccountsFixtures.user_fixture(%{
            email: "bolas-native-#{side}-#{suffix}@example.test",
            username: "bolas_#{side}_#{suffix}",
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
            r.game_key == "que-bolas" and r.status == "waiting" and
              not exists(from p in Participation, where: p.room_id == parent_as(:room).id),
          limit: 1
      )

    IO.puts("BOLAS_NATIVE:" <> Jason.encode!(%{room: room.id, users: users}))
  end
end
