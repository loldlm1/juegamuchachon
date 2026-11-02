"""Mail configuration/topology contracts; never contacts SMTP or a real inbox."""
import contextlib
import copy
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]


def load(name, relative):
    spec = importlib.util.spec_from_file_location(name, ROOT / relative)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


generate = load('staging_secrets', 'deployment/staging/generate-secrets.py')
verify = load('staging_verify', 'deployment/staging/verify.py')


class MailDeploymentTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.configuration = self.root / 'private'
        result = subprocess.CompletedProcess([], 0, '$2b$12$synthetic-gateway-hash', '')
        self.output = io.StringIO()
        with patch.object(generate.sys, 'argv', ['generate-secrets.py', str(self.configuration)]), patch.object(generate.subprocess, 'run', return_value=result), contextlib.redirect_stdout(self.output):
            generate.main()
        self.proxy = self.root / 'proxy.env'
        self.proxy.write_text('STAGING_PROXY_SUBNET=172.30.77.0/29\nSTAGING_GATEWAY_IP=172.30.77.2\n')

    def compose(self, mode='fake', restore=False):
        app = self.configuration / 'app.env'
        app.write_text(app.read_text().replace('MAIL_DELIVERY_MODE=fake', 'MAIL_DELIVERY_MODE=' + mode))
        if mode == 'smtp':
            app.write_text(app.read_text() + 'SMTP_USERNAME=juegamuchachon@gmail.com\nSMTP_PASSWORD=synthetic-private-password\nSMTP_RECIPIENT_ALLOWLIST=approved@gmail.com\n')
        environment = {key: value for key, value in os.environ.items() if not key.startswith(('COMPOSE_', 'STAGING_', 'DOCKER_'))}
        environment.update(APP_IMAGE='sha256:' + 'a' * 64, STAGING_CONFIG_DIR=str(self.configuration), STAGING_DATA_DIR=str(self.root / 'data'))
        compose = 'deployment/backup/restore.compose.yml' if restore else 'deployment/staging/compose.yml'
        command = ['docker', 'compose', '--env-file', str(self.proxy), '-f', str(ROOT / compose), 'config', '--format=json']
        if restore:
            command.append('--no-env-resolution')
        return json.loads(subprocess.check_output(command, env=environment, text=True, stderr=subprocess.PIPE, timeout=15))

    def test_generated_staging_defaults_to_explicit_fake_without_smtp_credentials(self):
        configuration = dict(line.split('=', 1) for line in (self.configuration / 'app.env').read_text().splitlines())
        self.assertEqual(configuration.get('MAIL_DELIVERY_MODE'), 'fake')
        self.assertEqual(configuration.get('MAIL_FROM'), 'juegamuchachon@gmail.com')
        self.assertFalse(any(key.startswith('SMTP_') for key in configuration))
        self.assertEqual(self.configuration.stat().st_mode & 0o777, 0o700)
        for filename in ['app.env', 'database.env', 'gateway.env', 'access.json']:
            path = self.configuration / filename
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            for line in path.read_text().splitlines():
                if '=' in line and line.split('=', 1)[0] in ['SECRET_KEY_BASE', 'MFA_ENCRYPTION_KEY', 'POSTGRES_PASSWORD']:
                    self.assertNotIn(line.split('=', 1)[1], self.output.getvalue())

    def test_generation_preserves_existing_credentials_and_reports_hash_failure_safely(self):
        before = {path.name: path.read_bytes() for path in self.configuration.iterdir()}
        with patch.object(generate.sys, 'argv', ['generate-secrets.py', str(self.configuration)]), patch.object(generate.subprocess, 'run') as docker:
            with self.assertRaisesRegex(SystemExit, 'preserved'):
                generate.main()
            docker.assert_not_called()
        self.assertEqual(before, {path.name: path.read_bytes() for path in self.configuration.iterdir()})
        output = self.root / 'hash-failed'
        for code, content in [(1, 'private-error-do-not-print'), (0, 'not-a-password-hash')]:
            result = subprocess.CompletedProcess([], code, content, content)
            with patch.object(generate.sys, 'argv', ['generate-secrets.py', str(output)]), patch.object(generate.subprocess, 'run', return_value=result):
                with self.assertRaisesRegex(SystemExit, '^Unable to generate the private gateway password hash'):
                    generate.main()
            self.assertFalse(output.exists())
        with patch.object(generate.sys, 'argv', ['generate-secrets.py']):
            with self.assertRaisesRegex(SystemExit, '^Usage:'):
                generate.main()

    def test_fake_and_smtp_use_same_image_with_only_app_outbound_access(self):
        selections = []
        for mode in ['fake', 'smtp']:
            configuration = self.compose(mode)
            app, db, gateway = (configuration['services'][name] for name in ['app', 'db', 'gateway'])
            selections.append(app['image'])
            self.assertEqual(app['environment']['MAIL_DELIVERY_MODE'], mode)
            self.assertEqual(set(app['networks']), {'proxy', 'database', 'mail_egress'})
            self.assertEqual(set(db['networks']), {'database'})
            self.assertEqual(set(gateway['networks']), {'web', 'proxy'})
            self.assertTrue(configuration['networks']['proxy']['internal'])
            self.assertTrue(configuration['networks']['database']['internal'])
            self.assertFalse(configuration['networks']['mail_egress'].get('internal', False))
            self.assertEqual(configuration['networks']['mail_egress']['driver'], 'bridge')
            self.assertFalse(app.get('ports'))
            self.assertFalse(db.get('ports'))
            self.assertEqual({port['published'] for port in gateway['ports']}, {'80', '443'})
            self.assertEqual(app['environment']['TRUSTED_PROXY_IP'], '172.30.77.2')
            self.assertEqual(gateway['networks']['proxy']['ipv4_address'], '172.30.77.2')
            self.assertEqual(configuration['networks']['proxy']['ipam']['config'], [{'subnet': '172.30.77.0/29'}])
        self.assertEqual(selections[0], selections[1])

    def test_restore_fixture_forces_fake_and_has_no_outbound_network(self):
        configuration = self.compose(restore=True)
        app = configuration['services']['app']
        self.assertEqual(app.get('environment', {}).get('MAIL_DELIVERY_MODE'), 'fake')
        self.assertEqual(set(app['networks']), {'database'})
        self.assertTrue(configuration['networks']['database']['internal'])

    def test_production_reference_stays_dormant_and_defaults_fake(self):
        reference = (ROOT / 'deployment/production.env.example').read_text()
        values = dict(line.split('=', 1) for line in reference.splitlines() if line and not line.startswith('#'))
        self.assertEqual(values.get('MAIL_DELIVERY_MODE'), 'fake')
        self.assertEqual(values.get('MAIL_FROM'), 'juegamuchachon@gmail.com')
        self.assertNotIn('SMTP_PASSWORD', values)
        self.assertIn('Dormant reference only', reference)


class TargetMailIsolationTest(unittest.TestCase):
    def setUp(self):
        self.probe = {
            'published_ports': {'app': {}, 'db': {}}, 'private_port_host_listeners': False,
            'database_context': {'internal': True, 'networks': ['juegamuchachon-staging_database']},
            'proxy_context': {'configured_gateway': ['172.30.77.2'], 'actual_gateway': '172.30.77.2', 'pinned_gateway': '172.30.77.2', 'internal': True, 'shared_networks': ['juegamuchachon-staging_proxy'], 'database_on_proxy': False},
            'mail_context': {'configured_mode': ['fake'], 'driver': 'bridge', 'internal': False, 'members': ['juegamuchachon-staging-app-1'], 'app_attached': True, 'database_attached': False, 'gateway_attached': False},
        }

    def test_target_accepts_fake_and_smtp_configuration_without_delivery_claim(self):
        for mode in ['fake', 'smtp']:
            self.probe['mail_context']['configured_mode'] = [mode]
            verify.validate_host_isolation(self.probe)

    def test_target_probe_reports_topology_and_mode_without_credentials(self):
        proxy_name, mail_name = 'juegamuchachon-staging_proxy', 'juegamuchachon-staging_mail_egress'
        database_name = 'juegamuchachon-staging_database'
        app = {'Name': '/app', 'HostConfig': {'PortBindings': {}}, 'Config': {'Env': ['MAIL_DELIVERY_MODE=smtp', 'TRUSTED_PROXY_IP=172.30.77.2', 'SMTP_PASSWORD=synthetic-secret-must-not-appear', 'SMTP_RECIPIENT_ALLOWLIST=approved@gmail.com']}, 'NetworkSettings': {'Networks': {proxy_name: {}, mail_name: {}, database_name: {}}}}
        db = {'Name': '/db', 'HostConfig': {'PortBindings': {}}, 'NetworkSettings': {'Networks': {database_name: {}}}}
        gateway = {'NetworkSettings': {'Networks': {proxy_name: {'IPAddress': '172.30.77.2', 'IPAMConfig': {'IPv4Address': '172.30.77.2'}}, 'web': {}}}}
        mail = {'Driver': 'bridge', 'Internal': False, 'Containers': {'app-id': {'Name': 'juegamuchachon-staging-app-1'}}}
        responses = [json.dumps([app, db, gateway]), json.dumps([{'Internal': True}]), json.dumps([mail]), json.dumps([{'Internal': True}]), '']
        output = io.StringIO()
        with patch.object(subprocess, 'check_output', side_effect=responses), contextlib.redirect_stdout(output):
            exec(compile(verify.HOST_PROBE, '<private-host-topology-probe>', 'exec'), {})
        result = json.loads(output.getvalue())
        verify.validate_host_isolation(result)
        self.assertEqual(result['mail_context']['configured_mode'], ['smtp'])
        self.assertNotIn('synthetic-secret', output.getvalue())
        self.assertNotIn('approved@gmail.com', output.getvalue())

    def test_target_rejects_egress_leaks_unknown_mode_and_original_boundary_regressions(self):
        violations = [
            ('mail_context', 'configured_mode', []), ('mail_context', 'configured_mode', ['invalid']),
            ('mail_context', 'configured_mode', ['fake', 'smtp']), ('mail_context', 'driver', 'host'),
            ('mail_context', 'internal', True), ('mail_context', 'members', ['juegamuchachon-staging-app-1', 'foreign']),
            ('mail_context', 'app_attached', False), ('mail_context', 'database_attached', True), ('mail_context', 'gateway_attached', True),
            ('proxy_context', 'pinned_gateway', '172.30.77.3'), ('proxy_context', 'configured_gateway', ['172.30.77.3']),
            ('database_context', 'internal', False), ('database_context', 'networks', ['juegamuchachon-staging_database', 'web']),
            ('proxy_context', 'internal', False), ('proxy_context', 'shared_networks', ['juegamuchachon-staging_mail_egress']), ('proxy_context', 'database_on_proxy', True),
        ]
        for section, key, value in violations:
            with self.subTest(section=section, key=key):
                probe = copy.deepcopy(self.probe)
                probe[section][key] = value
                with self.assertRaises(AssertionError):
                    verify.validate_host_isolation(probe)
        for key, value in [('private_port_host_listeners', True), ('published_ports', {'app': {'4000/tcp': [{'HostPort': '4000'}]}})]:
            probe = copy.deepcopy(self.probe)
            probe[key] = value
            with self.assertRaises(AssertionError):
                verify.validate_host_isolation(probe)


if __name__ == '__main__':
    unittest.main()
