defmodule JuegamuchachonWeb.CookieConfig do
  @moduledoc false

  def session_options(environment \\ environment()) do
    deployed? = environment in [:staging, :production]

    [
      store: :cookie,
      key: if(deployed?, do: "__Host-jm_#{environment}_session", else: "_juegamuchachon_key"),
      signing_salt: if(deployed?, do: "jm-#{environment}-session-v1", else: "IseIdWNK"),
      secure: deployed?,
      http_only: true,
      path: "/",
      same_site: "Lax"
    ]
  end

  def remember_me_cookie(environment \\ environment()) do
    if environment in [:staging, :production],
      do: "__Host-jm_#{environment}_remember",
      else: "_juegamuchachon_web_user_remember_me"
  end

  def remember_me_options(environment \\ environment()) do
    [
      sign: true,
      max_age: 14 * 24 * 60 * 60,
      secure: environment in [:staging, :production],
      http_only: true,
      path: "/",
      same_site: "Lax"
    ]
  end

  defp environment, do: Application.get_env(:juegamuchachon, :environment, :dev)
end
