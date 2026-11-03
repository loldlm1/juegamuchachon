defmodule JuegamuchachonWeb.DeploymentConfigurationTest do
  use ExUnit.Case, async: false

  @keys ~w(APP_ENV PHX_HOST DATABASE_URL SECRET_KEY_BASE PHX_SERVER POOL_SIZE PORT MFA_ENCRYPTION_KEY TRUSTED_PROXY_IP SNAKE_STAGING_ENABLED)

  setup do
    previous = Map.new(@keys, &{&1, System.get_env(&1)})
    System.delete_env("TRUSTED_PROXY_IP")

    System.put_env(%{
      "APP_ENV" => "staging",
      "PHX_HOST" => "juegamuchachon-staging.duckdns.org",
      "DATABASE_URL" => "ecto://juegamuchachon_staging:fixture@db/juegamuchachon_staging",
      "SECRET_KEY_BASE" => String.duplicate("fixture-only-", 8),
      "MFA_ENCRYPTION_KEY" => Base.encode64(:binary.copy(<<1>>, 32)),
      "PHX_SERVER" => "true",
      "POOL_SIZE" => "5",
      "PORT" => "4000"
    })

    on_exit(fn ->
      Enum.each(previous, fn
        {key, nil} -> System.delete_env(key)
        {key, value} -> System.put_env(key, value)
      end)
    end)

    :ok
  end

  test "staging release has its own environment, exact HTTPS origin and isolated mail" do
    configuration = release_configuration()
    app = Keyword.fetch!(configuration, :juegamuchachon)
    endpoint = Keyword.fetch!(app, JuegamuchachonWeb.Endpoint)

    assert app[:environment] == :staging

    assert endpoint[:url] == [
             host: "juegamuchachon-staging.duckdns.org",
             port: 443,
             scheme: "https"
           ]

    assert endpoint[:check_origin] == ["https://juegamuchachon-staging.duckdns.org"]
    assert app[Juegamuchachon.Mailer][:adapter] == Swoosh.Adapters.Local
  end

  test "dormant production configuration uses its separate origin and database" do
    System.put_env(%{
      "APP_ENV" => "production",
      "PHX_HOST" => "juegamuchachon.duckdns.org",
      "DATABASE_URL" => "ecto://juegamuchachon_production:fixture@db/juegamuchachon_production"
    })

    configuration = release_configuration()
    app = Keyword.fetch!(configuration, :juegamuchachon)
    endpoint = Keyword.fetch!(app, JuegamuchachonWeb.Endpoint)

    assert app[:environment] == :production
    assert endpoint[:check_origin] == ["https://juegamuchachon.duckdns.org"]
    assert app[Juegamuchachon.Repo][:url] =~ "/juegamuchachon_production"
  end

  test "snake staging capability is a separate default-off opt-in and production remains dormant" do
    System.delete_env("SNAKE_STAGING_ENABLED")
    assert release_configuration()[:juegamuchachon][:snake_staging_enabled] == false
    System.put_env("SNAKE_STAGING_ENABLED", "true")
    assert release_configuration()[:juegamuchachon][:snake_staging_enabled] == true

    System.put_env(%{
      "APP_ENV" => "production",
      "PHX_HOST" => "juegamuchachon.duckdns.org",
      "DATABASE_URL" => "ecto://juegamuchachon_production:fixture@db/juegamuchachon_production"
    })

    assert release_configuration()[:juegamuchachon][:snake_staging_enabled] == false
  end

  test "a release fails closed without an explicit deployment environment" do
    System.delete_env("APP_ENV")
    assert_raise System.EnvError, fn -> release_configuration() end
  end

  test "staging cannot be configured with the production host" do
    System.put_env("PHX_HOST", "juegamuchachon.duckdns.org")
    assert_raise ArgumentError, ~r/PHX_HOST.*APP_ENV/, fn -> release_configuration() end
  end

  test "staging cannot connect using the production database or role" do
    System.put_env(
      "DATABASE_URL",
      "ecto://juegamuchachon_production:fixture@db/juegamuchachon_production"
    )

    assert_raise ArgumentError, ~r/DATABASE_URL.*APP_ENV/, fn -> release_configuration() end
  end

  test "a short release signing secret is rejected without exposing its value" do
    System.put_env("SECRET_KEY_BASE", "fixture-short")
    assert_raise ArgumentError, ~r/SECRET_KEY_BASE.*64/, fn -> release_configuration() end
  end

  test "database URL options fail before Ecto can include credentials in startup errors" do
    System.put_env(
      "DATABASE_URL",
      "ecto://juegamuchachon_staging:private-fixture@db/juegamuchachon_staging?pool_size=invalid"
    )

    exception = assert_raise ArgumentError, fn -> release_configuration() end
    refute Exception.message(exception) =~ "private-fixture"
  end

  test "a database URL cannot silently fall back from an empty host" do
    System.put_env(
      "DATABASE_URL",
      "ecto://juegamuchachon_staging:fixture@/juegamuchachon_staging"
    )

    assert_raise ArgumentError, ~r/DATABASE_URL/, fn -> release_configuration() end
  end

  test "proxy authority defaults to none and accepts one exact configured gateway" do
    assert release_configuration()[:juegamuchachon][:trusted_proxy_ips] == []
    System.put_env("TRUSTED_PROXY_IP", "172.30.77.2")
    assert release_configuration()[:juegamuchachon][:trusted_proxy_ips] == [{172, 30, 77, 2}]
  end

  test "proxy authority rejects broad ranges chained and malformed configuration without echo" do
    for value <- [
          "",
          "172.16.0.0/12",
          "172.30.77.2,172.30.77.3",
          "gateway",
          "127.1",
          "0.0.0.0",
          "::1",
          "172.30.77.2:4000"
        ] do
      System.put_env("TRUSTED_PROXY_IP", value)
      error = assert_raise ArgumentError, fn -> release_configuration() end
      assert Exception.message(error) == "TRUSTED_PROXY_IP must be one exact IPv4 gateway address"
    end
  end

  defp release_configuration do
    Config.Reader.read!(Path.expand("../../config/runtime.exs", __DIR__), env: :prod)
  end
end
