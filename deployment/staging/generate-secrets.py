#!/usr/bin/env python3
"""Create private staging-only files without printing credential values."""
import base64
import json
import os
from pathlib import Path
import secrets
import sys

def write_private(path, content):
    descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(descriptor, "w") as stream:
        stream.write(content)


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: generate-secrets.py PRIVATE_OUTPUT_DIRECTORY")
    destination = Path(sys.argv[1]).resolve()
    if destination.exists():
        raise SystemExit("Existing staging credentials are preserved; choose a new private directory.")

    database_password = secrets.token_hex(32)
    admin_password = secrets.token_hex(32)
    destination.mkdir(mode=0o700, parents=False)
    write_private(destination / "app.env", "\n".join([
        "APP_ENV=staging", "PHX_HOST=juegamuchachon-staging.duckdns.org",
        "PHX_SERVER=true", "PORT=4000", "POOL_SIZE=5", "RELEASE_DISTRIBUTION=none",
        "MAIL_DELIVERY_MODE=fake", "MAIL_FROM=juegamuchachon@gmail.com",
        f"DATABASE_URL=ecto://juegamuchachon_staging:{database_password}@db:5432/juegamuchachon_staging",
        "SECRET_KEY_BASE=" + base64.b64encode(secrets.token_bytes(64)).decode(),
        "MFA_ENCRYPTION_KEY=" + base64.b64encode(secrets.token_bytes(32)).decode(),
    ]) + "\n")
    write_private(destination / "database.env", "\n".join([
        "POSTGRES_USER=postgres", "POSTGRES_DB=postgres",
        f"POSTGRES_PASSWORD={admin_password}",
        f"STAGING_DATABASE_PASSWORD={database_password}",
    ]) + "\n")
    write_private(destination / "access.json", json.dumps({
        "url": "https://juegamuchachon-staging.duckdns.org",
    }, indent=2) + "\n")
    print(f"Created private staging files in {destination}; values were not printed.")


if __name__ == "__main__":
    main()
