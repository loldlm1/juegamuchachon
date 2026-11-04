"""Exact current28 -> steering29 admission. Synthetic fixtures are not image proof."""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from deployment.staging import compatibility, release
from test_staging_release import artifact
from test_spec27_forward import ForwardEngine

ROOT = Path(__file__).resolve().parents[2]
PREDECESSOR = {k: v for k, v in json.loads((ROOT / 'docs/work/spec46/admin-combined-artifact.json').read_text()).items() if k in ['source_revision','docker_image_id','image_config_digest','schema_sha256','archive_sha256','archive_bytes']}
PREDECESSOR.update(artifact_format=1, release_scope='staging', image_reference='juegamuchachon/staging:' + PREDECESSOR['source_revision'], buildkit_export_digest=PREDECESSOR['docker_image_id'], image_config_media_type='application/vnd.oci.image.config.v1+json', schema_migrations=compatibility.migration_schema(ROOT, PREDECESSOR['source_revision']))
MIGRATION = '20261104020000_allow_snake_steering_offers.exs'
DIGEST = '7f0f83ddc316261cd9981351ab7b9a788fbf26a832ad5e250ca3ad8e8aa84b66'
SCHEMA = '95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e'
EXPECTED = {'kind': 'spec46_snake_steering_forward_v1',
            'security_floor_revision': release.SPEC46_FORWARD['security_floor_revision'],
            'base_schema_sha256': PREDECESSOR['schema_sha256'], 'schema_sha256': SCHEMA,
            'predecessor_revision': PREDECESSOR['source_revision'], 'additions': {MIGRATION: DIGEST},
            'history': [*deepcopy(release.SPEC46_ADMIN_FORWARD['history']), release.artifact_identity(PREDECESSOR)]}


def contract(new):
    return {'format': 4, 'environment': 'staging', 'security_floor_revision': EXPECTED['security_floor_revision'],
            'schema_migrations': new['schema_migrations'], 'schema_sha256': new['schema_sha256'],
            'transition': deepcopy(EXPECTED), 'artifacts': [deepcopy(PREDECESSOR), new], 'evidence_sha256': 'a' * 64}


class SteeringForwardTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.new, self.archive = artifact(self.root, 'd')
        self.new['schema_migrations'] = {**PREDECESSOR['schema_migrations'], MIGRATION: DIGEST}
        self.new['schema_sha256'] = release.schema_hash(self.new['schema_migrations'])
        self.contract = contract(self.new)

    def manager(self, phase='stopped', manifest=PREDECESSOR, known_good=False):
        profile = release.Profile(self.root / 'install', self.root / 'state')
        profile.incoming.mkdir(parents=True, mode=0o700, exist_ok=True); profile.directory.mkdir(mode=0o700, exist_ok=True)
        engine = ForwardEngine(); engine.versions = release.versions(PREDECESSOR)
        manager = release.Manager(profile, engine, self.contract)
        manager.save({'format': 1, 'phase': phase, 'current': {'manifest': deepcopy(manifest), 'known_good': known_good},
                      'previous': [], 'candidate': None, 'retired': []})
        (profile.incoming / 'manifest.json').write_text(json.dumps(self.new))
        (profile.incoming / 'manifest.json').chmod(0o600)
        (profile.incoming / 'image.tar.gz').write_bytes(self.archive.read_bytes())
        (profile.incoming / 'image.tar.gz').chmod(0o600)
        return manager, engine

    def test_exact_family_preserves_prior_identities_and_all_28_bytes(self):
        self.assertEqual(getattr(release, 'SPEC46_STEERING_FORWARD', None), EXPECTED)
        self.assertEqual(hashlib.sha256((ROOT / 'priv/repo/migrations' / MIGRATION).read_bytes()).hexdigest(), DIGEST)
        self.assertEqual(len(self.new['schema_migrations']), 29)
        self.assertEqual(self.new['schema_sha256'], SCHEMA)
        release.validate_contract(self.contract)
        for change in ['base','addition','extra','floor','history','family','predecessor']:
            value = deepcopy(self.contract)
            if change == 'base': value['schema_migrations'][next(iter(PREDECESSOR['schema_migrations']))] = 'a' * 64
            elif change == 'addition': value['schema_migrations'][MIGRATION] = 'a' * 64
            elif change == 'extra': value['schema_migrations']['20990101000000_unknown.exs'] = 'a' * 64
            elif change == 'floor': value['security_floor_revision'] = 'a' * 40
            elif change == 'history': value['transition']['history'][-1]['archive_sha256'] = 'a' * 64
            elif change == 'family': value['transition'] = deepcopy(release.SPEC46_ADMIN_FORWARD)
            else: value['artifacts'][0]['image_config_digest'] = 'sha256:' + 'a' * 64
            value['schema_sha256'] = release.schema_hash(value['schema_migrations'])
            with self.subTest(change=change), self.assertRaises(release.ReleaseError): release.validate_contract(value)

    def test_exact_unconfirmed_stopped_predecessor_can_import_and_advance_without_false_confirmation(self):
        for phase in ['stopped', 'stopped_forward_failure']:
            manager, engine = self.manager(phase)
            manager.import_candidate()
            self.assertFalse(manager.state()['current']['known_good'])
            self.assertEqual(engine.events, ['gate-held', 'gate-released', 'load'])
            manager.activate()
            state = manager.state()
            self.assertEqual(state['current']['manifest'], self.new)
            self.assertFalse(state['current']['known_good'])
            self.assertEqual(state['retired'][0]['manifest'], PREDECESSOR)
            self.assertFalse(state['retired'][0]['known_good'])
            self.assertEqual(state['phase'], 'awaiting_verification')

    def test_repair_denies_running_busy_open_wrong_schema_and_unstopped_contexts(self):
        for change in ['running','busy','open','partial','expanded','unknown','awaiting_verification','active','shutdown_state_unknown']:
            manager, engine = self.manager(change if change in ['awaiting_verification','active','shutdown_state_unknown'] else 'stopped')
            if change == 'running': engine.running = PREDECESSOR['docker_image_id']
            elif change == 'busy': engine.busy = True
            elif change == 'open': engine.closed = False
            elif change == 'partial': engine.versions = engine.versions[:-1]
            elif change == 'expanded': engine.versions = release.versions(self.new)
            elif change == 'unknown': engine.versions += ['20990101000000']
            with self.subTest(change=change), self.assertRaises(release.ReleaseError): manager.import_candidate()
            self.assertNotIn('load', engine.events)
            self.assertFalse(manager.state()['current']['known_good'])

    def test_other_historical_unconfirmed_selections_remain_ineligible_and_never_execute(self):
        history = json.loads((ROOT / 'docs/work/spec27/issue-44-compatibility.json').read_text())['artifacts'][-1]
        self.contract['artifacts'].insert(1, history)
        manager, engine = self.manager(manifest=history)
        with self.assertRaisesRegex(release.ReleaseError, 'finish_or_cleanup'): manager.import_candidate()
        for manifest in [PREDECESSOR,history]:
            with self.assertRaisesRegex(release.ReleaseError, 'forward_only'): release.executable(manifest, self.contract)
        self.assertFalse(engine.events)

    def test_new_selector_requires_actual_exact_predecessor_evidence_and_original_floor(self):
        paths = []
        for i, item in enumerate(self.contract['artifacts']):
            path = self.root / f'{i}.json'; path.write_text(json.dumps(item)); path.chmod(0o600); paths.append(path)
        evidence = self.root / 'evidence.json'
        report = {'environment': 'staging', 'transition': EXPECTED,
                  'artifacts': [release.artifact_identity(m) for m in self.contract['artifacts']],
                  'rehearsals': [{'predecessor': release.artifact_identity(PREDECESSOR), 'target': release.artifact_identity(self.new),
                                  'checks': {k: True for k in release.FORWARD_CHECKS},
                                  'measurements': {'fixture': 'synthetic unit test only, never image evidence'}}]}
        def checked(args, **_): return b''
        with patch.object(compatibility, 'checked', side_effect=checked), patch.object(compatibility, 'migration_schema', side_effect=lambda _, revision: next(m['schema_migrations'] for m in self.contract['artifacts'] if m['source_revision'] == revision)):
            for change in ['valid','wrong_predecessor','missing_check','missing_measurements','wrong_target','wrong_family']:
                value = deepcopy(report)
                if change == 'wrong_predecessor': value['rehearsals'][0]['predecessor']['source_revision'] = 'a' * 40
                elif change == 'missing_check': value['rehearsals'][0]['checks'].pop('migration_data')
                elif change == 'missing_measurements': value['rehearsals'][0]['measurements'] = {}
                elif change == 'wrong_target': value['rehearsals'][0]['target']['archive_sha256'] = 'a' * 64
                elif change == 'wrong_family': value['transition'] = release.SPEC46_ADMIN_FORWARD
                evidence.write_text(json.dumps(value)); evidence.chmod(0o600)
                if change == 'valid': self.assertEqual(compatibility.prepare(ROOT, paths, EXPECTED['security_floor_revision'], evidence, spec46_steering_forward=True)['transition'], EXPECTED)
                else:
                    with self.subTest(change=change), self.assertRaises(release.ReleaseError): compatibility.prepare(ROOT, paths, EXPECTED['security_floor_revision'], evidence, spec46_steering_forward=True)
            with self.assertRaisesRegex(release.ReleaseError, 'spec46_review_baseline_required'): compatibility.prepare(ROOT, paths, 'a' * 40, evidence, spec46_steering_forward=True)
            for other in ['spec46_forward','spec46_admin_forward','spec27_forward','pending_owner_expansion']:
                with self.assertRaisesRegex(release.ReleaseError, 'select_one_reviewed_transition'): compatibility.prepare(ROOT, paths, EXPECTED['security_floor_revision'], evidence, spec46_steering_forward=True, **{other:True})
