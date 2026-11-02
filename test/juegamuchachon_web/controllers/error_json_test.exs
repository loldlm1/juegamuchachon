defmodule JuegamuchachonWeb.ErrorJSONTest do
  use JuegamuchachonWeb.ConnCase, async: true

  test "renders 404" do
    assert JuegamuchachonWeb.ErrorJSON.render("404.json", %{}) == %{
             errors: %{detail: "Página no encontrada"}
           }
  end

  test "renders 500" do
    assert JuegamuchachonWeb.ErrorJSON.render("500.json", %{}) ==
             %{errors: %{detail: "Ocurrió un error. Intenta de nuevo más tarde."}}
  end
end
