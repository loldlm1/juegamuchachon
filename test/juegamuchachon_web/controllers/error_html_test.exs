defmodule JuegamuchachonWeb.ErrorHTMLTest do
  use JuegamuchachonWeb.ConnCase, async: true

  # Bring render_to_string/4 for testing custom views
  import Phoenix.Template, only: [render_to_string: 4]

  test "renders 404.html" do
    assert render_to_string(JuegamuchachonWeb.ErrorHTML, "404", "html", []) ==
             "Página no encontrada"
  end

  test "renders 500.html" do
    assert render_to_string(JuegamuchachonWeb.ErrorHTML, "500", "html", []) ==
             "Ocurrió un error. Intenta de nuevo más tarde."
  end
end
