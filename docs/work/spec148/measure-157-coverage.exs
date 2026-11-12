# Run after the focused --cover --export-coverage=t09 journeys. This reports the
# affected executable modules; no project threshold or exclusion is changed.
Mix.ensure_application!(:tools)
{:ok, _} = :cover.start()
:ok = :cover.import(~c"cover/t09.coverdata")

modules = [
  JuegamuchachonWeb.PlayerPresentation,
  JuegamuchachonWeb.Layouts,
  JuegamuchachonWeb.PageHTML,
  JuegamuchachonWeb.PageController,
  JuegamuchachonWeb.PasswordResetHTML,
  JuegamuchachonWeb.EmailVerificationHTML,
  JuegamuchachonWeb.UsernameHTML,
  JuegamuchachonWeb.OwnerOnboardingHTML,
  JuegamuchachonWeb.UserLive.Login,
  JuegamuchachonWeb.UserLive.Registration,
  JuegamuchachonWeb.UserLive.Settings,
  JuegamuchachonDesign.Components.Shell,
  JuegamuchachonDesign.Components.Discovery,
  JuegamuchachonDesign.Components.Account,
  JuegamuchachonDesign.Components.UI
]

rows =
  Enum.map(modules, fn module ->
    {:ok, lines} = :cover.analyse(module, :coverage, :line)
    covered = Enum.count(lines, fn {_, {hit, _}} -> hit > 0 end)
    total = length(lines)
    missed = for {{_, line}, {0, _}} <- lines, do: line

    %{
      module: inspect(module),
      covered: covered,
      total: total,
      percentage: Float.round(covered * 100 / max(total, 1), 2),
      missed_lines: missed
    }
  end)

covered = Enum.sum(Enum.map(rows, & &1.covered))
total = Enum.sum(Enum.map(rows, & &1.total))
percentage = Float.round(covered * 100 / total, 2)

report = %{
  scope: "T09 affected executable Elixir lines, focused HTTP/LiveView suite",
  covered: covered,
  total: total,
  percentage: percentage,
  modules: rows
}

File.write!("docs/work/spec148/coverage-157.json", Jason.encode!(report, pretty: true) <> "\n")
IO.puts("T09 affected line coverage: #{covered}/#{total} (#{percentage}%)")
if percentage < 80, do: System.halt(1)
