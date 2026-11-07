# Read-only exact feedback0.5/N2 continuation. Original0.2 reader stays separate.
alias Juegamuchachon.{Benchmarks, Repo}
database = System.fetch_env!("PGDATABASE")
true = String.match?(database, ~r/^juegamuchachon_e2e_spec97_i107(_[a-z0-9]+)?$/)
selection = System.fetch_env!("CULEBREO_LOCAL_PROFILE")
true = selection in ["feedback-0.5.0", "feedback-0.5.1", "feedback-0.5.2"]

profile_name =
  Map.fetch!(
    %{
      "feedback-0.5.0" => "snake12-feedback",
      "feedback-0.5.1" => "snake12-camera",
      "feedback-0.5.2" => "snake12-display"
    },
    selection
  )

reader =
  Map.fetch!(
    %{
      "feedback-0.5.0" => :verify_growth_candidate,
      "feedback-0.5.1" => :verify_growth_camera,
      "feedback-0.5.2" => :verify_growth_display
    },
    selection
  )

{:ok, run} = Ecto.UUID.cast(System.fetch_env!("BENCHMARK_RUN_ID"))
path = "/tmp/jm-benchmark-#{run}.json"
%{type: :regular, mode: mode, size: size} = File.lstat!(path)
true = Bitwise.band(mode, 0o077) == 0 and size <= 65_536
m = path |> File.read!() |> Jason.decode!()
true = m["run_id"] == run and m["schema"] == "jm-benchmark-actors-v1"
true = m["profile"]["name"] == profile_name
true = Benchmarks.Operator.valid_saved_profile?(m["profile"])
m = Map.update!(m, "actors", &Enum.map(&1, fn actor -> Map.delete(actor, "password") end))
for app <- [:ecto_sql, :postgrex], do: {:ok, _} = Application.ensure_all_started(app)
config = Application.fetch_env!(:juegamuchachon, Repo) |> Keyword.put(:log, false)
Application.put_env(:juegamuchachon, Repo, config)

{:ok, result, _} =
  Ecto.Migrator.with_repo(Repo, fn _ -> apply(Benchmarks.SnakeCohort, reader, [m]) end)

IO.puts("BENCHMARK_JSON:" <> Jason.encode!(result))
