defmodule JuegamuchachonWeb.ErrorHTML do
  use JuegamuchachonWeb, :html

  def render(template, _assigns), do: message(template)

  def message("400" <> _), do: "Solicitud inválida."
  def message("401" <> _), do: "Inicia sesión para continuar."
  def message("403" <> _), do: "No tienes acceso a esta acción."
  def message("404" <> _), do: "Página no encontrada"
  def message("422" <> _), do: "Revisa los datos e intenta de nuevo."
  def message("429" <> _), do: "Demasiados intentos. Intenta más tarde."
  def message("503" <> _), do: "Estamos en mantenimiento. Vuelve pronto."
  def message(_), do: "Ocurrió un error. Intenta de nuevo más tarde."
end
