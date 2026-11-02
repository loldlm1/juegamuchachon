defmodule JuegamuchachonWeb.ErrorJSON do
  def render(template, _assigns) do
    %{errors: %{detail: JuegamuchachonWeb.ErrorHTML.message(template)}}
  end
end
