# The frozen Canvas references launch Chromium; opt in with --include legacy_canvas.
# Keep all backend, pure mechanics and parity checks active by default.
ExUnit.start(exclude: [:legacy_canvas])
Ecto.Adapters.SQL.Sandbox.mode(Juegamuchachon.Repo, :manual)
