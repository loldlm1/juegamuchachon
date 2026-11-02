"""Only the reviewed consent expansion may bridge retained sixteen-migration images."""
from copy import deepcopy
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from deployment.staging import release, compatibility

ROOT = Path(__file__).resolve().parents[2]
BASE_MANIFEST = json.loads((ROOT / 'docs/evidence/domain-email-owner-staging.json').read_text())['artifact']
NAME = '20261102060000_allow_pending_owner_declarations.exs'


def expansion():
    return getattr(release, 'PENDING_OWNER_EXPANSION', {
        'kind': 'pending_owner_declarations_v1',
        'base_schema_sha256': BASE_MANIFEST['schema_sha256'],
        'migration': NAME, 'migration_sha256': 'c' * 64,
    }).copy()


def contract():
    old = deepcopy(BASE_MANIFEST)
    new = deepcopy(old)
    new.update(source_revision='d' * 40, image_reference='juegamuchachon/staging:' + 'd' * 40,
               docker_image_id='sha256:' + 'e' * 64, buildkit_export_digest='sha256:' + 'e' * 64)
    schema = dict(old['schema_migrations'], **{NAME: expansion()['migration_sha256']})
    new.update(schema_migrations=schema, schema_sha256=release.schema_hash(schema))
    return {'format': 2, 'environment': 'staging', 'security_floor_revision': 'f' * 40,
            'schema_migrations': schema, 'schema_sha256': release.schema_hash(schema),
            'migration_expansion': expansion(), 'evidence_sha256': 'a' * 64,
            'artifacts': [old, new]}


def snapshot(versions):
    value = {'database': 'juegamuchachon_staging', 'role': 'juegamuchachon_staging',
             'restricted': True, 'versions': versions, 'settings': {'competition': False, 'practice': False},
             'rooms': 0, 'matches': 0, 'participants': 0}
    return ('T17:' + json.dumps(value) + '\n').encode()


class PendingOwnerCompatibilityTests(unittest.TestCase):
    def test_exact_reviewed_expansion_admits_retained_and_new_images(self):
        value = contract()
        self.assertEqual(release.validate_contract(value), value)
        self.assertEqual(len(value['schema_migrations']), 17)
        self.assertEqual(len(value['artifacts'][0]['schema_migrations']), 16)

    def test_retained_image_can_drain_before_or_after_the_reviewed_expansion(self):
        value = contract()
        old, new = value['artifacts']
        expected = release.accepted_versions(old, value)
        for manifest in [old, new]:
            self.assertTrue(release.snapshot_value(snapshot(release.versions(manifest)), expected))
        with self.assertRaises(release.ReleaseError):
            release.snapshot_value(snapshot(release.versions(new) + ['20261103000000']), expected)
        with self.assertRaises(release.ReleaseError):
            release.snapshot_value(snapshot(release.versions(old)[:-1]), expected)

    def test_new_image_requires_the_full_expanded_schema(self):
        value = contract()
        old, new = value['artifacts']
        expected = release.accepted_versions(new, value)
        self.assertTrue(release.snapshot_value(snapshot(release.versions(new)), expected))
        with self.assertRaises(release.ReleaseError):
            release.snapshot_value(snapshot(release.versions(old)), expected)

    def test_actual_backend_start_accepts_retained_image_on_expanded_database(self):
        value = contract()
        old, new = value['artifacts']
        with tempfile.TemporaryDirectory() as directory:
            profile = release.Profile(Path(directory) / 'install', Path(directory) / 'state')
            backend = release.DockerBackend(profile)
            release.Manager(profile, backend, value)

            def execute(command, data=None, **_kwargs):
                return snapshot(release.versions(new)) if 'psql' in command else b''

            with patch.object(release, 'checked', side_effect=execute), patch.object(
                backend, 'running_app', return_value=False
            ), patch.object(backend, 'scoped', return_value={}):
                backend.start(old)

    def test_manager_stop_uses_reviewed_version_sets_for_retained_selection(self):
        from contextlib import contextmanager
        from test_staging_release import Engine
        value = contract()
        old, new = value['artifacts']
        engine = Engine()
        engine.images[old['docker_image_id']] = old
        engine.running = old['docker_image_id']

        @contextmanager
        def guard(expected):
            self.assertTrue(release.snapshot_value(snapshot(release.versions(new)), expected))
            engine.held = True
            try:
                yield
            finally:
                engine.held = False

        with tempfile.TemporaryDirectory() as directory:
            profile = release.Profile(Path(directory) / 'install', Path(directory) / 'state')
            profile.directory.mkdir(mode=0o700)
            manager = release.Manager(profile, engine, value)
            manager.save({'format': 1, 'phase': 'active', 'current': {'manifest': old, 'known_good': True},
                          'previous': [], 'candidate': None, 'retired': []})
            with patch.object(engine, 'drain_guard', side_effect=guard):
                manager.stop()
            self.assertEqual(manager.state()['phase'], 'stopped')
            self.assertIsNone(engine.running)

    def test_unknown_expansion_or_modified_old_migration_is_refused(self):
        for modification in ['expansion_hash', 'extra_migration', 'changed_base', 'missing_full_image']:
            value = contract()
            if modification == 'expansion_hash':
                value['migration_expansion']['migration_sha256'] = 'b' * 64
            elif modification == 'extra_migration':
                value['schema_migrations']['20261103000000_unreviewed.exs'] = 'b' * 64
                value['schema_sha256'] = release.schema_hash(value['schema_migrations'])
            elif modification == 'changed_base':
                key = next(iter(value['schema_migrations']))
                value['schema_migrations'][key] = 'b' * 64
                value['schema_sha256'] = release.schema_hash(value['schema_migrations'])
            else:
                value['artifacts'][1]['schema_migrations'] = deepcopy(value['artifacts'][0]['schema_migrations'])
                value['artifacts'][1]['schema_sha256'] = value['artifacts'][0]['schema_sha256']
            with self.subTest(modification=modification), self.assertRaises(release.ReleaseError):
                release.validate_contract(value)

    def test_legacy_contract_cannot_silently_admit_different_schemas(self):
        value = contract()
        value['format'] = 1
        value.pop('migration_expansion')
        with self.assertRaises(release.ReleaseError):
            release.validate_contract(value)

    def test_admission_requires_explicit_expansion_and_bound_expansion_evidence(self):
        value = contract()
        evidence = {'environment': 'staging', 'source_revisions': [m['source_revision'] for m in value['artifacts']],
                    'schema_sha256': value['schema_sha256'], 'migration_expansion': value['migration_expansion'],
                    'checks': {'auth_mfa': True, 'financial_replay': True, 'schema_data': True}}
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            paths = []
            for index, manifest in enumerate(value['artifacts']):
                p = root / (str(index) + '.json'); p.write_text(json.dumps(manifest)); p.chmod(0o600); paths.append(p)
            p = root / 'evidence.json'; p.write_text(json.dumps(evidence)); p.chmod(0o600)
            by_revision = {m['source_revision']: m['schema_migrations'] for m in value['artifacts']}
            with patch.object(compatibility, 'checked', return_value=b''), patch.object(
                compatibility, 'migration_schema', side_effect=lambda _repo, revision: by_revision[revision]
            ):
                with self.assertRaises(release.ReleaseError):
                    compatibility.prepare(root, paths, value['security_floor_revision'], p)
                admitted = compatibility.prepare(root, paths, value['security_floor_revision'], p, pending_owner_expansion=True)
                self.assertEqual(admitted['format'], 2)
                self.assertEqual(admitted['migration_expansion'], expansion())
                evidence.pop('migration_expansion'); p.write_text(json.dumps(evidence))
                with self.assertRaises(release.ReleaseError):
                    compatibility.prepare(root, paths, value['security_floor_revision'], p, pending_owner_expansion=True)


if __name__ == '__main__': unittest.main()
