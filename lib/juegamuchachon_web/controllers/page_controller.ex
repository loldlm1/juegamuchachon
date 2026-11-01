defmodule JuegamuchachonWeb.PageController do
  use JuegamuchachonWeb, :controller

  def home(conn, _params) do
    render(conn, :home)
  end
end
