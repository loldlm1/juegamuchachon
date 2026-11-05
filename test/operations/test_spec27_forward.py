"""Pinned forward admission and recovery; synthetic operators are not image evidence."""
from contextlib import contextmanager
from copy import deepcopy
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from deployment.staging import release, compatibility
from test_staging_release import Engine, artifact
from test_pending_owner_compatibility import snapshot

ROOT = Path(__file__).resolve().parents[2]
OLD = json.loads((ROOT / 'docs/evidence/issue26-public-owner.json').read_text())['artifact']
HISTORY = [json.loads((ROOT / 'docs/evidence/domain-email-owner-staging.json').read_text())['artifact'],
           json.loads((ROOT / 'docs/evidence/platform-foundation-staging-workflow.json').read_text())['final_target']['current_manifest']]
BASELINE = 'b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c'
ADDITIONS = {
    '20261102110000_add_public_usernames.exs': '4b61aae7789c10a0aac7a68fc84e1e63ed306f114d2eda6819d4fb29fa6dbf6c',
    '20261102120000_accept_terms_without_adult_declaration.exs': '0e12926b4b5f1374968c7175818ee6319809be31ca75123b693f0fd9f69d49b5',
    '20261102163000_add_authoritative_match_finish.exs': '10e4ee644d0decaa3d49286e1f2c4febbe227466355627c9d55f4c7e5943c8b6',
    '20261102220000_add_explicit_email_proof.exs': '697b5e65a9c0d53ec415baa210743ab30270b7dc673b49ac1230d1bbc9030b16',
    '20261103000000_add_account_mail_budgets.exs': '6801ad76ab5aa5389c1fc1e9bb44f320b0f990c5a406285207a59d4262d7e053',
}


def identity(manifest):
    return {key: manifest[key] for key in ['source_revision', 'docker_image_id', 'image_config_digest',
                                         'schema_sha256', 'archive_sha256', 'archive_bytes']}


def forward_contract(new, history=HISTORY):
    return {'format': 3, 'environment': 'staging', 'security_floor_revision': BASELINE,
            'schema_migrations': new['schema_migrations'], 'schema_sha256': new['schema_sha256'],
            'transition': deepcopy(getattr(release, 'SPEC27_FORWARD', {})),
            'artifacts': [deepcopy(OLD), *deepcopy(history), new], 'evidence_sha256': 'a' * 64}


class ForwardEngine(Engine):
    def __init__(self):
        super().__init__(); self.versions = release.versions(OLD); self.fail_prefix = None

    @contextmanager
    def drain_guard(self, accepted):
        release.snapshot_value(snapshot(self.versions), accepted)
        with super().drain_guard(accepted): yield

    def start(self, manifest):
        self.events.append('migrate')
        if self.fail_prefix is not None:
            self.versions = sorted(release.versions(OLD) + [name[:14] for name in sorted(ADDITIONS)[:self.fail_prefix]])
            raise release.ReleaseError('migration_or_start_interrupted')
        self.versions = release.versions(manifest)
        super().start(manifest)

    def verify_running_identity(self, manifest):
        if self.running != manifest['docker_image_id']: raise release.ReleaseError('running_image_not_selected')

    def verify_running(self, manifest):
        self.verify_running_identity(manifest); self.verify_health(manifest)


class ForwardReleaseTests(unittest.TestCase):
    historical_error = 'spec27_forward_only_historical_artifact'

    def test_historical_execution_preserves_the_transition_error_identifier(self):
        with self.assertRaisesRegex(release.ReleaseError, '^' + self.historical_error + '$'):
            self.manager.start()

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name); self.profile = release.Profile(self.root / 'install', self.root / 'state')
        self.profile.incoming.mkdir(parents=True, mode=0o700); self.profile.directory.mkdir(mode=0o700)
        self.new, self.archive = artifact(self.root, 'd')
        schema = {**OLD['schema_migrations'], **ADDITIONS}
        self.new.update(schema_migrations=schema, schema_sha256=release.schema_hash(schema))
        self.contract = forward_contract(self.new)
        self.engine = ForwardEngine()
        for manifest in self.contract['artifacts']: self.engine.images[manifest['docker_image_id']] = deepcopy(manifest)
        self.manager = release.Manager(self.profile, self.engine, self.contract)
        self.initial = {'format': 1, 'phase': 'active', 'current': {'manifest': deepcopy(OLD), 'known_good': True},
                        'previous': [{'manifest': deepcopy(m), 'known_good': True} for m in HISTORY],
                        'candidate': None, 'retired': []}
        self.manager.save(deepcopy(self.initial))

    def stage(self):
        (self.profile.incoming / 'image.tar.gz').write_bytes(self.archive.read_bytes())
        (self.profile.incoming / 'manifest.json').write_text(json.dumps(self.new))
        for path in self.profile.incoming.iterdir(): path.chmod(0o600)
        self.manager.import_candidate()

    def reload(self): self.manager = release.Manager(self.profile, self.engine, self.contract)

    def test_exact_transition_keeps_history_but_denies_all_historical_execution(self):
        self.assertEqual(self.manager.state(), self.initial)
        for call in [self.manager.start, self.manager.image,
                     lambda: self.manager.image(OLD['docker_image_id']),
                     lambda: self.manager.rollback(HISTORY[0]['source_revision'])]:
            with self.subTest(call=call), self.assertRaisesRegex(release.ReleaseError, 'forward_only'):
                call()
        backend = release.DockerBackend(self.profile); backend.contract = self.contract
        with patch.object(release, 'checked') as execute:
            with self.assertRaisesRegex(release.ReleaseError, 'forward_only'): backend.start(OLD)
            execute.assert_not_called()
        self.assertNotIn('migrate', self.engine.events)

    def test_import_activate_preserves_all_history_until_scoped_cleanup(self):
        self.engine.running = OLD['docker_image_id']; self.stage(); self.manager.activate()
        state = self.manager.state()
        self.assertEqual(state['current']['manifest'], self.new); self.assertFalse(state['current']['known_good'])
        self.assertEqual([m['manifest'] for m in state['previous']], [OLD, HISTORY[0]])
        self.assertEqual([m['manifest'] for m in state['retired']], [HISTORY[1]])
        self.assertEqual(state['phase'], 'awaiting_verification')
        self.manager.cleanup(); self.reload()
        for old in [OLD, HISTORY[0]]:
            with self.assertRaisesRegex(release.ReleaseError, 'forward_only'): self.manager.image(old['docker_image_id'])
        self.assertNotIn(HISTORY[1]['docker_image_id'], self.engine.images)

    def test_discard_reload_never_restores_historical_execution(self):
        self.stage(); self.manager.discard(); self.reload()
        with self.assertRaisesRegex(release.ReleaseError, 'forward_only'): self.manager.start()
        self.assertEqual(self.manager.state()['current']['manifest'], OLD)

    def test_failure_at_each_prefix_keeps_forward_selection_and_retries_after_reload(self):
        for prefix in range(len(ADDITIONS) + 1):
            with self.subTest(prefix=prefix):
                self.manager.save(deepcopy(self.initial)); self.engine.versions = release.versions(OLD)
                self.engine.fail_prefix = prefix; self.stage()
                with self.assertRaisesRegex(release.ReleaseError, 'interrupted'): self.manager.activate()
                self.reload(); state = self.manager.state()
                self.assertEqual(state['current']['manifest'], self.new)
                self.assertFalse(state['current']['known_good']); self.assertIsNone(state['candidate'])
                self.assertEqual(state['phase'], 'stopped_forward_failure'); self.assertIsNone(self.engine.running)
                with self.assertRaises(release.ReleaseError): self.manager.start()
                self.engine.fail_prefix = None; self.manager.activate()
                self.assertEqual(self.engine.running, self.new['docker_image_id'])
                self.assertEqual(self.manager.state()['phase'], 'awaiting_verification')
                self.assertNotIn(self.new, [r['manifest'] for r in self.manager.state()['retired']])
                self.engine.running = None

    def test_stop_and_retry_accept_only_exact_prefixes_and_keep_closed_terminal_gate(self):
        self.stage(); self.engine.fail_prefix = 2
        with self.assertRaises(release.ReleaseError): self.manager.activate()
        self.manager.stop(); self.assertEqual(self.manager.state()['phase'], 'stopped')
        correct = list(self.engine.versions)
        for invalid in [correct[1:], correct + ['20990101000000'], release.versions(OLD)[:-1],
                        release.versions(OLD) + [sorted(ADDITIONS)[1][:14]]]:
            self.engine.versions = invalid
            with self.subTest(versions=invalid), self.assertRaises(release.ReleaseError): self.manager.activate()
        self.engine.versions = correct
        for closed, busy in [(False, False), (True, True)]:
            self.engine.closed, self.engine.busy = closed, busy
            with self.assertRaises(release.ReleaseError): self.manager.activate()
        self.assertEqual(self.manager.state()['current']['manifest'], self.new)

    def test_unhealthy_or_interrupted_running_forward_can_be_stopped_by_identity_without_health(self):
        self.stage(); self.engine.bad_health = True
        with patch.object(self.engine, 'stop_failed_candidate', side_effect=release.ReleaseError('guard_lost')):
            with self.assertRaises(release.ReleaseError): self.manager.activate()
        self.assertEqual(self.manager.state()['phase'], 'failed_active_state_unknown')
        self.manager.stop(); self.assertIsNone(self.engine.running)
        self.assertEqual(self.manager.state()['phase'], 'stopped')
        self.engine.bad_health = False; self.manager.activate()
        self.assertEqual(self.engine.running, self.new['docker_image_id'])

    def test_wrong_running_identity_and_lost_guard_never_claim_stopped(self):
        self.stage(); self.manager.activate(); self.engine.running = OLD['docker_image_id']
        with self.assertRaisesRegex(release.ReleaseError, 'not_selected'): self.manager.stop()
        self.assertEqual(self.manager.state()['phase'], 'awaiting_verification')
        self.engine.running = self.new['docker_image_id']
        with patch.object(self.engine, 'stop_app', side_effect=release.ReleaseError('guard_lost')):
            with self.assertRaises(release.ReleaseError): self.manager.stop()
        self.assertEqual(self.manager.state()['phase'], 'shutdown_state_unknown')
        self.assertNotIn('stop-db', self.engine.events)

    def test_save_failure_prevents_any_migration_even_when_rename_already_selected_forward(self):
        for boundary in ['save', 'replace', 'fsync']:
            self.manager.save(deepcopy(self.initial)); self.stage(); self.engine.events.clear()
            target = {'save': 'deployment.staging.release.atomic_json', 'replace': 'deployment.staging.release.os.replace',
                      'fsync': 'deployment.staging.release.os.fsync'}[boundary]
            with patch(target, side_effect=OSError('simulated durable write failure')):
                with self.assertRaises((OSError, release.ReleaseError)): self.manager.activate()
            self.assertNotIn('migrate', self.engine.events)
            self.reload()
            with self.assertRaises(release.ReleaseError): self.manager.start()

    def test_independently_admitted_repair_requires_stopped_forward_and_bounded_retirement(self):
        self.stage(); self.engine.fail_prefix = 1
        with self.assertRaises(release.ReleaseError): self.manager.activate()
        self.manager.cleanup()
        repair, archive = artifact(self.root, 'e'); repair.update(schema_migrations=self.new['schema_migrations'], schema_sha256=self.new['schema_sha256'])
        self.contract['artifacts'] = [OLD, HISTORY[0], self.new, repair]; self.reload()
        (self.profile.incoming / 'manifest.json').write_text(json.dumps(repair))
        (self.profile.incoming / 'image.tar.gz').write_bytes(archive.read_bytes())
        for path in self.profile.incoming.iterdir(): path.chmod(0o600)
        self.engine.running = self.new['docker_image_id']
        with self.assertRaises(release.ReleaseError): self.manager.import_candidate()
        self.engine.running = None; self.manager.import_candidate()
        self.engine.fail_prefix = None; self.manager.activate()
        state = self.manager.state()
        self.assertEqual(state['current']['manifest'], repair)
        self.assertEqual([r['manifest'] for r in state['retired']], [self.new])
        self.assertEqual(state['previous'][0]['manifest'], OLD)


    def test_directory_fsync_failure_and_process_interruption_leave_retryable_unconfirmed_selection(self):
        self.stage()
        original = release.os.fsync
        calls = 0
        def fsync(fd):
            nonlocal calls
            calls += 1
            if calls == 2: raise OSError('directory sync interrupted')
            return original(fd)
        with patch.object(release.os, 'fsync', side_effect=fsync):
            with self.assertRaisesRegex(release.ReleaseError, 'durability_unknown'): self.manager.activate()
        self.reload()
        state = self.manager.state()
        self.assertEqual(state['current']['manifest'], self.new)
        self.assertEqual(state['phase'], 'awaiting_verification')
        self.assertFalse(state['current']['known_good']); self.assertNotIn('migrate', self.engine.events)
        self.manager.activate()
        self.assertEqual(self.engine.running, self.new['docker_image_id'])

    def test_known_good_forward_restart_failure_aborts_and_unknown_failure_can_stop_by_identity(self):
        self.stage(); self.manager.activate()
        state = self.manager.state(); state['current']['known_good'] = True; state['phase'] = 'stopped'
        self.manager.save(state); self.engine.running = None; self.engine.bad_health = True
        with self.assertRaisesRegex(release.ReleaseError, 'unhealthy'): self.manager.start()
        self.assertEqual(self.manager.state()['phase'], 'stopped_forward_failure')
        self.assertTrue(self.manager.state()['current']['known_good']); self.assertIsNone(self.engine.running)
        with patch.object(self.engine, 'stop_failed_candidate', side_effect=release.ReleaseError('guard_lost')):
            with self.assertRaisesRegex(release.ReleaseError, 'guard_lost'): self.manager.start()
        self.assertEqual(self.manager.state()['phase'], 'startup_state_unknown')
        self.assertEqual(self.engine.running, self.new['docker_image_id'])
        self.manager.stop(); self.assertIsNone(self.engine.running)
        self.engine.bad_health = False; self.manager.start()
        self.assertEqual(self.manager.state()['phase'], 'active')
        self.assertEqual(self.engine.running, self.new['docker_image_id'])

    def test_confirmed_forward_cannot_accept_partial_schema_as_recovery(self):
        self.stage(); self.manager.activate()
        state = self.manager.state(); state['current']['known_good'] = True; state['phase'] = 'stopped'
        self.manager.save(state); self.engine.running = None; self.engine.versions = release.versions(OLD)
        with self.assertRaisesRegex(release.ReleaseError, 'snapshot'): self.manager.start()
        self.assertIsNone(self.engine.running)

    def test_unknown_predecessor_and_forged_or_unknown_target_refuse_before_drain(self):
        state = deepcopy(self.initial); state['current'] = state['previous'].pop(0); self.manager.save(state)
        self.stage(); self.engine.events.clear()
        with self.assertRaisesRegex(release.ReleaseError, 'predecessor'): self.manager.activate()
        self.assertFalse(self.engine.events)
        state = deepcopy(self.initial)
        forged = deepcopy(self.new); forged['image_config_digest'] = 'sha256:' + 'b' * 64
        state['candidate'] = {'manifest': forged, 'known_good': False}; self.manager.save(state)
        with self.assertRaisesRegex(release.ReleaseError, 'not_admitted'): self.manager.activate()
        self.assertFalse(self.engine.events)


class ForwardAdmissionTests(unittest.TestCase):
    source_revision = '59023d521c9e7320362565dcd49b3bac8c5878c5'
    missing_target_error = 'reviewed_spec27_forward_artifact_required'

    def test_missing_target_preserves_the_transition_error_identifier(self):
        self.paths = self.paths[:-1]
        with self.assertRaisesRegex(release.ReleaseError, '^' + self.missing_target_error + '$'):
            self.prepare()
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup); self.root = Path(self.temp.name)
        self.repo = self.root / 'repo'
        subprocess.run(['git', 'clone', '-q', '--shared', '--no-checkout', str(ROOT), str(self.repo)], check=True, stderr=subprocess.DEVNULL)
        subprocess.run(['git', '-C', str(self.repo), '-c', 'core.hooksPath=/dev/null', 'checkout', '-q', '--detach', self.source_revision], check=True)
        revision = subprocess.check_output(['git', '-C', str(self.repo), 'rev-parse', 'HEAD']).decode().strip()
        self.new, _ = artifact(self.root, 'n', revision)
        schema = compatibility.migration_schema(self.repo, revision)
        self.new.update(schema_migrations=schema, schema_sha256=release.schema_hash(schema))
        self.contract = forward_contract(self.new)
        self.paths = []
        for i, value in enumerate(self.contract['artifacts']):
            path = self.root / f'{i}.json'; path.write_text(json.dumps(value)); path.chmod(0o600); self.paths.append(path)
        self.evidence = self.root / 'evidence.json'
        self.report = {'environment': 'staging', 'transition': self.contract['transition'],
                       'artifacts': [identity(m) for m in self.contract['artifacts']],
                       'rehearsals': [{'predecessor': identity(OLD), 'target': identity(self.new),
                           'checks': {k: True for k in ['old_auth_mfa','migration_data','new_auth_mfa','financial_replay','restart','old_execution_denied']},
                           'measurements': {'fixture': 'Synthetic unit test only; never actual-image evidence'}}]}
        self.write_report()

    def write_report(self):
        self.evidence.write_text(json.dumps(self.report)); self.evidence.chmod(0o600)
    def prepare(self): return compatibility.prepare(self.repo, self.paths, BASELINE, self.evidence, spec27_forward=True)

    def test_real_divergent_historical_source_is_retention_only_without_lowering_floor(self):
        self.assertNotEqual(subprocess.run(['git', '-C', str(self.repo), 'merge-base', '--is-ancestor', BASELINE, OLD['source_revision']]).returncode, 0)
        result = self.prepare()
        self.assertEqual(result['format'], 3); self.assertEqual(result['security_floor_revision'], BASELINE)
        self.assertEqual(result['artifacts'], self.contract['artifacts'])

    def test_exact_transition_and_history_are_pinned(self):
        for change in ['floor', 'base', 'addition', 'extra', 'history', 'predecessor']:
            value = deepcopy(self.contract)
            if change == 'floor': value['security_floor_revision'] = 'a' * 40
            elif change == 'base': value['transition']['base_schema_sha256'] = 'a' * 64
            elif change == 'addition': value['transition']['additions'][next(iter(ADDITIONS))] = 'a' * 64
            elif change == 'extra': value['schema_migrations']['20990101000000_unknown.exs'] = 'a' * 64; value['schema_sha256'] = release.schema_hash(value['schema_migrations'])
            elif change == 'history': value['artifacts'][1]['image_config_digest'] = 'sha256:' + 'a' * 64
            elif change == 'predecessor': value['artifacts'].pop(0)
            with self.subTest(change=change), self.assertRaises(release.ReleaseError): release.validate_contract(value)

    def test_wrong_final_identity_missing_check_or_measurements_never_attests_compatibility(self):
        good = deepcopy(self.report)
        for change in ['config', 'archive', 'false', 'missing', 'measurements', 'predecessor']:
            self.report = deepcopy(good)
            rehearsal = self.report['rehearsals'][0]
            if change == 'config': rehearsal['target']['image_config_digest'] = 'sha256:' + 'a' * 64
            elif change == 'archive': rehearsal['target']['archive_sha256'] = 'a' * 64
            elif change == 'false': rehearsal['checks']['migration_data'] = False
            elif change == 'missing': rehearsal['checks'].pop('restart')
            elif change == 'measurements': rehearsal['measurements'] = {}
            else: rehearsal['predecessor'] = identity(HISTORY[0])
            self.write_report()
            with self.subTest(change=change), self.assertRaises(release.ReleaseError): self.prepare()

    def test_dirty_source_changed_migration_and_unreviewed_branch_fail_closed(self):
        (self.repo / 'unexpected').write_text('dirty')
        with self.assertRaisesRegex(release.ReleaseError, 'commit_reviewed'): self.prepare()
        (self.repo / 'unexpected').unlink()
        value = json.loads(self.paths[-1].read_text()); value['schema_migrations'][next(iter(ADDITIONS))] = 'a' * 64
        value['schema_sha256'] = release.schema_hash(value['schema_migrations']); self.paths[-1].write_text(json.dumps(value))
        with self.assertRaises(release.ReleaseError): self.prepare()
        value = deepcopy(self.new); value.update(source_revision=HISTORY[0]['source_revision'], image_reference=HISTORY[0]['image_reference'])
        self.paths[-1].write_text(json.dumps(value))
        with self.assertRaises(release.ReleaseError): self.prepare()


class ForwardDockerBoundaryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup); self.root = Path(self.temp.name)
        self.new, _ = artifact(self.root, 'd')
        schema = {**OLD['schema_migrations'], **ADDITIONS}
        self.new.update(schema_migrations=schema, schema_sha256=release.schema_hash(schema))
        self.contract = forward_contract(self.new)
        self.backend = release.DockerBackend(release.Profile(self.root / 'install', self.root / 'state'))
        self.backend.contract = self.contract

    def test_actual_start_requires_prefix_before_migration_and_all22_before_app(self):
        for prefix in range(len(ADDITIONS) + 1):
            with self.subTest(prefix=prefix):
                current = sorted(release.versions(OLD) + [n[:14] for n in sorted(ADDITIONS)[:prefix]])
                calls = []
                @contextmanager
                def guard(accepted):
                    self.assertTrue(release.snapshot_value(snapshot(current), accepted)); calls.append('guard'); yield
                def compose(_manifest, *args):
                    nonlocal current
                    calls.append(args)
                    if '/app/bin/migrate' in args: current = release.versions(self.new)
                with patch.object(self.backend, 'running_app', return_value=False), patch.object(self.backend, 'scoped', return_value={}), patch.object(self.backend, 'drain_guard', side_effect=guard), patch.object(self.backend, 'compose', side_effect=compose), patch.object(release, 'checked', side_effect=lambda command, *args, **kwargs: snapshot(current) if 'psql' in command else b''):
                    self.backend.start(self.new, recovering=True)
                self.assertLess(calls.index('guard'), calls.index(('run', '--rm', '--no-deps', 'app', '/app/bin/migrate')))
                self.assertEqual(calls[-1], ('up', '-d', '--wait', 'app', 'gateway'))

    def test_partial_or_unknown_schema_cannot_reach_app_and_unknown_cannot_reach_migrate(self):
        for mode in ['missing_final', 'unknown_initial', 'known_good_partial']:
            current = release.versions(OLD) + (['20990101000000'] if mode == 'unknown_initial' else [])
            calls = []
            @contextmanager
            def guard(accepted):
                self.assertTrue(release.snapshot_value(snapshot(current), accepted)); yield
            def compose(_manifest, *args): calls.append(args)
            with self.subTest(mode=mode), patch.object(self.backend, 'running_app', return_value=False), patch.object(self.backend, 'scoped', return_value={}), patch.object(self.backend, 'drain_guard', side_effect=guard), patch.object(self.backend, 'compose', side_effect=compose), patch.object(release, 'checked', side_effect=lambda command, *args, **kwargs: snapshot(current) if 'psql' in command else b''):
                with self.assertRaisesRegex(release.ReleaseError, 'snapshot'):
                    self.backend.start(self.new, recovering=mode != 'known_good_partial')
            self.assertNotIn(('up', '-d', '--wait', 'app', 'gateway'), calls)
            if mode != 'missing_final': self.assertNotIn(('run', '--rm', '--no-deps', 'app', '/app/bin/migrate'), calls)

    def test_forward_abort_preserves_identity_closed_modes_and_guard(self):
        for reason in ['admissions_not_closed', 'invalid_drain_snapshot', 'drain_guard_lost']:
            with self.subTest(reason=reason), patch.object(self.backend, 'running_app', return_value=True), patch.object(self.backend, 'verify_running_identity') as identity_check, patch.object(self.backend, 'drain_guard', side_effect=release.ReleaseError(reason)), patch.object(self.backend, 'stop_app') as stop:
                with self.assertRaisesRegex(release.ReleaseError, reason): self.backend.stop_failed_candidate(self.new)
                identity_check.assert_called_once_with(self.new); stop.assert_not_called()
        with patch.object(self.backend, 'running_app', return_value=True), patch.object(self.backend, 'verify_running_identity', side_effect=release.ReleaseError('running_image_not_selected')), patch.object(self.backend, 'drain_guard') as guard:
            with self.assertRaisesRegex(release.ReleaseError, 'not_selected'): self.backend.stop_failed_candidate(self.new)
            guard.assert_not_called()

    def test_manager_known_good_restart_passes_exact_manifest_to_actual_backend_abort(self):
        profile = self.backend.profile; profile.directory.mkdir(mode=0o700)
        manager = release.Manager(profile, self.backend, self.contract)
        manager.save({'format': 1, 'phase': 'stopped', 'current': {'manifest': self.new, 'known_good': True},
                      'previous': [{'manifest': OLD, 'known_good': True}], 'candidate': None, 'retired': []})
        with patch.object(self.backend, 'running_app', return_value=False), patch.object(self.backend, 'verify_image'), patch.object(manager, 'inspect_stopped'), patch.object(self.backend, 'start', side_effect=release.ReleaseError('startup_failed')), patch.object(self.backend, 'stop_failed_candidate') as abort:
            with self.assertRaisesRegex(release.ReleaseError, 'startup_failed'): manager.start()
            abort.assert_called_once_with(self.new, recovering=False)
        self.assertEqual(manager.state()['phase'], 'stopped_forward_failure')
        self.assertTrue(manager.state()['current']['known_good'])

    def test_confirmation_rejects_different_running_image_even_with_same_revision_health(self):
        profile = self.backend.profile; profile.directory.mkdir(mode=0o700)
        manager = release.Manager(profile, self.backend, self.contract)
        manager.save({'format': 1, 'phase': 'awaiting_verification',
                      'current': {'manifest': self.new, 'known_good': False},
                      'previous': [{'manifest': OLD, 'known_good': True}], 'candidate': None, 'retired': []})
        evidence = self.root / 'confirm.json'
        evidence.write_text(json.dumps({'image_id': self.new['docker_image_id'],
            'revision': self.new['source_revision'], 'schema_sha256': self.new['schema_sha256'],
            'checks': {key: True for key in release.CHECKS}})); evidence.chmod(0o600)
        health = json.dumps({'status': 'ok', 'environment': 'staging', 'revision': self.new['source_revision']}).encode()
        with patch.object(self.backend, 'scoped', return_value={'Config': {'Image': 'sha256:' + 'e' * 64}}), patch.object(self.backend, 'verify_image'), patch.object(self.backend, 'docker', return_value=health), patch.object(release, 'checked', return_value=snapshot(release.versions(self.new))):
            with self.assertRaisesRegex(release.ReleaseError, 'running_image_not_selected'):
                manager.confirm(evidence)
        self.assertFalse(manager.state()['current']['known_good'])
        self.assertEqual(manager.state()['phase'], 'awaiting_verification')

    def test_historical_running_identity_can_be_inspected_for_guarded_shutdown(self):
        health = json.dumps({'status': 'ok', 'environment': 'staging', 'revision': OLD['source_revision']}).encode()
        with patch.object(self.backend, 'scoped', return_value={'Config': {'Image': OLD['docker_image_id']}}), patch.object(self.backend, 'verify_image'), patch.object(self.backend, 'docker', return_value=health), patch.object(release, 'checked', return_value=snapshot(release.versions(OLD))):
            self.backend.verify_running(OLD)

    def test_actual_health_acceptance_requires_full_schema(self):
        health = json.dumps({'status': 'ok', 'environment': 'staging', 'revision': self.new['source_revision']}).encode()
        with patch.object(self.backend, 'scoped', return_value={}), patch.object(self.backend, 'docker', return_value=health), patch.object(release, 'checked', return_value=snapshot(release.versions(OLD))):
            with self.assertRaisesRegex(release.ReleaseError, 'snapshot'): self.backend.verify_health(self.new)
        with patch.object(self.backend, 'scoped', return_value={}), patch.object(self.backend, 'docker', return_value=health), patch.object(release, 'checked', return_value=snapshot(release.versions(self.new))):
            self.backend.verify_health(self.new)


if __name__ == '__main__': unittest.main()
