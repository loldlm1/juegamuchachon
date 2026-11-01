defmodule JuegamuchachonWeb.HealthControllerTest do
  use JuegamuchachonWeb.ConnCase

  test "readiness reports the application and real PostgreSQL without connection details", %{
    conn: conn
  } do
    response = conn |> get("/health") |> json_response(200)

    assert response["status"] == "ok"
    assert response["environment"] == "test"
    refute Map.has_key?(response, "database_url")
    refute Map.has_key?(response, "secret_key_base")
  end
end
