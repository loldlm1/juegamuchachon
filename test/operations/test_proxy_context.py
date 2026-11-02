import base64
import copy
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import http.client
import importlib.util
import ipaddress
import json
from pathlib import Path
import queue
import secrets
import socket
import subprocess
import tempfile
import threading
import time
import unittest
from unittest.mock import patch
import uuid

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('proxy_context', ROOT / 'deployment/staging/proxy_context.py')
proxy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(proxy)
CADDY = 'caddy:2.11.7-alpine@sha256:e70b164da81ef698b3ad19af799ea6086ce6d9e48ed4079eb9fe26f6fbf14ee5'


class ContextTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / 'proxy.env'
        self.path.write_text('STAGING_PROXY_SUBNET=172.30.77.0/29\nSTAGING_GATEWAY_IP=172.30.77.2\n')
        self.path.chmod(0o600)
        self.context = proxy.load(self.path)
        self.own = {'Name': proxy.NETWORK, 'Id': '123456789012ffffffff', 'Driver': 'bridge', 'Internal': True,
                    'Labels': {'com.docker.compose.project': 'juegamuchachon-staging', 'com.docker.compose.network': 'proxy'},
                    'IPAM': {'Config': [{'Subnet': '172.30.77.0/29'}]}, 'Containers': {
                        'gateway': {'Name': proxy.GATEWAY, 'IPv4Address': '172.30.77.2/29'},
                        'app': {'Name': 'juegamuchachon-staging-app-1', 'IPv4Address': '172.30.77.3/29'}}}

    def test_context_is_strict_private_and_persistent(self):
        self.assertEqual(str(self.context[0]), '172.30.77.0/29')
        self.assertEqual(str(self.context[1]), '172.30.77.2')
        proxy.validate(self.context, [], [{'dst': 'default'}])
        proxy.validate(self.context, [self.own], [{'dst': '172.30.77.0/29', 'dev': 'br-123456789012'}, {'dst': '172.30.77.1', 'dev': 'br-123456789012'}])
        self.assertEqual(proxy.load(self.path), self.context)

    def test_invalid_file_authority_and_assignments_fail(self):
        self.path.chmod(0o666)
        with self.assertRaises(ValueError): proxy.load(self.path)
        self.path.chmod(0o600)
        with patch.object(proxy.os, 'geteuid', return_value=self.path.stat().st_uid + 1):
            with self.assertRaises(ValueError): proxy.load(self.path)
        linked = self.path.with_name('linked.env'); linked.symlink_to(self.path)
        with self.assertRaises(ValueError): proxy.load(linked)
        for body in ['x' * 513, '', 'UNKNOWN=x', 'STAGING_PROXY_SUBNET=172.30.77.0/29\nSTAGING_PROXY_SUBNET=172.30.77.0/29', 'STAGING_PROXY_SUBNET=8.8.8.0/29\nSTAGING_GATEWAY_IP=8.8.8.2', 'STAGING_PROXY_SUBNET=172.30.77.0/30\nSTAGING_GATEWAY_IP=172.30.77.2', 'STAGING_PROXY_SUBNET=172.30.77.1/29\nSTAGING_GATEWAY_IP=172.30.77.2']:
            self.path.write_text(body)
            with self.assertRaises(ValueError): proxy.load(self.path)
        for address in ['172.30.77.0', '172.30.77.1', '172.30.77.7', '172.30.78.2', '172.30.77.2,172.30.77.3']:
            self.path.write_text('STAGING_PROXY_SUBNET=172.30.77.0/29\nSTAGING_GATEWAY_IP=' + address)
            with self.assertRaises(ValueError): proxy.load(self.path)

    def test_docker_and_host_overlap_fail_without_network_mutation(self):
        foreign = {'Name': 'unrelated', 'IPAM': {'Config': [{'Subnet': '172.30.0.0/16'}]}}
        with self.assertRaises(ValueError): proxy.validate(self.context, [foreign], [])
        with self.assertRaises(ValueError): proxy.validate(self.context, [], [{'dst': '172.30.0.0/16', 'dev': 'vpn'}])
        with self.assertRaises(ValueError): proxy.validate(self.context, [self.own], [{'dst': '172.30.77.0/29', 'dev': 'other-bridge'}])
        proxy.validate(self.context, [{'Name': 'ipv6', 'IPAM': {'Config': [{'Subnet': 'fd00::/64'}]}}], [{'dst': 'fd00::/64'}])

    def test_existing_ownership_subnet_and_pinned_gateway_cannot_change_silently(self):
        for field, value in [('Labels', {}), ('Driver', 'host'), ('Internal', False), ('IPAM', {'Config': [{'Subnet': '172.30.78.0/29'}]})]:
            network = copy.deepcopy(self.own); network[field] = value
            with self.assertRaises(ValueError): proxy.validate(self.context, [network], [])
        for name, address in [('unexpected', '172.30.77.2/29'), (proxy.GATEWAY, '172.30.77.4/29')]:
            network = copy.deepcopy(self.own)
            network['Containers'] = {'endpoint': {'Name': name, 'IPv4Address': address}}
            with self.assertRaises(ValueError): proxy.validate(self.context, [network], [])

    def test_cli_reads_only_bounded_inventory(self):
        outputs = ['network-id', json.dumps([self.own]), '[]']
        with patch.object(proxy.subprocess, 'check_output', side_effect=outputs) as command:
            proxy.main([str(self.path)])
            self.assertTrue(all(call.kwargs['timeout'] == 10 for call in command.call_args_list))
        with patch.object(proxy.subprocess, 'check_output', side_effect=['', '[]']): proxy.main([str(self.path)])
        with self.assertRaises(ValueError): proxy.main([])


def docker(*arguments, **options):
    return subprocess.check_output(['docker', *arguments], stderr=subprocess.PIPE, timeout=20, **options)


class GatewayWireTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        docker('image', 'inspect', CADDY)
        cls.temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.name = 'juegamuchachon-proxy-wire-' + uuid.uuid4().hex[:12]
        cls.password = secrets.token_urlsafe(24)
        cls.seen = queue.Queue()

        class Echo(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.headers.get("X-JM-Test-Fault") == "close":
                    self.close_connection = True
                    self.connection.shutdown(socket.SHUT_RDWR)
                    self.connection.close()
                    return
                headers = {key.lower(): self.headers.get_all(key) for key in self.headers.keys()}
                if self.headers.get('Upgrade', '').lower() == 'websocket':
                    cls.seen.put(headers)
                    accept = base64.b64encode(hashlib.sha1((self.headers['Sec-WebSocket-Key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
                    self.send_response(101); self.send_header('Upgrade', 'websocket'); self.send_header('Connection', 'Upgrade'); self.send_header('Sec-WebSocket-Accept', accept); self.end_headers(); self.close_connection = True
                else:
                    data = json.dumps(headers).encode()
                    self.send_response(200); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data)
            def log_message(self, *_args): pass

        cls.echo = ThreadingHTTPServer(('127.0.0.1', 0), Echo)
        cls.addClassCleanup(lambda: (cls.echo.shutdown(), cls.echo.server_close()))
        threading.Thread(target=cls.echo.serve_forever, daemon=True).start()
        with socket.socket() as selected:
            selected.bind(('127.0.0.1', 0)); cls.port = selected.getsockname()[1]
        configuration = (ROOT / 'deployment/staging/Caddyfile').read_text().replace('juegamuchachon-staging.duckdns.org {', f'http://127.0.0.1:{cls.port} {{').replace('app:4000', f'127.0.0.1:{cls.echo.server_port}')
        path = Path(cls.temp.name) / 'Caddyfile'; path.write_text(configuration); path.chmod(0o644)
        cls.addClassCleanup(lambda: subprocess.run(['docker', 'rm', '-f', cls.name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10))
        docker('run', '-d', '--name', cls.name, '--network=host', '--user=10001:10001', '--read-only', '--cap-drop=ALL', '--cap-add=NET_BIND_SERVICE', '--security-opt=no-new-privileges:true', '--memory=96m', '--cpus=.25', '--tmpfs=/tmp', '-e', 'XDG_CONFIG_HOME=/tmp/config', '-e', 'XDG_DATA_HOME=/tmp/data', '-v', str(path) + ':/etc/caddy/Caddyfile:ro', CADDY)
        deadline = time.monotonic() + 10
        while True:
            try:
                connection = http.client.HTTPConnection('127.0.0.1', cls.port, timeout=1); connection.request('GET', '/'); response = connection.getresponse(); response.read(); connection.close()
                if response.status == 200: break
            except OSError: pass
            if time.monotonic() > deadline: raise RuntimeError('Isolated Caddy did not start.')
            time.sleep(.1)

    def request(self, path, websocket=False):
        connection = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        connection.putrequest('GET', path)
        connection.putheader('Authorization', 'Basic ' + base64.b64encode(('probe:' + self.password).encode()).decode())
        connection.putheader('X-Real-IP', '198.51.100.1'); connection.putheader('X-Real-IP', '198.51.100.2')
        connection.putheader('X-Forwarded-For', '198.51.100.3, 198.51.100.4')
        if websocket:
            connection.putheader('Upgrade', 'websocket'); connection.putheader('Connection', 'Upgrade'); connection.putheader('Sec-WebSocket-Version', '13'); connection.putheader('Sec-WebSocket-Key', base64.b64encode(secrets.token_bytes(16)).decode())
        connection.endheaders(); response = connection.getresponse()
        self.assertEqual(response.status, 101 if websocket else 200)
        headers = self.seen.get(timeout=3) if websocket else json.loads(response.read())
        connection.close()
        self.assertEqual(headers['x-real-ip'], ['127.0.0.1'])
        self.assertNotIn('authorization', headers)

    def test_gateway_failure_logs_omit_authentication_url_and_headers(self):
        marker = 'dummy-token-' + uuid.uuid4().hex
        path = '/users/log-in/' + marker + '?_csrf_token=' + marker
        connection = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        connection.request('GET', path, headers={
            'Authorization': 'Basic ' + base64.b64encode(('probe:' + self.password).encode()).decode(),
            'Cookie': 'dummy-session=' + marker,
            'Referer': 'http://127.0.0.1:' + str(self.port) + path,
            'X-CSRF-Token': marker,
            'X-JM-Test-Fault': 'close',
        })
        response = connection.getresponse()
        self.assertEqual(response.status, 502)
        response.read(); connection.close()
        deadline = time.monotonic() + 3
        while True:
            logs = subprocess.check_output(['docker', 'logs', self.name], stderr=subprocess.STDOUT, timeout=10).decode()
            rows = []
            for line in logs.splitlines():
                try: row = json.loads(line)
                except ValueError: continue
                if row.get('logger') == 'http.log.error' and row.get('status') == 502: rows.append(row)
            if rows: break
            if time.monotonic() >= deadline: self.fail('Expected actual gateway error logging')
            time.sleep(.05)
        self.assertNotIn(marker, logs)
        self.assertTrue(all('request' not in row and row.get('msg') for row in rows))

    def test_public_request_needs_no_gateway_credential(self):
        connection = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        connection.request('GET', '/')
        response = connection.getresponse()
        self.assertEqual(response.status, 200)
        self.assertIsNone(response.getheader('WWW-Authenticate'))
        payload = json.loads(response.read())
        self.assertEqual(payload['x-real-ip'], ['127.0.0.1'])
        connection.close()

    def test_actual_gateway_overwrites_forged_duplicate_http_identity(self): self.request('/')
    def test_actual_gateway_overwrites_on_longpoll_requests(self): self.request('/live/longpoll')
    def test_actual_gateway_overwrites_on_websocket_upgrade(self): self.request('/live/websocket', True)


class PinnedAddressTest(unittest.TestCase):
    def test_exact_pinned_gateway_address_survives_container_replacement(self):
        marker = 'juegamuchachon-proxy-pin-' + uuid.uuid4().hex[:12]
        probe, network, container = marker + '-allocation', marker + '-network', marker + '-gateway'
        created = []
        try:
            docker('network', 'create', probe); created.append(probe)
            allocation = json.loads(docker('network', 'inspect', probe))[0]['IPAM']['Config'][0]['Subnet']
            subnet = next(ipaddress.ip_network(allocation).subnets(new_prefix=29))
            docker('network', 'rm', probe); created.remove(probe)
            docker('network', 'create', '--internal', '--subnet', str(subnet), network); created.append(network)
            address = str(subnet.network_address + 2)
            for _ in range(2):
                docker('run', '-d', '--name', container, '--network', network, '--ip', address, '--memory=32m', '--cpus=.1', '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges:true', '--entrypoint=/bin/sh', CADDY, '-c', 'sleep 30')
                observed = json.loads(docker('inspect', '--format={{json .NetworkSettings.Networks}}', container))
                self.assertEqual(observed[network]['IPAddress'], address)
                docker('rm', '-f', container)
        finally:
            subprocess.run(['docker', 'rm', '-f', container], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10)
            for name in reversed(created): docker('network', 'rm', name)


if __name__ == '__main__': unittest.main()
