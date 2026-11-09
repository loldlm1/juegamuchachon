# Run with the same compiled test source as the successful coverage export.
Mix.ensure_application!(:tools)
:cover.start()
[export_path] = System.argv()
:ok = :cover.import(String.to_charlist(export_path))

modules = [
  Juegamuchachon.Catalog,
  Juegamuchachon.Practice,
  JuegamuchachonWeb.PageController,
  JuegamuchachonWeb.GameController,
  JuegamuchachonWeb.GameHTML,
  JuegamuchachonWeb.PracticeController,
  JuegamuchachonWeb.PracticeHTML,
  JuegamuchachonWeb.RoomController,
  JuegamuchachonWeb.RoomsLive
]

results =
  for module <- modules do
    {:ok, entries} = :cover.analyse(module, :coverage, :line)

    lines =
      entries
      |> Enum.reject(fn {{_, line}, _} -> line == 0 end)
      |> Enum.group_by(fn {{_, line}, _} -> line end)

    true = map_size(lines) > 0

    covered =
      Enum.count(lines, fn {_, rows} ->
        Enum.any?(rows, fn {_, {hit, _}} -> hit > 0 end)
      end)

    %{
      module: inspect(module),
      covered: covered,
      total: map_size(lines),
      percent: Float.round(100 * covered / map_size(lines), 2),
      uncovered:
        for(
          {line, rows} <- lines,
          Enum.all?(rows, fn {_, {hit, _}} -> hit == 0 end),
          do: line
        )
        |> Enum.sort()
    }
  end

IO.puts(Jason.encode!(results))
