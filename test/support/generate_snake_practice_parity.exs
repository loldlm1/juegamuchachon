# Regenerate supplementary numerical frames from the accepted Elixir implementation.
# Run locally with: bin/mix-local run --no-start test/support/generate_snake_practice_parity.exs
# These internal state fixtures are never loaded by a player request or release.
alias Juegamuchachon.Games.{
  Snake,
  SnakeConfiguredProfile,
  SnakeSteeringProfile,
  SnakeImpulsoProfile,
  SnakeCoilingProfile,
  SnakeFeedbackProfile
}

for {profile, path, steering?} <- [
      {SnakeConfiguredProfile, "test/support/snake_practice_parity.json", false},
      {SnakeSteeringProfile, "test/support/snake_steering_practice_parity.json", true},
      {SnakeImpulsoProfile, "test/support/snake_impulso_practice_parity.json", true},
      {SnakeCoilingProfile, "test/support/snake_coiling_practice_parity.json", true},
      {SnakeFeedbackProfile, "test/support/snake_feedback_practice_parity.json", true}
    ] do
  {:ok, q} = profile.quote()
  {:ok, c} = profile.freeze(q)
  # Internal supplementary numerical fixtures: never loaded by the application or a request.
  cases =
    for {name, tick, patches, inputs} <-
          [
            {"ordinary growth", 0, %{}, [{1, 0.0, false}]},
            {"prepaid turning boost", 0, %{1 => %{score: 5}}, [{1, 0.3, true}, {2, -2.0, false}]},
            {"symmetric head contact", 0,
             %{
               1 => %{x: -10.0, y: 0.0, body: [{-10.0, 0.0}, {-58.0, 0.0}]},
               2 => %{x: 10.0, y: 0.0, body: [{10.0, 0.0}, {58.0, 0.0}]}
             }, []},
            {"late retained boundary return", 4799,
             %{
               1 => %{
                 x: 391.0,
                 y: 0.0,
                 angle: 0.0,
                 target: 0.0,
                 score: 101,
                 body: [{391.0, 0.0}, {343.0, 0.0}]
               }
             }, []}
          ] ++
            if(steering?,
              do: [
                {"medium size-aware turn", 1000, %{1 => %{score: 100}}, [{1, 1.5, false}]},
                {"medium size-aware boost", 1000, %{1 => %{score: 100}}, [{1, 1.5, true}]},
                {"capped large turn", 5600, %{1 => %{score: 600}}, [{1, 1.5, false}]}
              ],
              else: []
            ) do
      state = Snake.init([1, 2], c, 0)

      food =
        [%{id: 1, x: -140.0, y: 0.0, kind: :natural, value: 1}] ++
          for(i <- 2..40, do: %{id: i, x: i * 2.0 - 40, y: -300.0, kind: :natural, value: 1})

      players =
        Map.new(state.players, fn {id, p} -> {id, Map.merge(p, Map.get(patches, id, %{}))} end)

      state = %{state | tick: tick, elapsed_ms: tick * 50, food: food, players: players}

      state =
        Enum.reduce(inputs, state, fn {id, angle, boost}, s ->
          Snake.input(s, id, %{angle: angle, boost: boost}, tick * 50)
        end)

      {frames, _} =
        Enum.map_reduce(1..10, state, fn i, s ->
          s = Snake.tick(s, (tick + i) * 50)
          frame = Map.merge(Snake.snapshot(s), Snake.own_impulso(s, 1))

          frame =
            if profile in [SnakeCoilingProfile, SnakeFeedbackProfile],
              do:
                Map.put(frame, "raw_angles", Map.new(s.players, fn {id, p} -> {id, p.angle} end)),
              else: frame

          {frame, s}
        end)

      patches =
        Map.new(patches, fn {id, p} ->
          {id,
           Map.update(p, :body, nil, fn body -> Enum.map(body, fn {x, y} -> %{x: x, y: y} end) end)
           |> Enum.reject(fn {_, v} -> is_nil(v) end)
           |> Map.new()}
        end)

      food_items = Map.new(Enum.flat_map(frames, & &1["food"]), &{&1["id"], &1})

      frames =
        Enum.map(
          frames,
          &Map.update!(&1, "food", fn items -> Enum.map(items, fn f -> f["id"] end) end)
        )

      %{
        name: name,
        tick: tick,
        food: food,
        food_items: food_items,
        patches: patches,
        inputs:
          Enum.map(inputs, fn {id, angle, boost} -> %{id: id, angle: angle, boost: boost} end),
        frames: frames
      }
    end

  contents = Jason.encode!(%{profile: c, cases: cases})
  # Preserve existing historical bytes when only the map encoder's key order differs.
  unless File.exists?(path) and Jason.decode!(File.read!(path)) == Jason.decode!(contents),
    do: File.write!(path, contents)
end
