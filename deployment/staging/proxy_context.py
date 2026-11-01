#!/usr/bin/env python3
"""Read-only validation of the staging proxy's persistent exact-address context."""
import ipaddress
import json
import os
from pathlib import Path
import stat
import subprocess
import sys

NETWORK = 'juegamuchachon-staging_proxy'
GATEWAY = 'juegamuchachon-staging-gateway-1'
PRIVATE = tuple(ipaddress.ip_network(value) for value in ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'))


def load(path):
    path = Path(path)
    details = path.lstat()
    if not stat.S_ISREG(details.st_mode) or details.st_uid != os.geteuid() or details.st_mode & 0o022 or details.st_size > 512:
        raise ValueError('Proxy context must be a small operator-owned regular file without group/world write access.')
    values = {}
    for line in path.read_text(encoding='ascii').splitlines():
        if not line or line.startswith('#'):
            continue
        key, separator, value = line.partition('=')
        if not separator or key in values or key not in ('STAGING_PROXY_SUBNET', 'STAGING_GATEWAY_IP'):
            raise ValueError('Proxy context must contain exactly the two documented assignments.')
        values[key] = value
    if set(values) != {'STAGING_PROXY_SUBNET', 'STAGING_GATEWAY_IP'}:
        raise ValueError('Proxy context is incomplete.')
    network = ipaddress.IPv4Network(values['STAGING_PROXY_SUBNET'], strict=True)
    gateway = ipaddress.IPv4Address(values['STAGING_GATEWAY_IP'])
    if not 24 <= network.prefixlen <= 29 or not any(network.subnet_of(private) for private in PRIVATE):
        raise ValueError('Use a dedicated private IPv4 subnet with prefix24 through29.')
    if gateway not in network or gateway in (network.network_address, network.broadcast_address, network.network_address + 1):
        raise ValueError('Gateway must be a usable subnet address distinct from the Docker bridge.')
    return network, gateway


def validate(context, networks, routes):
    selected, gateway = context
    own_bridge = None
    for network in networks:
        own = network.get('Name') == NETWORK
        allocations = network.get('IPAM', {}).get('Config') or []
        if own:
            labels = network.get('Labels') or {}
            if labels.get('com.docker.compose.project') != 'juegamuchachon-staging' or labels.get('com.docker.compose.network') != 'proxy' or network.get('Driver') != 'bridge' or not network.get('Internal'):
                raise ValueError('The existing proxy network is outside the staging ownership/isolation contract.')
            if [entry.get('Subnet') for entry in allocations] != [str(selected)]:
                raise ValueError('Existing proxy network differs from the persistent context; do not recreate it automatically.')
            own_bridge = (network.get('Options') or {}).get('com.docker.network.bridge.name') or 'br-' + network['Id'][:12]
            for endpoint in (network.get('Containers') or {}).values():
                address = ipaddress.IPv4Interface(endpoint['IPv4Address']).ip
                if (endpoint['Name'] == GATEWAY) != (address == gateway):
                    raise ValueError('The pinned address and gateway endpoint do not match; stop and review the context.')
        else:
            for entry in allocations:
                allocated = ipaddress.ip_network(entry['Subnet'])
                if allocated.version == 4 and selected.overlaps(allocated):
                    raise ValueError('The selected proxy subnet overlaps another Docker network.')
    for route in routes:
        destination = route.get('dst', 'default')
        if destination == 'default':
            continue
        allocated = ipaddress.ip_network(destination, strict=False)
        if allocated.version != 4 or allocated.prefixlen == 0:
            continue
        if own_bridge and route.get('dev') == own_bridge and allocated.subnet_of(selected):
            continue
        if selected.overlaps(allocated):
            raise ValueError('The selected proxy subnet overlaps a host route.')


def main(arguments):
    if len(arguments) != 1:
        raise ValueError('Usage: proxy_context.py OPERATOR_PROXY_ENV')
    context = load(arguments[0])
    names = subprocess.check_output(['docker', 'network', 'ls', '--quiet'], text=True, timeout=10).split()
    networks = json.loads(subprocess.check_output(['docker', 'network', 'inspect', *names], text=True, timeout=10)) if names else []
    routes = json.loads(subprocess.check_output(['ip', '-j', '-4', 'route', 'show', 'table', 'all'], text=True, timeout=10))
    validate(context, networks, routes)
    print('Staging proxy context validated; no network or configuration was changed.')


if __name__ == '__main__':
    try:
        main(sys.argv[1:])
    except (ValueError, OSError, subprocess.SubprocessError):
        raise SystemExit('Invalid or conflicting staging proxy context; review configuration and host network inventory.')
