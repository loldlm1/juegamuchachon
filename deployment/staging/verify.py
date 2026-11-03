#!/usr/bin/env python3
"""Verify the real staging TLS/access boundary without printing credentials."""
from http.cookies import SimpleCookie
from html.parser import HTMLParser
import json
from pathlib import Path
import socket
import ssl
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request


HOST_PROBE = """
import json, subprocess
containers = json.loads(subprocess.check_output([
    'docker', 'inspect', 'juegamuchachon-staging-app-1', 'juegamuchachon-staging-db-1', 'juegamuchachon-staging-gateway-1'
], text=True))
app, database, gateway = containers
proxy_name = 'juegamuchachon-staging_proxy'
proxy_network = json.loads(subprocess.check_output(['docker', 'network', 'inspect', proxy_name], text=True))[0]
mail_name = 'juegamuchachon-staging_mail_egress'
mail_network = json.loads(subprocess.check_output(['docker', 'network', 'inspect', mail_name], text=True))[0]
database_name = 'juegamuchachon-staging_database'
database_network = json.loads(subprocess.check_output(['docker', 'network', 'inspect', database_name], text=True))[0]
app_networks = app['NetworkSettings']['Networks']
gateway_networks = gateway['NetworkSettings']['Networks']
gateway_proxy = gateway_networks.get(proxy_name, {})
configured_proxy = [value.partition('=')[2] for value in app['Config']['Env'] if value.startswith('TRUSTED_PROXY_IP=')]
listeners = subprocess.check_output([
    'ss', '-H', '-lnt', '( sport = :4000 or sport = :5432 )'
], text=True).strip()
print(json.dumps({
    'published_ports': {item['Name']: item['HostConfig']['PortBindings'] for item in [app, database]},
    'private_port_host_listeners': bool(listeners),
    'database_context': {
        'internal': database_network['Internal'],
        'networks': sorted(database['NetworkSettings']['Networks']),
    },
    'mail_context': {
        'configured_mode': [value.partition('=')[2] for value in app['Config']['Env'] if value.startswith('MAIL_DELIVERY_MODE=')],
        'driver': mail_network['Driver'],
        'internal': mail_network['Internal'],
        'members': sorted(endpoint['Name'] for endpoint in (mail_network.get('Containers') or {}).values()),
        'app_attached': mail_name in app_networks,
        'database_attached': mail_name in database['NetworkSettings']['Networks'],
        'gateway_attached': mail_name in gateway_networks,
    },
    'proxy_context': {
        'configured_gateway': configured_proxy,
        'actual_gateway': gateway_proxy.get('IPAddress'),
        'pinned_gateway': (gateway_proxy.get('IPAMConfig') or {}).get('IPv4Address'),
        'internal': proxy_network['Internal'],
        'shared_networks': sorted(set(app_networks) & set(gateway_networks)),
        'database_on_proxy': proxy_name in database['NetworkSettings']['Networks'],
    }
}))
"""


def validate_host_isolation(host_isolation):
    assert not host_isolation["private_port_host_listeners"], "A private port has a host listener."
    assert all(not ports for ports in host_isolation["published_ports"].values()), "An app/database port is published."
    proxy = host_isolation["proxy_context"]
    assert proxy["configured_gateway"] == [proxy["actual_gateway"]] and proxy["actual_gateway"], "Proxy trust differs from the real gateway."
    assert proxy["pinned_gateway"] == proxy["actual_gateway"], "Gateway address is not pinned across replacement."
    assert proxy["internal"] and proxy["shared_networks"] == ["juegamuchachon-staging_proxy"] and not proxy["database_on_proxy"], "Proxy network isolation differs from the reviewed topology."
    database = host_isolation["database_context"]
    assert database["internal"] and database["networks"] == ["juegamuchachon-staging_database"], "Database must remain on its internal-only network."
    mail = host_isolation["mail_context"]
    assert mail["configured_mode"] in [["fake"], ["smtp"]], "Mail mode must be explicitly configured."
    assert mail["driver"] == "bridge" and not mail["internal"], "Mail egress must use its dedicated outbound bridge."
    assert mail["members"] == ["juegamuchachon-staging-app-1"], "Only the staging app may join mail egress."
    assert mail["app_attached"] and not mail["database_attached"] and not mail["gateway_attached"], "Mail egress isolation differs from the reviewed topology."


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        path = attributes.get("src") if tag == "script" else attributes.get("href") if tag == "link" and attributes.get("rel") == "stylesheet" else None
        if path:
            self.paths.append(path)


def public_origin(access):
    # Legacy access files may still contain retired gateway credentials. Never
    # forward or otherwise use them after public staging has been selected.
    if not isinstance(access, dict) or access.get("url") != "https://juegamuchachon-staging.duckdns.org":
        raise ValueError("This verifier supports only the approved staging hostname.")
    return access["url"]


def main():
    if not __debug__:
        raise SystemExit("Run staging verification without Python optimization.")
    if len(sys.argv) != 3:
        raise SystemExit("Usage: verify.py PRIVATE_ACCESS_JSON EXPECTED_SOURCE_REVISION")
    access_path = Path(sys.argv[1])
    if access_path.stat().st_mode & 0o077:
        raise SystemExit("Access credentials must be private (mode0600).")
    access = json.loads(access_path.read_text())
    base = public_origin(access)
    context = ssl.create_default_context()
    opener = urllib.request.build_opener(NoRedirect(), urllib.request.HTTPSHandler(context=context))

    def fetch(path):
        request = urllib.request.Request(base + path)
        try:
            response = opener.open(request, timeout=20)
        except urllib.error.HTTPError as error:
            response = error
        return response.code, response.headers, response.read().decode(errors="replace")

    unauthenticated, public_headers, _ = fetch("/")
    assert unauthenticated == 200, "Public staging must be reachable without gateway credentials."
    assert public_headers.get("WWW-Authenticate") is None, "The retired gateway prompt must be absent."
    health_code, _, health_body = fetch("/health")
    health = json.loads(health_body)
    assert health_code == 200 and health["status"] == "ok"
    assert health["environment"] == "staging"
    assert health["revision"] == sys.argv[2], "The target is not running the tested source revision."
    code, _, catalog = fetch("/")
    assert code == 200
    for text in ["Catálogo de juegos", "Juego personalizado", "Chapitas de prueba", "No disponible"]:
        assert text in catalog, "Expected Spanish simulation-only catalog."
    assets = Assets()
    assets.feed(catalog)
    assert assets.paths, "Expected local CSS and JavaScript."
    for path in assets.paths:
        assert path.startswith("/") and not path.startswith("//"), "External asset source is unexpected."
        assert fetch(path)[0] == 200, "A release asset is unavailable."

    code, headers, registration = fetch("/users/register")
    assert code == 200
    for text in ["Crear cuenta", "Acepto los términos", "Leer términos de uso"]:
        assert text in registration
    assert "Declaro que tengo 18 años o más" not in registration
    cookies = SimpleCookie()
    for header in headers.get_all("Set-Cookie", []):
        cookies.load(header)
    session = cookies.get("__Host-jm_staging_session")
    assert session and session["secure"] and session["httponly"]
    assert session["path"] == "/" and not session["domain"] and session["samesite"] == "Lax"
    settings_code, settings_headers, _ = fetch("/users/settings")
    assert settings_code == 302 and settings_headers["Location"] == "/users/log-in"
    admin_code, admin_headers, _ = fetch("/admin")
    assert admin_code == 302 and admin_headers["Location"] == "/users/log-in"
    assert fetch("/users/log-in/enlace-invalido")[0] == 404
    assert fetch("/dev/mailbox")[0] == 404, "Development mailbox must be absent from releases."

    host = urllib.parse.urlparse(base).hostname
    with socket.create_connection((host, 443), timeout=10) as connection:
        with context.wrap_socket(connection, server_hostname=host) as tls:
            certificate = tls.getpeercert()
            tls_version = tls.version()
    tcp_observations = {}
    for port in [4000, 5432, 65534]:
        try:
            connection = socket.create_connection((host, port), timeout=2)
        except OSError:
            tcp_observations[str(port)] = "not connected"
            continue
        connection.close()
        tcp_observations[str(port)] = "handshake completed"

    # Some network paths acknowledge SYNs even for an unused negative-control
    # port. Always verify the actual host listeners and Docker publications;
    # a successful handshake alone cannot identify an exposed service.
    host_isolation = json.loads(subprocess.check_output([
        "ssh", "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes",
        "-o", "ForwardAgent=no", "root@82.39.186.45", "python3 -"
    ], input=HOST_PROBE, text=True, timeout=30))
    validate_host_isolation(host_isolation)
    if tcp_observations["65534"] == "not connected":
        assert all(tcp_observations[str(port)] == "not connected" for port in [4000, 5432]), "A private port accepts external connections."

    print(json.dumps({
        "host": host, "tls_version": tls_version,
        "certificate_not_before": certificate["notBefore"],
        "certificate_not_after": certificate["notAfter"],
        "public_access_status": unauthenticated,
        "health": health, "catalog": "Spanish and simulation-only",
        "local_assets_checked": len(assets.paths),
        "account_screen": "Spanish consent and secure host-only staging session",
        "private_settings": "anonymous request rejected",
        "development_mailbox": "not exposed",
        "private_ports": host_isolation,
        "external_tcp_handshake_observations": tcp_observations,
        "tcp_probe_limit": "A connected unused control port makes handshake-only exposure inference inconclusive.",
        "configured_mail_mode": host_isolation["mail_context"]["configured_mode"][0],
        "external_mail_delivery": "not tested by this verifier; requires separate approved-recipient evidence",
    }, indent=2))


if __name__ == "__main__":
    main()
