"""Public staging contract; account/admin authorization remains in Phoenix."""
import importlib.util
from types import SimpleNamespace
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]


class PublicStagingTest(unittest.TestCase):
    def test_public_proxy_keeps_privacy_headers_and_exact_identity(self):
        text = (ROOT / 'deployment/staging/Caddyfile').read_text()
        self.assertNotIn('basic_auth', text)
        self.assertNotIn('STAGING_BASIC_', text)
        for expected in ['admin off', 'noindex, nofollow, noarchive', 'Strict-Transport-Security',
                         'header_up -Authorization', 'header_up X-Real-IP {remote_host}', 'request delete']:
            self.assertIn(expected, text)

    def test_generator_requires_no_docker_password_hash_or_gateway_file(self):
        spec = importlib.util.spec_from_file_location('public_generator', ROOT / 'deployment/staging/generate-secrets.py')
        module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / 'config'
            with patch.object(module.sys, 'argv', ['generate-secrets.py', str(output)]), patch('subprocess.run') as docker:
                module.main()
                docker.assert_not_called()
            self.assertFalse((output / 'gateway.env').exists())
            self.assertEqual(json.loads((output / 'access.json').read_text()),
                             {'url': 'https://juegamuchachon-staging.duckdns.org'})
        self.assertNotIn('gateway.env', (ROOT / 'deployment/staging/compose.yml').read_text())

    def test_verifier_accepts_only_staging_url_and_discards_legacy_credentials(self):
        spec = importlib.util.spec_from_file_location('public_verifier', ROOT / 'deployment/staging/verify.py')
        module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        self.assertEqual(module.public_origin({'url': 'https://juegamuchachon-staging.duckdns.org',
                                              'username': 'old-operator', 'password': 'synthetic-old-secret'}),
                         'https://juegamuchachon-staging.duckdns.org')
        for url in ['https://evil.invalid', 'https://juegamuchachon.duckdns.org']:
            with self.assertRaises(ValueError): module.public_origin({'url': url})
        text = (ROOT / 'deployment/staging/verify.py').read_text()
        self.assertNotIn('Basic ', text)
        self.assertNotIn('base64', text)


    def test_verifier_never_sends_retired_credentials_and_rejects_gateway_challenges(self):
        spec = importlib.util.spec_from_file_location('public_http_verifier', ROOT / 'deployment/staging/verify.py')
        module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        with tempfile.TemporaryDirectory() as directory:
            access = Path(directory) / 'access.json'
            access.write_text(json.dumps({'url': 'https://juegamuchachon-staging.duckdns.org',
                                          'username': 'retired-operator', 'password': 'synthetic-retired-password'}))
            access.chmod(0o600)
            for code, headers, message in [(401, {}, 'reachable without'),
                                            (200, {'WWW-Authenticate': 'Basic realm=retired'}, 'prompt must be absent')]:
                observed = []
                def open_request(request, timeout):
                    observed.append(request)
                    return SimpleNamespace(code=code, headers=headers, read=lambda: b'')
                opener = SimpleNamespace(open=open_request)
                with self.subTest(code=code, challenge=bool(headers)), \
                     patch.object(module.sys, 'argv', ['verify.py', str(access), 'synthetic-revision']), \
                     patch.object(module.urllib.request, 'build_opener', return_value=opener):
                    with self.assertRaisesRegex(AssertionError, message): module.main()
                self.assertEqual(len(observed), 1)
                self.assertEqual(observed[0].full_url, 'https://juegamuchachon-staging.duckdns.org/')
                self.assertIsNone(observed[0].get_header('Authorization'))


if __name__ == '__main__': unittest.main()
