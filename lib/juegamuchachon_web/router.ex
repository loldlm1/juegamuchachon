defmodule JuegamuchachonWeb.Router do
  use JuegamuchachonWeb, :router

  import JuegamuchachonWeb.UserAuth

  pipeline :browser do
    plug JuegamuchachonWeb.ClientIP
    plug :accepts, ["html"]
    plug :fetch_session
    plug :fetch_live_flash
    plug :put_root_layout, html: {JuegamuchachonWeb.Layouts, :root}
    plug :protect_from_forgery
    plug :put_secure_browser_headers
    plug :fetch_current_scope_for_user
    plug JuegamuchachonWeb.AccountLimits
  end

  pipeline :rooms_integration do
    plug JuegamuchachonWeb.RoomsAccess
  end

  pipeline :api do
    plug :accepts, ["json"]
  end

  pipeline :admin_owner do
    plug JuegamuchachonWeb.AdminAuth, :owner
  end

  pipeline :admin_mfa do
    plug JuegamuchachonWeb.AdminAuth, :mfa
  end

  scope "/admin", JuegamuchachonWeb do
    pipe_through [:browser, :admin_owner]
    get "/mfa/enroll", AdminController, :enroll
    post "/mfa/start", AdminController, :start_enrollment
    post "/mfa/enroll", AdminController, :confirm_enrollment
    get "/mfa/challenge", AdminController, :challenge
    post "/mfa/challenge", AdminController, :verify
    get "/mfa/recovery", AdminController, :recovery
    post "/mfa/recovery", AdminController, :recover
  end

  scope "/admin", JuegamuchachonWeb do
    pipe_through [:browser, :admin_owner, :admin_mfa]
    live "/", AdminLive.Index, :index
    live "/usuarios", AdminLive.Users, :index
    live "/usuarios/:id", AdminLive.UserDetail, :show
    live "/usuarios/:id/movimientos/:operation_id", AdminLive.MovementSource, :operation
    live "/usuarios/:id/partidas/:match_id", AdminLive.MovementSource, :result
    get "/salas/configuracion", AdminRoomSettingsController, :edit
    post "/salas/configuracion", AdminRoomSettingsController, :update
    post "/salas/disponibilidad", AdminRoomSettingsController, :modes
    post "/salas/mantenimiento", AdminRoomSettingsController, :admission
  end

  scope "/", JuegamuchachonWeb do
    pipe_through :browser

    get "/", PageController, :home
    get "/health", HealthController, :show
    get "/partidas/:id/acceso", GameController, :access
    get "/terminos", PageController, :terms
    get "/juegos/:slug", PageController, :information
    post "/juegos/incidencias", GameDiagnosticController, :create
    post "/juegos/:slug/:mode", PageController, :launch
  end

  # Other scopes may use custom stacks.
  # scope "/api", JuegamuchachonWeb do
  #   pipe_through :api
  # end

  # Enable LiveDashboard and Swoosh mailbox preview in development
  if Application.compile_env(:juegamuchachon, :dev_routes) do
    # If you want to use the LiveDashboard in production, you should put
    # it behind authentication and allow only admins to access it.
    # If your application does not have an admins-only section yet,
    # you can use Plug.BasicAuth to set up some basic authentication
    # as long as you are also using SSL (which you should anyway).
    import Phoenix.LiveDashboard.Router

    scope "/dev" do
      pipe_through :browser

      live_dashboard "/dashboard", metrics: JuegamuchachonWeb.Telemetry
      forward "/mailbox", Plug.Swoosh.MailboxPreview
    end
  end

  scope "/", JuegamuchachonWeb do
    pipe_through [
      :browser,
      :rooms_integration,
      :require_authenticated_user,
      :require_confirmed_user
    ]

    live_session :integration_rooms,
      on_mount: [{JuegamuchachonWeb.UserAuth, :require_confirmed}] do
      live "/salas", RoomsLive, :index
      live "/salas/:id", RoomsLive, :show
      live "/partidas/:id/resultado", MatchResultLive, :show
    end

    post "/salas/:id/entrar", RoomController, :join
    post "/salas/:id/salir", RoomController, :leave
    get "/partidas/:id", GameController, :show
  end

  scope "/", JuegamuchachonWeb do
    pipe_through [:browser, :rooms_integration, :require_authenticated_user]
    get "/practica/integracion", PracticeController, :show
    get "/practica/integracion/worker.js", PracticeController, :worker
  end

  scope "/", JuegamuchachonWeb do
    pipe_through [:browser, :require_authenticated_user]
    get "/practica/que-bolas", PracticeController, :bolas
    get "/practica/rebulu", PracticeController, :rebulu
  end

  ## Authentication routes

  scope "/", JuegamuchachonWeb do
    pipe_through [:browser, :require_authenticated_user, :require_confirmed_user]

    live_session :confirmed_player,
      on_mount: [{JuegamuchachonWeb.UserAuth, :require_confirmed}] do
      live "/saldo", WalletLive, :show
    end

    post "/saldo/recargas", WalletController, :recharge
    post "/saldo/retiros", WalletController, :withdraw
  end

  scope "/", JuegamuchachonWeb do
    pipe_through [:browser, :require_authenticated_user]
    get "/users/username", UsernameController, :new
    post "/users/username", UsernameController, :update
    get "/users/onboarding", OwnerOnboardingController, :new
    post "/users/onboarding", OwnerOnboardingController, :update
  end

  scope "/", JuegamuchachonWeb do
    pipe_through [:browser, :require_authenticated_user, :require_completed_onboarding]

    live_session :require_authenticated_user,
      on_mount: [{JuegamuchachonWeb.UserAuth, :require_authenticated}] do
      live "/users/settings", UserLive.Settings, :edit
      live "/users/settings/confirm-email/:token", UserLive.Settings, :confirm_email
    end

    post "/users/update-password", UserSessionController, :update_password
  end

  scope "/", JuegamuchachonWeb do
    pipe_through [:browser]

    live_session :current_user,
      on_mount: [{JuegamuchachonWeb.UserAuth, :mount_current_scope}] do
      live "/ranking", RankingLive, :index
      live "/users/register", UserLive.Registration, :new
      live "/users/log-in", UserLive.Login, :new
    end

    get "/users/forgot-password", PasswordResetController, :new
    post "/users/forgot-password", PasswordResetController, :request
    get "/users/reset-password/:token", PasswordResetController, :show
    post "/users/reset-password", PasswordResetController, :update
    post "/users/verification", EmailVerificationController, :resend
    get "/users/verification", EmailVerificationController, :status
    get "/users/verify-email/:token", EmailVerificationController, :show
    post "/users/verify-email", EmailVerificationController, :confirm
    post "/users/log-in", UserSessionController, :create
    delete "/users/log-out", UserSessionController, :delete
  end
end
