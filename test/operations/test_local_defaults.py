"""Synthetic private provisioning; never loads the operator's real .envrc."""
import json
import os
import importlib.util
from unittest.mock import patch
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
TOOL = ROOT / 'deployment/configure-defaults.py'


class LocalDefaultsTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name)
        self.existing = self.directory / 'app.env'
        self.defaults = self.directory / 'local.envrc'
        self.output = self.directory / 'prepared'
        self.base = ('APP_ENV=staging\nPHX_HOST=juegamuchachon-staging.duckdns.org\n'
                     'DATABASE_URL=ecto://synthetic:synthetic-database-secret@db/staging\n'
                     'SECRET_KEY_BASE=synthetic-signing-key-preserved\n'
                     'MFA_ENCRYPTION_KEY=synthetic-encryption-key-preserved\n'
                     'MAIL_DELIVERY_MODE=fake\nMAIL_FROM=sender@gmail.com\n')
        self.inputs = ("export ADMIN_USER='owner@example.test'\n"
                       "export ADMIN_PASSWORD='synthetic-owner-password'\n"
                       "export GMAIL_SMTP_APP='sender@gmail.com'\n"
                       "export STAGING_SMTP_PASSWORD_APP='abcdefghijklmnop'\n")
        self.write(self.existing, self.base)
        self.write(self.defaults, self.inputs)

    def write(self, path, value):
        path.write_text(value)
        path.chmod(0o600)

    def run_tool(self, *extra, environment='staging', success=True):
        driver = ['python3']
        if os.environ.get('ISSUE26_MEASURE_COVERAGE') == '1':
            driver += ['-m', 'coverage', 'run', '--parallel-mode', '--include', '*/deployment/configure-defaults.py']
        result = subprocess.run([*driver, str(TOOL), '--environment', environment,
            '--existing', str(self.existing), '--defaults', str(self.defaults),
            '--output', str(self.output), *extra], capture_output=True, text=True, timeout=10)
        self.assertEqual(result.returncode, 0 if success else 1, result.stdout + result.stderr)
        self.assertEqual(result.stderr, '')
        response = json.loads(result.stdout)
        self.assertEqual(response['ok'], success)
        for value in ['synthetic-owner-password', 'abcdefghijklmnop', 'synthetic-database-secret']:
            self.assertNotIn(value, result.stdout + result.stderr)
        self.assertEqual(self.existing.read_text(), self.base)
        return response

    def values(self):
        return dict(line.split('=', 1) for line in (self.output / 'app.env').read_text().splitlines())

    def test_private_defaults_preserve_other_secrets_without_activating_smtp(self):
        self.assertTrue(self.run_tool()['owner_payload_prepared'])
        self.assertEqual(self.output.stat().st_mode & 0o777, 0o700)
        for name in ['app.env', 'bootstrap.json']:
            self.assertEqual((self.output / name).stat().st_mode & 0o777, 0o600)
        self.assertEqual(json.loads((self.output / 'bootstrap.json').read_text()),
                         {'email': 'owner@example.test', 'password': 'synthetic-owner-password'})
        self.assertEqual(self.values()['OWNER_EMAIL'], 'owner@example.test')
        self.assertEqual(self.values()['MAIL_DELIVERY_MODE'], 'fake')
        self.assertFalse(any(key.startswith('SMTP_') for key in self.values()))
        self.assertEqual(self.values()['SECRET_KEY_BASE'], 'synthetic-signing-key-preserved')
        self.assertEqual(self.values()['MFA_ENCRYPTION_KEY'], 'synthetic-encryption-key-preserved')

    def test_selected_private_overrides_win_and_unrelated_keys_are_ignored(self):
        override = self.directory / 'override.env'
        self.write(override, 'ADMIN_USER=selected@example.test\nADMIN_PASSWORD=different-private-password\n'
                   'GMAIL_SMTP_APP=selected@gmail.com\nSECRET_KEY_BASE=must-not-replace\n')
        self.run_tool('--overrides', str(override))
        self.assertEqual(self.values()['OWNER_EMAIL'], 'selected@example.test')
        self.assertEqual(self.values()['MAIL_FROM'], 'selected@gmail.com')
        self.assertEqual(self.values()['SECRET_KEY_BASE'], 'synthetic-signing-key-preserved')

    def test_missing_defaults_preserve_existing_configured_owner(self):
        self.defaults.unlink()
        self.base += 'OWNER_EMAIL=existing@example.test\n'
        self.write(self.existing, self.base)
        self.assertFalse(self.run_tool()['owner_payload_prepared'])
        self.assertEqual((self.output / 'app.env').read_text(), self.base)
        self.assertFalse((self.output / 'bootstrap.json').exists())

    def test_missing_or_unreadable_defaults_preserve_legacy_configuration_without_owner(self):
        for unreadable in [False, True]:
            self.output = self.directory / ('legacy-' + str(unreadable))
            if unreadable:
                self.write(self.defaults, self.inputs)
                self.defaults.chmod(0)
            else:
                self.defaults.unlink()
            self.assertFalse(self.run_tool()['owner_payload_prepared'])
            self.assertEqual((self.output / 'app.env').read_text(), self.base)
            self.assertFalse((self.output / 'bootstrap.json').exists())

    def test_absent_defaults_do_not_rewrite_existing_unused_values(self):
        self.defaults.unlink()
        self.base = self.base.replace('sender@gmail.com', 'Sender@gmail.com')
        self.base += 'OWNER_EMAIL=existing@example.test\nSMTP_PASSWORD=preserved-private-value\n'
        self.write(self.existing, self.base)
        self.run_tool()
        self.assertEqual((self.output / 'app.env').read_text(), self.base)

    def test_unreadable_defaults_preserve_existing_configured_owner(self):
        self.defaults.chmod(0)
        self.base += 'OWNER_EMAIL=existing@example.test\n'
        self.write(self.existing, self.base)
        self.assertFalse(self.run_tool()['owner_payload_prepared'])

    def unsearchable_defaults(self):
        parent = self.directory / 'unsearchable'
        parent.mkdir(mode=0o700)
        moved = parent / 'local.envrc'
        self.defaults.rename(moved)
        self.defaults = moved
        self.addCleanup(parent.chmod, 0o700)
        parent.chmod(0)

    @unittest.skipIf(os.geteuid() == 0, 'Requires unprivileged directory search permission checks.')
    def test_unsearchable_optional_defaults_parent_preserves_deployed_configuration(self):
        self.unsearchable_defaults()
        self.assertFalse(self.run_tool()['owner_payload_prepared'])
        self.assertEqual((self.output / 'app.env').read_text(), self.base)
        self.assertFalse((self.output / 'bootstrap.json').exists())

    @unittest.skipIf(os.geteuid() == 0, 'Requires unprivileged directory search permission checks.')
    def test_unsearchable_required_input_parent_returns_fixed_unreadable_error(self):
        self.unsearchable_defaults()
        response = self.run_tool('--existing', str(self.defaults), success=False)
        self.assertEqual(response['error'], 'private_input_unreadable')
        self.assertFalse(self.output.exists())

    def test_new_setup_without_inputs_stays_unconfigured(self):
        self.defaults.unlink()
        result = self.run_tool('--initial-setup', success=False)
        self.assertEqual(result['error'], 'owner_inputs_required')
        self.assertFalse(self.output.exists())

    def test_partial_invalid_owner_inputs_are_rejected_without_output(self):
        for content in ['ADMIN_USER=owner@example.test\n', 'ADMIN_PASSWORD=only-one-value\n',
                        'ADMIN_USER=bad address\nADMIN_PASSWORD=synthetic-owner-password\n',
                        'ADMIN_USER=owner@example.test\nADMIN_PASSWORD=short\n',
                        'ADMIN_USER=owner@example.test\nADMIN_PASSWORD=' + 'é' * 37 + '\n']:
            self.write(self.defaults, content)
            self.run_tool(success=False)
            self.assertFalse(self.output.exists())

    def test_conflicting_owner_identity_requires_separate_rotation(self):
        self.base += 'OWNER_EMAIL=other@example.test\n'
        self.write(self.existing, self.base)
        self.run_tool(success=False)
        self.assertFalse(self.output.exists())

    def test_parser_rejects_shell_and_duplicate_assignments_without_execution(self):
        marker = self.directory / 'must-not-exist'
        for value in [f'ADMIN_USER=$(touch {marker})\nADMIN_PASSWORD=synthetic-owner-password\n',
                      f'ADMIN_USER=`touch {marker}`\nADMIN_PASSWORD=synthetic-owner-password\n',
                      'ADMIN_USER=a@example.test\nADMIN_USER=b@example.test\nADMIN_PASSWORD=synthetic-owner-password\n',
                      'source_env another-private-file\n']:
            self.write(self.defaults, value)
            self.run_tool(success=False)
            self.assertFalse(marker.exists())
            self.assertFalse(self.output.exists())

    def test_single_quoted_password_characters_remain_literal(self):
        self.write(self.defaults, "ADMIN_USER=owner@example.test\nADMIN_PASSWORD='literal$secret#with!characters'\n")
        self.run_tool()
        self.assertEqual(json.loads((self.output / 'bootstrap.json').read_text())['password'],
                         'literal$secret#with!characters')

    def test_unquoted_hash_in_password_is_literal_not_a_comment(self):
        self.write(self.defaults, "ADMIN_USER=owner@example.test\nADMIN_PASSWORD=unquoted#secretpassword\n")
        self.run_tool()
        self.assertEqual(json.loads((self.output / 'bootstrap.json').read_text())['password'], 'unquoted#secretpassword')

    def test_symlinks_duplicate_existing_values_and_invalid_mode_fail_safely(self):
        self.run_tool('--mode', 'unknown', success=False)
        self.assertFalse(self.output.exists())
        linked = self.directory / 'real.envrc'
        self.defaults.rename(linked)
        self.defaults.symlink_to(linked)
        self.run_tool(success=False)
        self.assertFalse(self.output.exists())
        self.defaults.unlink(); linked.rename(self.defaults)
        self.base += 'APP_ENV=production\n'
        self.write(self.existing, self.base)
        self.run_tool(success=False)
        self.assertFalse(self.output.exists())

    def test_failed_private_output_write_removes_only_new_preparation(self):
        spec = importlib.util.spec_from_file_location('defaults_failure', TOOL)
        module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        original_open = module.os.open
        def fail_bootstrap(path, flags, *args, **kwargs):
            if Path(path).name == 'bootstrap.json':
                raise OSError('synthetic-sensitive-storage-error')
            return original_open(path, flags, *args, **kwargs)
        with patch.object(module.os, 'open', side_effect=fail_bootstrap):
            with self.assertRaisesRegex(module.PreparationError, '^private_output_unavailable$'):
                module.prepare('staging', self.existing, self.defaults, self.output)
        self.assertFalse(self.output.exists())
        self.assertEqual(self.existing.read_text(), self.base)

    def test_smtp_requires_explicit_mode_and_valid_staging_allowlist(self):
        self.run_tool('--mode', 'smtp', success=False)
        self.write(self.defaults, self.inputs + 'SMTP_RECIPIENT_ALLOWLIST=approved@gmail.com\n')
        self.run_tool('--mode', 'smtp')
        self.assertEqual(self.values()['SMTP_USERNAME'], 'sender@gmail.com')
        self.assertEqual(self.values()['SMTP_PASSWORD'], 'abcdefghijklmnop')
        self.assertEqual(self.values()['SMTP_RECIPIENT_ALLOWLIST'], 'approved@gmail.com')

    def test_fixture_recipients_and_invalid_smtp_inputs_fail(self):
        for recipient in ['fixture@example.test', 'fixture@sub.example.com']:
            self.write(self.defaults, self.inputs + 'SMTP_RECIPIENT_ALLOWLIST=' + recipient + '\n')
            self.run_tool('--mode', 'smtp', success=False)
            self.assertFalse(self.output.exists())
        self.write(self.defaults, self.inputs.replace('abcdefghijklmnop', 'bad'))
        self.run_tool(success=False)
        self.assertFalse(self.output.exists())

    def test_production_requires_its_own_selected_smtp_credential(self):
        self.base = self.base.replace('APP_ENV=staging', 'APP_ENV=production').replace(
            'juegamuchachon-staging.duckdns.org', 'juegamuchachon.duckdns.org')
        self.write(self.existing, self.base)
        self.run_tool('--mode', 'smtp', environment='production', success=False)
        self.write(self.defaults, self.inputs + 'PRODUCTION_SMTP_PASSWORD_APP=ponmlkjihgfedcba\n')
        self.run_tool('--mode', 'smtp', environment='production')
        self.assertEqual(self.values()['SMTP_PASSWORD'], 'ponmlkjihgfedcba')
        self.assertNotIn('SMTP_RECIPIENT_ALLOWLIST', self.values())

    def test_return_to_fake_removes_unused_smtp_credentials(self):
        self.base = self.base.replace('MAIL_DELIVERY_MODE=fake', 'MAIL_DELIVERY_MODE=smtp')
        self.base += 'SMTP_USERNAME=sender@gmail.com\nSMTP_PASSWORD=abcdefghijklmnop\nSMTP_RECIPIENT_ALLOWLIST=approved@gmail.com\n'
        self.write(self.existing, self.base)
        self.run_tool('--mode', 'fake')
        self.assertFalse(any(key.startswith('SMTP_') for key in self.values()))

    def test_environment_private_file_and_existing_output_guards(self):
        self.run_tool(environment='production', success=False)
        self.defaults.chmod(0o644)
        self.run_tool(success=False)
        self.defaults.chmod(0o600)
        self.run_tool()
        before = {p.name: p.read_bytes() for p in self.output.iterdir()}
        self.run_tool(success=False)
        self.assertEqual(before, {p.name: p.read_bytes() for p in self.output.iterdir()})


if __name__ == '__main__':
    unittest.main()
