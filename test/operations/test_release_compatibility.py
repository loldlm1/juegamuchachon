"""Off-host admission binds committed descendants, exact migrations and supplied evidence."""
import hashlib
from contextlib import redirect_stdout
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from deployment.staging.compatibility import prepare, main, migration_schema
from deployment.staging.release import ReleaseError, schema_hash
from test_staging_release import artifact


class CompatibilityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name); self.repo = self.root / 'repo'; self.repo.mkdir()
        self.git('init', '-q'); self.git('config', 'user.name', 'Local fixture'); self.git('config', 'user.email', 'fixture@example.test')
        self.git('config', 'core.hooksPath', '/dev/null')
        (self.repo / 'README').write_text('initial\n'); self.older = self.commit('initial')
        migrations = self.repo / 'priv/repo/migrations'; migrations.mkdir(parents=True)
        self.filename = '20261102050000_add_competitive_availability.exs'
        body = b'migration stable\n'; (migrations / self.filename).write_bytes(body)
        (migrations / '.formatter.exs').write_text('[import_deps: [:ecto_sql]]\n')
        self.floor = self.commit('accepted core')
        (self.repo / 'README').write_text('A\n'); self.a = self.commit('A')
        (self.repo / 'README').write_text('B\n'); self.b = self.commit('B')
        self.manifests = []
        for index, revision in enumerate([self.a, self.b]):
            manifest, _ = artifact(self.root, str(index), revision)
            manifest['schema_migrations'] = {self.filename: hashlib.sha256(body).hexdigest()}
            manifest['schema_sha256'] = schema_hash(manifest['schema_migrations'])
            path = self.root / (str(index) + '.json'); path.write_text(json.dumps(manifest)); path.chmod(0o600)
            self.manifests.append(path)
        self.evidence = self.root / 'evidence.json'
        self.evidence.write_text(json.dumps({'environment': 'staging', 'source_revisions': [self.a, self.b],
            'schema_sha256': manifest['schema_sha256'], 'checks': {'auth_mfa': True, 'financial_replay': True, 'schema_data': True}}))
        self.evidence.chmod(0o600)

    def git(self, *args):
        return subprocess.check_output(['git', '-C', str(self.repo), *args], stderr=subprocess.DEVNULL,
            env={**os.environ, 'GIT_CONFIG_GLOBAL': '/dev/null', 'GIT_CONFIG_NOSYSTEM': '1'}).decode().strip()

    def commit(self, message):
        self.git('add', '.'); self.git('commit', '-qm', message); return self.git('rev-parse', 'HEAD')

    def test_same_schema_descendants_bind_exact_artifacts_and_supplied_local_evidence(self):
        value = prepare(self.repo, self.manifests, self.floor, self.evidence)
        self.assertEqual(value['security_floor_revision'], self.floor)
        self.assertEqual([m['source_revision'] for m in value['artifacts']], [self.a, self.b])
        self.assertEqual(value['evidence_sha256'], hashlib.sha256(self.evidence.read_bytes()).hexdigest())

    def test_formatter_metadata_is_not_a_database_migration(self):
        value = prepare(self.repo, self.manifests, self.floor, self.evidence)
        self.assertEqual(list(value['schema_migrations']), [self.filename])
        self.assertNotIn('.formatter.exs', value['schema_migrations'])

    def test_other_untimestamped_source_files_are_rejected(self):
        (self.repo / 'priv/repo/migrations/unexpected.exs').write_text('unexpected metadata\n')
        revision = self.commit('invalid migration name')
        with self.assertRaisesRegex(ReleaseError, 'name_invalid'): migration_schema(self.repo, revision)

    def test_migration_hashes_come_from_the_exact_commit(self):
        expected = json.loads(self.manifests[0].read_text())['schema_migrations']
        (self.repo / 'priv/repo/migrations' / self.filename).write_text('uncommitted later data\n')
        self.assertEqual(migration_schema(self.repo, self.a), expected)

    def test_older_security_source_dirty_source_or_changed_migration_is_refused(self):
        with self.assertRaises(ReleaseError): prepare(self.repo, self.manifests, self.b, self.evidence)
        (self.repo / 'README').write_text('uncommitted\n')
        with self.assertRaises(ReleaseError): prepare(self.repo, self.manifests, self.floor, self.evidence)
        self.git('checkout', '--', 'README')
        value = json.loads(self.manifests[1].read_text()); value['schema_migrations'][self.filename] = '0' * 64
        value['schema_sha256'] = schema_hash(value['schema_migrations']); self.manifests[1].write_text(json.dumps(value))
        with self.assertRaises(ReleaseError): prepare(self.repo, self.manifests, self.floor, self.evidence)

    def test_incomplete_or_wrong_artifact_evidence_does_not_assert_compatibility(self):
        value = json.loads(self.evidence.read_text()); value['checks']['financial_replay'] = False
        self.evidence.write_text(json.dumps(value))
        with self.assertRaises(ReleaseError): prepare(self.repo, self.manifests, self.floor, self.evidence)

    def test_cli_writes_only_the_bound_contract_for_real_committed_sources(self):
        output = self.root / 'compatibility.json'; captured = io.StringIO()
        args = ['compatibility.py', '--repository', str(self.repo), '--floor', self.floor, '--evidence', str(self.evidence), '--output', str(output), *map(str, self.manifests)]
        with patch('sys.argv', args), redirect_stdout(captured): main()
        self.assertEqual(json.loads(output.read_text())['security_floor_revision'], self.floor)
        self.assertEqual(json.loads(captured.getvalue())['admitted_revisions'], [self.a, self.b])
        with self.assertRaises(ReleaseError): prepare(self.repo, self.manifests, 'unvalidated', self.evidence)


if __name__ == '__main__': unittest.main()
