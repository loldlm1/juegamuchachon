defmodule Juegamuchachon.RoomsAdoptionBrowserFixture do
  def seed(key) when key in ["rebulu", "que-bolas"] do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec148_t10"
    true = System.fetch_env!("PORT") == "4042"
    true = System.get_env("E2E_REBULU") == "1"
    true = Juegamuchachon.Games.Rebulu.enabled?()
    true = Juegamuchachon.Games.Bolas.enabled?()
    false = Juegamuchachon.Games.InternalFixture.enabled?()
    Logger.configure(level: :warning)
    import Ecto.Query
    alias Juegamuchachon.{Repo, Rooms.Room, Rooms.Participation}

    room =
      Repo.one!(
        from r in Room,
          as: :room,
          where:
            r.game_key == ^key and r.status == "waiting" and
              not exists(from p in Participation, where: p.room_id == parent_as(:room).id),
          order_by: r.id,
          limit: 1
      )

    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 6)

    users =
      for prefix <- ["ArepitaGuasaca", "CachapaConQueso"] do
        user =
          Juegamuchachon.AccountsFixtures.user_fixture(%{
            email: "room-adoption-#{prefix}-#{suffix}@example.test",
            username: String.slice(prefix, 0, 14) <> suffix,
            password: "synthetic player password 2026"
          })

        {:ok, _} =
          Juegamuchachon.Wallets.recharge(Juegamuchachon.Accounts.Scope.for_user(user), %{
            "amount" => "1000",
            "operation_id" => Ecto.UUID.generate()
          })

        user.username
      end

    IO.puts("ROOM_ADOPTION:" <> Jason.encode!(%{room: room.id, users: users}))
  end
end
