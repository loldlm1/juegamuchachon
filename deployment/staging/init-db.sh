#!/usr/bin/env bash
set -euo pipefail
psql --username "$POSTGRES_USER" --dbname postgres --set ON_ERROR_STOP=1 <<'SQL'
\getenv app_password STAGING_DATABASE_PASSWORD
CREATE ROLE juegamuchachon_staging LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
CREATE DATABASE juegamuchachon_staging OWNER juegamuchachon_staging;
REVOKE CONNECT ON DATABASE postgres FROM PUBLIC;
REVOKE CONNECT ON DATABASE juegamuchachon_staging FROM PUBLIC;
GRANT CONNECT ON DATABASE juegamuchachon_staging TO juegamuchachon_staging;
SQL
