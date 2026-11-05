"""Exact29 -> 29 game transport mitigation. Synthetic policy fixtures, never image proof."""
from contextlib import contextmanager, redirect_stdout
from copy import deepcopy
import hashlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from deployment.staging import compatibility, release
from test_pending_owner_compatibility import snapshot
from test_staging_release import artifact
from test_spec27_forward import ForwardEngine


ROOT = Path(__file__).resolve().parents[2]
PRIOR = json.loads((ROOT / 'docs/work/spec46/issue-61-room-handoff-compatibility.json').read_text())
PREDECESSOR = deepcopy(PRIOR['artifacts'][-1])
HISTORY = deepcopy(PRIOR['artifacts'][1:3])
SCHEMA = '95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e'
EXPECTED = {
    'kind': 'spec63_game_transport_forward_v1',
    'security_floor_revision': 'fca48744c6aab723843178d94300b40856eb6285',
    'base_schema_sha256': SCHEMA,
    'schema_sha256': SCHEMA,
    'predecessor_revision': 'a3c3afc0d47c325880185205b33cde8fa239c73b',
    'additions': {},
    'history': [*deepcopy(release.SPEC61_ROOM_HANDOFF_FORWARD['history']), release.artifact_identity(PREDECESSOR)],
}


class SameSchemaEngine(ForwardEngine):
    """Only external state is modeled; parser, archive, locks and state files are real."""
    def __init__(self):
        super().__init__()
        self.versions = release.versions(PREDECESSOR)
        self.snapshot_changes = {}

    @contextmanager
    def drain_guard(self, accepted):
        data = json.loads(snapshot(self.versions).decode().split('T17:')[1])
        data.update(self.snapshot_changes)
        if not release.snapshot_value(('T17:' + json.dumps(data) + '\n').encode(), accepted):
            raise release.ReleaseError('drain_timeout')
        with super().drain_guard(accepted):
            yield


class GameTransportForwardTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name); self.root.chmod(0o700)
        # Deliberately synthetic future identity, unrelated to actual image proof.
        self.new, self.archive = artifact(self.root, 'd')
        self.new.update(schema_migrations=deepcopy(PREDECESSOR['schema_migrations']), schema_sha256=SCHEMA)
        self.contract = {'format': 4, 'environment': 'staging',
            'security_floor_revision': EXPECTED['security_floor_revision'],
            'schema_migrations': deepcopy(PREDECESSOR['schema_migrations']), 'schema_sha256': SCHEMA,
            'transition': deepcopy(EXPECTED),
            'artifacts': [deepcopy(PREDECESSOR), *deepcopy(HISTORY), self.new], 'evidence_sha256': 'a' * 64}

    def manager(self, phase='stopped', current=PREDECESSOR):
        profile = release.Profile(self.root / 'install', self.root / 'state')
        profile.incoming.mkdir(parents=True, mode=0o700, exist_ok=True)
        profile.directory.mkdir(mode=0o700, exist_ok=True)
        engine = SameSchemaEngine()
        for item in self.contract['artifacts']:
            engine.images[item['docker_image_id']] = deepcopy(item)
        manager = release.Manager(profile, engine, self.contract)
        manager.save({'format': 1, 'phase': phase, 'current': {'manifest': deepcopy(current), 'known_good': False},
            'previous': [{'manifest': deepcopy(item), 'known_good': True} for item in HISTORY],
            'candidate': None, 'retired': []})
        self.stage(profile)
        return manager, engine

    def stage(self, profile):
        (profile.incoming / 'manifest.json').write_text(json.dumps(self.new))
        (profile.incoming / 'image.tar.gz').write_bytes(self.archive.read_bytes())
        for path in profile.incoming.iterdir(): path.chmod(0o600)

    def test_exact_zero_addition_family_keeps_floor_29_bytes_and_entire_history_prefix(self):
        self.assertEqual(getattr(release, 'SPEC63_GAME_TRANSPORT_FORWARD', None), EXPECTED)
        self.assertEqual(len(PREDECESSOR['schema_migrations']), 29)
        self.assertEqual(release.schema_hash(PREDECESSOR['schema_migrations']), SCHEMA)
        self.assertEqual(EXPECTED['history'][:-1], release.SPEC61_ROOM_HANDOFF_FORWARD['history'])
        self.assertEqual(len(EXPECTED['history']), 7)
        self.assertEqual([x['source_revision'] for x in self.contract['artifacts'][:3]],
            [PREDECESSOR['source_revision'], *[x['source_revision'] for x in HISTORY]])
        release.validate_contract(self.contract)
        self.assertEqual(release.recovery_versions(self.new, self.contract), [release.versions(PREDECESSOR)])

    def test_unknown_family_floor_migration_history_or_fifth_artifact_remains_denied(self):
        for change in ['floor', 'base', 'target', 'migration', 'addition', 'history', 'predecessor', 'family', 'five', 'missing_current', 'retained_order', 'missing_retained', 'historical_target']:
            value = deepcopy(self.contract)
            if change == 'floor': value['security_floor_revision'] = 'f' * 40
            elif change == 'base': value['transition']['base_schema_sha256'] = 'a' * 64
            elif change == 'target': value['transition']['schema_sha256'] = 'a' * 64
            elif change == 'migration':
                value['schema_migrations'][next(iter(value['schema_migrations']))] = 'a' * 64
                value['schema_sha256'] = release.schema_hash(value['schema_migrations'])
            elif change == 'addition': value['transition']['additions'] = {'20990101000000_unreviewed.exs': 'a' * 64}
            elif change == 'history': value['transition']['history'][-1]['archive_sha256'] = 'a' * 64
            elif change == 'predecessor': value['transition']['predecessor_revision'] = release.SPEC46_STEERING_FORWARD['predecessor_revision']
            elif change == 'family': value['transition'] = deepcopy(release.SPEC46_STEERING_FORWARD)
            elif change == 'five': value['artifacts'].append(deepcopy(json.loads((ROOT / 'docs/work/spec46/stabilization-compatibility.json').read_text())['artifacts'][-1]))
            elif change == 'missing_current': value['artifacts'].pop(0)
            elif change == 'retained_order': value['artifacts'][1:3] = reversed(value['artifacts'][1:3])
            elif change == 'historical_target': value['artifacts'][3] = deepcopy(json.loads((ROOT / 'docs/work/spec46/stabilization-compatibility.json').read_text())['artifacts'][-1])
            else: value['artifacts'].pop(1)
            with self.subTest(change=change), self.assertRaises(release.ReleaseError): release.validate_contract(value)

    def test_exact_stopped_false_current_imports_then_retires_false_without_losing_previous(self):
        for phase in ['stopped', 'stopped_forward_failure']:
            manager, engine = self.manager(phase)
            self.assertTrue(manager.stopped_predecessor_repair(manager.state()))
            manager.import_candidate()
            self.assertFalse(manager.state()['current']['known_good'])
            self.assertEqual(engine.events, ['gate-held', 'gate-released', 'load'])
            manager.activate(); state = manager.state()
            self.assertEqual(state['current']['manifest'], self.new)
            self.assertFalse(state['current']['known_good'])
            self.assertEqual(state['phase'], 'awaiting_verification')
            self.assertEqual(state['retired'], [{'manifest': PREDECESSOR, 'known_good': False}])
            self.assertEqual([x['manifest'] for x in state['previous']], HISTORY)
            self.assertTrue(all(x['known_good'] for x in state['previous']))

    def test_repair_refuses_running_unstopped_busy_open_wrong_role_and_any_other_schema(self):
        for change in ['running', 'busy', 'open', 'role', 'restricted', 'database', 'waiting', 'schema28', 'schema30', 'awaiting_verification', 'active', 'shutdown_state_unknown']:
            manager, engine = self.manager(change if change in ['awaiting_verification', 'active', 'shutdown_state_unknown'] else 'stopped')
            if change == 'running': engine.running = PREDECESSOR['docker_image_id']
            elif change == 'busy': engine.busy = True
            elif change == 'open': engine.closed = False
            elif change == 'role': engine.snapshot_changes = {'role': 'postgres'}
            elif change == 'restricted': engine.snapshot_changes = {'restricted': False}
            elif change == 'database': engine.snapshot_changes = {'database': 'another_database'}
            elif change == 'waiting': engine.snapshot_changes = {'rooms': 1}
            elif change == 'schema28': engine.versions = engine.versions[:-1]
            elif change == 'schema30': engine.versions += ['20990101000000']
            before = manager.profile.state_file.read_bytes()
            with self.subTest(change=change), self.assertRaises(release.ReleaseError): manager.import_candidate()
            self.assertNotIn('load', engine.events)
            self.assertEqual(manager.profile.state_file.read_bytes(), before)

    def test_historical_execution_and_other_unconfirmed_predecessors_stay_denied(self):
        manager, engine = self.manager()
        for call in [manager.start, manager.image,
                     lambda: manager.image(PREDECESSOR['docker_image_id']),
                     lambda: manager.confirm(self.root / 'absent.json'),
                     *[lambda item=item: manager.rollback(item['source_revision']) for item in HISTORY],
                     *[lambda item=item: manager.image(item['docker_image_id']) for item in HISTORY]]:
            before = manager.profile.state_file.read_bytes()
            with self.assertRaises(release.ReleaseError): call()
            self.assertEqual(manager.profile.state_file.read_bytes(), before)
        backend = release.DockerBackend(manager.profile); backend.contract = self.contract
        with patch.object(release, 'checked') as execute:
            with self.assertRaisesRegex(release.ReleaseError, 'forward_only'): backend.start(PREDECESSOR)
            execute.assert_not_called()
        for item in [PREDECESSOR, *HISTORY]:
            with self.assertRaisesRegex(release.ReleaseError, 'forward_only'): release.executable(item, self.contract)
        for item in HISTORY:
            manager, engine = self.manager(current=item)
            with self.assertRaisesRegex(release.ReleaseError, 'finish_or_cleanup'): manager.import_candidate()
            self.assertFalse(engine.events)

    def test_retired902_must_be_cleaned_under_old_policy_before_new_four_artifact_state(self):
        manager, _ = self.manager(); state = manager.state()
        state['retired'] = [{'manifest': deepcopy(json.loads((ROOT / 'docs/work/spec46/stabilization-compatibility.json').read_text())['artifacts'][-1]), 'known_good': False}]
        manager.save(state)
        with self.assertRaisesRegex(release.ReleaseError, 'artifact_not_admitted'): manager.state()
        self.assertEqual(len(self.contract['artifacts']), 4)
        self.assertIn(release.SPEC61_ROOM_HANDOFF_FORWARD['predecessor_revision'], [x['source_revision'] for x in EXPECTED['history']])

    def test_selector_requires_original_floor_complete_exact_actual_evidence_and_no_other_selector(self):
        manifests = []
        for index, item in enumerate(self.contract['artifacts']):
            path = self.root / f'manifest-{index}.json'; path.write_text(json.dumps(item)); path.chmod(0o600); manifests.append(path)
        evidence = self.root / 'evidence.json'
        value = {'environment': 'staging', 'transition': deepcopy(EXPECTED),
            'artifacts': [release.artifact_identity(item) for item in self.contract['artifacts']],
            'rehearsals': [{'predecessor': release.artifact_identity(PREDECESSOR), 'target': release.artifact_identity(self.new),
                'checks': {key: True for key in release.FORWARD_CHECKS},
                'measurements': {'fixture': 'synthetic only; no actual new candidate/image exists'}}]}
        by_revision = {item['source_revision']: item['schema_migrations'] for item in self.contract['artifacts']}
        historical = json.loads((ROOT / 'docs/work/spec46/stabilization-compatibility.json').read_text())['artifacts'][-1]
        by_revision[historical['source_revision']] = historical['schema_migrations']
        with patch.object(compatibility, 'checked', return_value=b''), patch.object(compatibility, 'migration_schema', side_effect=lambda _, revision: by_revision[revision]):
            for change in ['valid', 'predecessor', 'target', 'check', 'measurements', 'family', 'artifact_order']:
                report = deepcopy(value)
                if change == 'predecessor': report['rehearsals'][0]['predecessor']['archive_sha256'] = 'a' * 64
                elif change == 'target': report['rehearsals'][0]['target']['source_revision'] = 'a' * 40
                elif change == 'check': report['rehearsals'][0]['checks']['financial_replay'] = False
                elif change == 'measurements': report['rehearsals'][0]['measurements'] = {}
                elif change == 'family': report['transition'] = deepcopy(release.SPEC46_STEERING_FORWARD)
                elif change == 'artifact_order': report['artifacts'].reverse()
                evidence.write_text(json.dumps(report)); evidence.chmod(0o600)
                if change == 'valid':
                    admitted = compatibility.prepare(ROOT, manifests, EXPECTED['security_floor_revision'], evidence, spec63_game_transport_forward=True)
                    self.assertEqual(admitted['transition'], EXPECTED)
                    self.assertEqual(admitted['evidence_sha256'], hashlib.sha256(evidence.read_bytes()).hexdigest())
                    with patch('sys.argv', ['compatibility.py', '--repository', str(ROOT), '--floor', EXPECTED['security_floor_revision'], '--evidence', str(evidence), '--output', str(self.root / 'out.json'), '--spec63-game-transport-forward', *map(str, manifests)]), redirect_stdout(io.StringIO()): compatibility.main()
                else:
                    with self.subTest(change=change), self.assertRaises(release.ReleaseError): compatibility.prepare(ROOT, manifests, EXPECTED['security_floor_revision'], evidence, spec63_game_transport_forward=True)
            with self.assertRaisesRegex(release.ReleaseError, 'spec46_review_baseline_required'): compatibility.prepare(ROOT, manifests, 'a' * 40, evidence, spec63_game_transport_forward=True)
            for other in ['spec61_room_handoff_forward', 'spec46_steering_forward', 'spec46_admin_forward', 'spec46_forward', 'spec27_forward', 'pending_owner_expansion']:
                with self.assertRaisesRegex(release.ReleaseError, 'select_one_reviewed_transition'): compatibility.prepare(ROOT, manifests, EXPECTED['security_floor_revision'], evidence, spec63_game_transport_forward=True, **{other: True})
            historical_path = self.root / 'historical.json'; historical_path.write_text(json.dumps(historical)); historical_path.chmod(0o600)
            with self.assertRaisesRegex(release.ReleaseError, 'reviewed_spec63_game_transport_artifact_required'):
                compatibility.prepare(ROOT, [*manifests[:3], historical_path], EXPECTED['security_floor_revision'], evidence, spec63_game_transport_forward=True)


if __name__ == '__main__': unittest.main()
