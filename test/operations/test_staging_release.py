"""Staging operator contract, real filesystem/kernel lock and PostgreSQL drain gate."""
from contextlib import contextmanager
import concurrent.futures
import fcntl
import hashlib
import io
import json
import os
import signal
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import threading
import time
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from deployment.staging.release import (
    ReleaseError, Profile, Manager, DrainGuard, DockerBackend, checked, validate_archive, SNAPSHOT, snapshot_value,
)

PG = 'postgres:18.6-alpine@sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5'
SOURCE = 'https://github.com/loldlm1/juegamuchachon'
SCHEMA = {'20261102050000_add_competitive_availability.exs': 'a' * 64}
SCHEMA_SHA = hashlib.sha256(json.dumps(SCHEMA, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def artifact(directory, char, revision=None):
    revision = revision or char * 40
    config = json.dumps({'architecture': 'amd64', 'os': 'linux', 'config': {
        'Labels': {'org.opencontainers.image.revision': revision,
                   'org.opencontainers.image.source': SOURCE,
                   'io.juegamuchachon.release-scope': 'staging'},
        'Env': ['SOURCE_REVISION=' + revision, 'RELEASE_DISTRIBUTION=none'],
    }}).encode()
    config_sha = hashlib.sha256(config).hexdigest()
    descriptor = json.dumps({'schemaVersion': 2, 'mediaType': 'application/vnd.oci.image.manifest.v1+json',
                             'config': {'digest': 'sha256:' + config_sha, 'mediaType': 'application/vnd.oci.image.config.v1+json'},
                             'layers': []}).encode()
    image_sha = hashlib.sha256(descriptor).hexdigest()
    reference = 'juegamuchachon/staging:' + revision
    archive = directory / (char + '.tar.gz')
    with tarfile.open(archive, 'w:gz') as stream:
        values = {'manifest.json': json.dumps([{'Config': 'blobs/sha256/' + config_sha,
                                               'RepoTags': [reference], 'Layers': []}]).encode(),
                  'blobs/sha256/' + config_sha: config, 'blobs/sha256/' + image_sha: descriptor}
        for name, data in values.items():
            info = tarfile.TarInfo(name); info.size = len(data)
            stream.addfile(info, io.BytesIO(data))
    archive.chmod(0o600)
    manifest = {'artifact_format': 1, 'release_scope': 'staging', 'source_revision': revision,
                'image_reference': reference, 'docker_image_id': 'sha256:' + image_sha,
                'buildkit_export_digest': 'sha256:' + image_sha,
                'image_config_digest': 'sha256:' + config_sha,
                'image_config_media_type': 'application/vnd.oci.image.config.v1+json',
                'archive_sha256': hashlib.sha256(archive.read_bytes()).hexdigest(),
                'archive_bytes': archive.stat().st_size,
                'schema_migrations': SCHEMA, 'schema_sha256': SCHEMA_SHA}
    return manifest, archive


class Engine:
    """Only image/Compose boundaries are injected; state/archives/locks are real."""
    def __init__(self):
        self.images = {}; self.running = None; self.bad_health = False
        self.closed = True; self.busy = False; self.held = False; self.events = []
        self.references = set()

    def load(self, archive, manifest):
        self.images[manifest['docker_image_id']] = manifest.copy()
        self.events.append('load')

    def verify_image(self, manifest):
        if self.images.get(manifest['docker_image_id']) != manifest:
            raise ReleaseError('image_identity_mismatch')

    def running_app(self): return self.running is not None

    @contextmanager
    def drain_guard(self, versions):
        if not self.closed: raise ReleaseError('admissions_not_closed')
        if self.busy: raise ReleaseError('drain_timeout')
        self.held = True; self.events.append('gate-held')
        try: yield
        finally: self.held = False; self.events.append('gate-released')

    def stop_app(self):
        if self.running is not None and not self.held:
            raise AssertionError('App stop outside final drain gate')
        self.running = None; self.events.append('stop-app')

    def start(self, manifest):
        self.running = manifest['docker_image_id']; self.events.append('start')

    def verify_health(self, manifest):
        if self.bad_health or self.running != manifest['docker_image_id']:
            raise ReleaseError('unhealthy_candidate')

    def stop_failed_candidate(self): self.running = None; self.events.append('stop-failed')
    def stop_db(self):
        if self.held: raise AssertionError('DB stopped before releasing drain gate')
        self.events.append('stop-db')
    def capacity(self, archive_bytes): pass
    def remove(self, manifest, legacy=False):
        identity = manifest if legacy else manifest['docker_image_id']
        if identity == self.running or identity in self.references:
            raise ReleaseError('image_still_referenced')
        self.images.pop(identity, None); self.events.append('remove:' + identity)


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name); self.root.chmod(0o700)
        self.profile = Profile(self.root / 'install', self.root / 'state')
        self.profile.install.mkdir(mode=0o700)
        self.profile.incoming.mkdir(mode=0o700)
        self.artifacts = [artifact(self.root, value) for value in 'abcd']
        self.contract = {'format': 1, 'environment': 'staging', 'security_floor_revision': 'e' * 40,
                         'schema_sha256': SCHEMA_SHA, 'schema_migrations': SCHEMA,
                         'evidence_sha256': 'f' * 64,
                         'artifacts': [item[0] for item in self.artifacts]}
        self.engine = Engine(); self.manager = Manager(self.profile, self.engine, self.contract)

    def stage(self, index):
        manifest, archive = self.artifacts[index]
        (self.profile.incoming / 'image.tar.gz').write_bytes(archive.read_bytes())
        (self.profile.incoming / 'manifest.json').write_text(json.dumps(manifest))
        for path in self.profile.incoming.iterdir(): path.chmod(0o600)
        return manifest

    def confirm(self):
        current = self.manager.state()['current']['manifest']
        evidence = self.profile.install / 'verification.json'
        evidence.write_text(json.dumps({'image_id': current['docker_image_id'],
            'revision': current['source_revision'], 'schema_sha256': SCHEMA_SHA,
            'checks': {key: True for key in ['https', 'access', 'accounts_mfa', 'financial_replay', 'compatibility']}}))
        evidence.chmod(0o600)
        self.manager.confirm(evidence)

    def good(self, index):
        self.stage(index); self.manager.import_candidate(); self.manager.activate(); self.confirm()

    def test_corrupt_archive_never_loads_or_changes_selection(self):
        self.good(0); before = self.profile.state_file.read_bytes()
        self.stage(1); (self.profile.incoming / 'image.tar.gz').write_bytes(b'corrupt')
        self.engine.events.clear()
        with self.assertRaises(ReleaseError): self.manager.import_candidate()
        self.assertEqual(before, self.profile.state_file.read_bytes())
        self.assertNotIn('load', self.engine.events)

    def test_archive_embeds_the_exact_source_config_descriptor_and_distribution(self):
        manifest, archive = self.artifacts[0]
        validate_archive(archive, manifest)
        wrong = dict(manifest, source_revision='f' * 40)
        with self.assertRaises(ReleaseError): validate_archive(archive, wrong)
        with self.assertRaises(ReleaseError): validate_archive(archive, dict(manifest, image_config_digest='sha256:' + '0' * 64))

    def test_a_to_b_to_a_uses_verified_known_good_images_without_schema_rollback(self):
        self.good(0); a = self.manager.state()['current']['manifest']
        self.good(1); b = self.manager.state()['current']['manifest']
        self.assertNotEqual(a['docker_image_id'], b['docker_image_id'])
        self.manager.rollback(a['source_revision'])
        self.assertEqual(self.manager.state()['current']['manifest'], a)
        self.assertTrue(self.manager.state()['current']['known_good'])
        self.assertEqual(self.engine.events.count('gate-held'), 2)
        self.assertEqual(self.engine.events.count('gate-released'), 2)
        self.assertFalse(any('down' in event or 'restore' in event for event in self.engine.events))

    def test_unconfirmed_or_unknown_history_cannot_be_rollback_candidate(self):
        self.stage(0); self.manager.import_candidate(); self.manager.activate()
        with self.assertRaises(ReleaseError): self.manager.rollback('d' * 40)
        with self.assertRaises(ReleaseError): self.manager.import_candidate()
        self.assertFalse(self.manager.state()['current']['known_good'])

    def test_wrong_schema_or_unadmitted_legacy_source_is_rejected_before_load(self):
        self.stage(0)
        path = self.profile.incoming / 'manifest.json'; manifest = json.loads(path.read_text())
        manifest['schema_sha256'] = '0' * 64; path.write_text(json.dumps(manifest))
        with self.assertRaises(ReleaseError): self.manager.import_candidate()
        self.assertFalse(self.engine.images)
        self.stage(0); self.manager.contract['artifacts'] = []
        with self.assertRaises(ReleaseError): self.manager.import_candidate()

    def test_lock_prevents_overlapping_release_operators(self):
        self.good(0)
        with self.profile.lock_file.open('rb') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaisesRegex(ReleaseError, 'overlap'): self.manager.stop()
        self.assertIsNotNone(self.engine.running)

    def test_timeout_or_reenabled_admissions_never_stop_the_running_release(self):
        self.good(0); self.stage(1); self.manager.import_candidate()
        for closed, busy in [(False, False), (True, True)]:
            self.engine.closed, self.engine.busy = closed, busy
            with self.assertRaises(ReleaseError): self.manager.activate()
            self.assertEqual(self.engine.running, self.artifacts[0][0]['docker_image_id'])
            self.assertEqual(self.manager.state()['current']['manifest'], self.artifacts[0][0])
        self.assertNotIn('stop-app', self.engine.events)

    def test_unhealthy_candidate_leaves_previous_good_selected_but_stopped(self):
        self.good(0); self.stage(1); self.manager.import_candidate(); self.engine.bad_health = True
        with self.assertRaises(ReleaseError): self.manager.activate()
        state = self.manager.state()
        self.assertEqual(state['current']['manifest'], self.artifacts[0][0])
        self.assertTrue(state['current']['known_good'])
        self.assertEqual(state['phase'], 'stopped_after_failure')
        self.assertIsNone(self.engine.running)
        self.assertEqual(state['candidate']['manifest'], self.artifacts[1][0])

    def test_identity_change_after_import_is_rejected_before_draining(self):
        self.good(0); self.stage(1); self.manager.import_candidate()
        self.engine.images[self.artifacts[1][0]['docker_image_id']]['source_revision'] = '0' * 40
        with self.assertRaises(ReleaseError): self.manager.activate()
        self.assertEqual(self.engine.running, self.artifacts[0][0]['docker_image_id'])
        self.assertNotIn('stop-app', self.engine.events)

    def test_retention_keeps_current_plus_two_good_previous_and_one_candidate_only(self):
        for index in range(3): self.good(index)
        self.stage(3); self.manager.import_candidate()
        self.assertEqual(len(self.engine.images), 4)
        self.manager.activate(); self.confirm()
        self.assertEqual(len(self.manager.state()['previous']), 2)
        self.manager.cleanup()
        self.assertEqual(len(self.engine.images), 3)
        self.assertIn(self.artifacts[3][0]['docker_image_id'], self.engine.images)
        self.assertNotIn(self.artifacts[0][0]['docker_image_id'], self.engine.images)
        self.assertFalse((self.profile.incoming / 'image.tar.gz').exists())

    def test_rollback_tracks_an_unconfirmed_image_for_scoped_cleanup(self):
        self.good(0); self.stage(1); self.manager.import_candidate(); self.manager.activate()
        self.manager.rollback(self.artifacts[0][0]['source_revision'])
        self.assertEqual([item['manifest'] for item in self.manager.state()['retired']], [self.artifacts[1][0]])

    def test_failed_candidate_can_be_discarded_without_removing_the_good_selection(self):
        self.good(0); self.stage(1); self.manager.import_candidate()
        self.manager.discard()
        self.assertIsNone(self.manager.state()['candidate'])
        self.assertEqual(set(self.engine.images), {self.artifacts[0][0]['docker_image_id']})

    def test_restore_image_resolver_uses_only_current_or_retained_verified_identity(self):
        with self.assertRaises(ReleaseError): self.manager.image()
        self.stage(0); self.manager.import_candidate(); self.manager.activate()
        with self.assertRaises(ReleaseError): self.manager.image()
        self.confirm(); self.assertEqual(self.manager.image(), self.artifacts[0][0]['docker_image_id'])
        self.good(1)
        self.assertEqual(self.manager.image(), self.artifacts[1][0]['docker_image_id'])
        self.assertEqual(self.manager.image(self.artifacts[0][0]['docker_image_id']), self.artifacts[0][0]['docker_image_id'])
        for forged in ['production:latest', 'sha256:' + '0' * 64]:
            with self.assertRaises(ReleaseError): self.manager.image(forged)

    def test_cleanup_never_deletes_protected_selection_or_referenced_images_or_data(self):
        self.good(0)
        for name in ['postgres', 'caddy-data', 'backups']:
            directory = self.root / name; directory.mkdir(); (directory / 'sentinel').write_text(name)
        current = self.artifacts[0][0]['docker_image_id']
        with self.assertRaises(ReleaseError): self.manager.cleanup([current])
        self.engine.references.add('sha256:' + '1' * 64)
        with self.assertRaises(ReleaseError): self.manager.cleanup(['sha256:' + '1' * 64])
        for name in ['postgres', 'caddy-data', 'backups']:
            self.assertEqual((self.root / name / 'sentinel').read_text(), name)

    def test_symlinked_incoming_or_false_verification_is_rejected(self):
        manifest, archive = self.artifacts[0]
        (self.profile.incoming / 'image.tar.gz').symlink_to(archive)
        (self.profile.incoming / 'manifest.json').write_text(json.dumps(manifest))
        with self.assertRaises(ReleaseError): self.manager.import_candidate()
        (self.profile.incoming / 'image.tar.gz').unlink()
        self.stage(0); self.manager.import_candidate(); self.manager.activate()
        evidence = self.profile.install / 'verification.json'
        evidence.write_text(json.dumps({'revision': manifest['source_revision'], 'checks': {}}))
        with self.assertRaises(ReleaseError): self.manager.confirm(evidence)
        self.assertFalse(self.manager.state()['current']['known_good'])

    def test_whole_child_command_has_a_wall_clock_bound(self):
        start = time.monotonic()
        with self.assertRaisesRegex(ReleaseError, 'timeout'):
            checked([sys.executable, '-c', 'import time; time.sleep(2)'], timeout=.1)
        self.assertLess(time.monotonic() - start, 1)

    def test_child_output_cap_applies_before_eof(self):
        start = time.monotonic()
        with self.assertRaisesRegex(ReleaseError, 'output_too_large'):
            checked([sys.executable, '-c', 'import sys,time; sys.stdout.write("x"*3000000); sys.stdout.flush(); time.sleep(2)'], timeout=1)
        self.assertLess(time.monotonic() - start, .8)

    def test_failed_atomic_selection_preserves_last_good_choice(self):
        self.good(0); before = self.profile.state_file.read_bytes(); self.stage(1)
        with patch('deployment.staging.release.os.replace', side_effect=OSError('injected rename failure')):
            with self.assertRaises(OSError): self.manager.import_candidate()
        self.assertEqual(self.profile.state_file.read_bytes(), before)
        self.assertEqual(self.engine.running, self.artifacts[0][0]['docker_image_id'])
        self.manager.import_candidate()
        self.assertIsNotNone(self.manager.state()['candidate'])

    def test_lost_guard_during_stop_records_unknown_without_changing_selection_or_stopping_db(self):
        self.good(0); self.stage(1); self.manager.import_candidate()
        def lost():
            self.engine.running = None
            raise ReleaseError('drain_guard_lost')
        with patch.object(self.engine, 'stop_app', side_effect=lost):
            with self.assertRaisesRegex(ReleaseError, 'drain_guard_lost'): self.manager.activate()
        state = self.manager.state()
        self.assertEqual(state['phase'], 'shutdown_state_unknown')
        self.assertEqual(state['current']['manifest'], self.artifacts[0][0])
        self.assertEqual(state['candidate']['manifest'], self.artifacts[1][0])
        self.assertNotIn('stop-db', self.engine.events)

    def test_stop_restart_keeps_verified_identity_and_reports_failed_start_as_unknown(self):
        self.good(0); self.manager.stop()
        self.assertEqual(self.manager.state()['phase'], 'stopped')
        self.assertIsNone(self.engine.running)
        self.assertEqual(self.manager.image(), self.artifacts[0][0]['docker_image_id'])
        self.manager.start(); self.assertEqual(self.manager.state()['phase'], 'active')
        self.manager.stop(); self.engine.bad_health = True
        with self.assertRaises(ReleaseError): self.manager.start()
        self.assertEqual(self.manager.state()['phase'], 'startup_state_unknown')

    def test_unsafe_failed_candidate_abort_does_not_claim_previous_release_is_selected(self):
        self.good(0); self.stage(1); self.manager.import_candidate(); self.engine.bad_health = True
        with patch.object(self.engine, 'stop_failed_candidate', side_effect=ReleaseError('drain_guard_lost')):
            with self.assertRaises(ReleaseError): self.manager.activate()
        state = self.manager.state()
        self.assertEqual(state['phase'], 'failed_active_state_unknown')
        self.assertEqual(state['current']['manifest'], self.artifacts[1][0])
        self.assertFalse(state['current']['known_good'])
        self.assertEqual(state['previous'][0]['manifest'], self.artifacts[0][0])


class DrainCleanupTests(unittest.TestCase):
    def test_closed_child_stdin_preserves_guard_loss_and_closes_all_streams(self):
        process = subprocess.Popen(
            [sys.executable, '-c', 'import os,time; os.close(0); print("READY",flush=True); time.sleep(30)'],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        guard = DrainGuard([], [])
        guard.process = process
        try:
            self.assertEqual(process.stdout.readline(), b'READY\n')
            with self.assertRaisesRegex(ReleaseError, 'drain_guard_lost'):
                try: raise ReleaseError('drain_guard_lost')
                finally: guard.close()
            self.assertIsNotNone(process.poll())
            self.assertTrue(process.stdin.closed)
            self.assertTrue(process.stdout.closed)
            self.assertIsNone(guard.process)
            guard.close()
        finally:
            if process.poll() is None:
                os.killpg(process.pid, signal.SIGKILL)
            process.wait(timeout=5)
            for stream in [process.stdin, process.stdout]:
                if stream:
                    try: stream.close()
                    except OSError: pass


class PostgreSQLDrainTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.name = 'juegamuchachon-release-test-' + str(os.getpid())
        subprocess.run(['docker', 'image', 'inspect', PG], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        subprocess.run(['docker', 'run', '-d', '--name', cls.name, '--network', 'none', '--memory=384m', '--cpus=0.5',
                        '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', PG], stdout=subprocess.DEVNULL, check=True)
        for _ in range(120):
            result = subprocess.run(['docker', 'exec', cls.name, 'pg_isready', '-U', 'postgres'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if result.returncode == 0 and b'PostgreSQL init process complete' in subprocess.check_output(['docker', 'logs', cls.name], stderr=subprocess.DEVNULL): break
            time.sleep(.1)
        cls.sql("CREATE ROLE juegamuchachon_staging LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE; CREATE DATABASE juegamuchachon_staging OWNER juegamuchachon_staging;", bootstrap=True)
        cls.sql("""
          CREATE TABLE schema_migrations(version bigint PRIMARY KEY); INSERT INTO schema_migrations VALUES(20261102050000);
          CREATE TABLE room_settings(id integer PRIMARY KEY,competition_enabled bool,practice_enabled bool);
          CREATE TABLE rooms(id uuid PRIMARY KEY,status text);
          CREATE TABLE matches(id uuid PRIMARY KEY,status text,financial_receipt jsonb,settled_at timestamptz,refunded_at timestamptz);
          CREATE TABLE wallet_operations(id uuid PRIMARY KEY,kind text,status text);
          CREATE TABLE room_participations(id uuid PRIMARY KEY,status text,match_id uuid,settlement_operation_id uuid);
        """)

    @classmethod
    def tearDownClass(cls):
        subprocess.run(['docker', 'rm', '-fv', cls.name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    @classmethod
    def sql(cls, sql, bootstrap=False):
        return subprocess.check_output(['docker', 'exec', '-i', cls.name, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1',
            '-U', 'postgres' if bootstrap else 'juegamuchachon_staging', '-d', 'postgres' if bootstrap else 'juegamuchachon_staging'], input=sql.encode(), stderr=subprocess.DEVNULL).decode().strip()

    def setUp(self):
        self.sql('TRUNCATE room_settings,rooms,matches,room_participations,wallet_operations; INSERT INTO room_settings VALUES(1,false,false);')
        self.command = ['docker', 'exec', '-i', self.name, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging']

    def guard(self, **kwargs): return DrainGuard(self.command, ['20261102050000'], **kwargs)

    def test_empty_lazy_settings_bootstrap_does_not_weaken_guarded_shutdown(self):
        self.sql('DELETE FROM room_settings')
        def snapshot():
            return ('\n'.join(self.sql(SNAPSHOT).splitlines()) + '\n').encode()
        for closed in [False, True]:
            with self.assertRaisesRegex(ReleaseError, 'invalid_drain_snapshot'):
                snapshot_value(snapshot(), ['20261102050000'], require_closed=closed)
            with self.assertRaisesRegex(ReleaseError, 'invalid_drain_snapshot'):
                with self.guard(require_closed=closed): pass
        self.assertTrue(snapshot_value(snapshot(), ['20261102050000'], require_closed=False,
                                       allow_uninitialized_settings=True))
        with self.assertRaisesRegex(ReleaseError, 'invalid_drain_snapshot'):
            snapshot_value(snapshot(), ['20261102050000'], allow_uninitialized_settings=True)
        self.sql("INSERT INTO rooms VALUES('00000000-0000-0000-0000-000000000001','waiting')")
        with self.assertRaisesRegex(ReleaseError, 'invalid_drain_snapshot'):
            snapshot_value(snapshot(), ['20261102050000'], require_closed=False,
                           allow_uninitialized_settings=True)

    def test_closed_empty_database_is_drained_but_either_open_mode_refuses(self):
        with self.guard(): pass
        for column in ['competition_enabled', 'practice_enabled']:
            self.sql(f'UPDATE room_settings SET {column}=true')
            with self.assertRaisesRegex(ReleaseError, 'admissions_not_closed'):
                with self.guard(): pass
            self.sql(f'UPDATE room_settings SET {column}=false')

    def test_waiting_running_saved_unsettled_and_missing_receipt_are_not_drained(self):
        identity = '00000000-0000-0000-0000-000000000001'
        self.sql(f"INSERT INTO rooms VALUES('{identity}','waiting')")
        with self.assertRaisesRegex(ReleaseError, 'drain_timeout'):
            with self.guard(timeout=.2): pass
        self.sql(f"UPDATE rooms SET status='finished'; INSERT INTO matches(id,status) VALUES('{identity}','pending_settlement')")
        with self.assertRaisesRegex(ReleaseError, 'drain_timeout'):
            with self.guard(timeout=.2): pass
        self.sql("UPDATE matches SET status='settled'")
        with self.assertRaisesRegex(ReleaseError, 'drain_timeout'):
            with self.guard(timeout=.2): pass
        self.sql("UPDATE matches SET financial_receipt='{\"decision\":\"settled\"}',settled_at=now()")
        with self.guard(): pass

    def test_terminal_participant_needs_its_committed_financial_child(self):
        identity = '00000000-0000-0000-0000-000000000001'
        self.sql(f"INSERT INTO room_participations VALUES('{identity}','finished','{identity}','{identity}')")
        with self.assertRaisesRegex(ReleaseError, 'drain_timeout'):
            with self.guard(timeout=.2): pass
        self.sql(f"INSERT INTO wallet_operations VALUES('{identity}','match_settlement','completed')")
        with self.guard(): pass
        self.sql("UPDATE room_participations SET status='refunded'; UPDATE wallet_operations SET kind='match_refund'")
        with self.guard(): pass

    def test_final_gate_prevents_reenable_until_operator_has_completed_stop(self):
        with concurrent.futures.ThreadPoolExecutor() as pool:
            with self.guard():
                future = pool.submit(self.sql, 'UPDATE room_settings SET competition_enabled=true')
                deadline = time.monotonic() + 3
                while time.monotonic() < deadline:
                    if self.sql("SELECT count(*) FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid))>0") != '0': break
                    time.sleep(.01)
                else: self.fail('Real competing mode edit never blocked on the held gate')
                self.assertFalse(future.done())
                self.assertEqual(self.sql('SELECT competition_enabled FROM room_settings'), 'f')
            future.result(timeout=3)
        self.assertEqual(self.sql('SELECT competition_enabled FROM room_settings'), 't')

    def test_losing_the_postgresql_holder_is_detected_during_a_stop_command(self):
        with self.guard() as guard:
            timer = threading.Timer(.1, self.sql, args=("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name='juegamuchachon_t17_guard'",))
            timer.start()
            try:
                with self.assertRaisesRegex(ReleaseError, 'drain_guard_lost'):
                    checked([sys.executable, '-c', 'import time; time.sleep(2)'], timeout=1, monitor=guard.ensure_alive)
            finally: timer.join(timeout=3)

    def test_refunded_match_requires_its_durable_refund_decision(self):
        self.sql("INSERT INTO matches(id,status) VALUES('00000000-0000-0000-0000-000000000001','refunded')")
        with self.assertRaisesRegex(ReleaseError, 'drain_timeout'):
            with self.guard(timeout=.2): pass
        self.sql("UPDATE matches SET financial_receipt='{\"decision\":\"refunded\"}',refunded_at=now()")
        with self.guard(timeout=2): pass

    def test_receipt_decision_must_match_terminal_status(self):
        self.sql("INSERT INTO matches(id,status,financial_receipt,settled_at) VALUES('00000000-0000-0000-0000-000000000001','settled','{\"decision\":\"refunded\"}',now())")
        with self.assertRaisesRegex(ReleaseError, 'drain_timeout'):
            with self.guard(timeout=2): pass


class DockerBoundaryTests(unittest.TestCase):
    setUp = ReleaseTests.setUp

    def image(self):
        manifest = self.artifacts[0][0]
        return {'Id': manifest['docker_image_id'], 'Descriptor': {'digest': manifest['docker_image_id']},
            'RepoTags': [manifest['image_reference']], 'RepoDigests': [], 'Config': {
                'Labels': {'org.opencontainers.image.source': SOURCE, 'org.opencontainers.image.revision': manifest['source_revision'], 'io.juegamuchachon.release-scope': 'staging'},
                'Env': ['RELEASE_DISTRIBUTION=none']}}

    def test_poisoned_scope_and_remote_docker_environment_never_reach_compose(self):
        with patch.dict(os.environ, {'APP_IMAGE': 'unapproved', 'COMPOSE_PROJECT_NAME': 'other-project', 'STAGING_DATA_DIR': '/protected', 'DOCKER_HOST': 'tcp://remote:2375', 'DOCKER_CONTEXT': 'production'}):
            backend = DockerBackend(self.profile)
        with patch('deployment.staging.release.checked', return_value=b'') as execute:
            backend.compose(self.artifacts[0][0], 'up', '-d', '--wait', 'app')
        command = execute.call_args.args[0]; environment = execute.call_args.kwargs['env']
        self.assertIn(self.profile.project, command)
        self.assertEqual(environment['APP_IMAGE'], self.artifacts[0][0]['docker_image_id'])
        self.assertEqual(environment['DOCKER_HOST'], 'unix:///var/run/docker.sock')
        self.assertEqual(environment['STAGING_DATA_DIR'], '/var/lib/juegamuchachon/staging')
        self.assertNotIn('COMPOSE_PROJECT_NAME', environment)
        self.assertNotIn('DOCKER_CONTEXT', environment)

    def test_foreign_container_scope_and_wrong_persistent_database_mount_are_rejected(self):
        backend = DockerBackend(self.profile)
        container = {'Config': {'Labels': {'com.docker.compose.project': self.profile.project, 'com.docker.compose.service': 'db'}}, 'State': {'Running': True},
                     'Mounts': [{'Type': 'bind', 'Destination': '/var/lib/postgresql', 'Source': self.profile.data}]}
        with patch.object(backend, 'docker', return_value=json.dumps([container]).encode()):
            self.assertTrue(backend.scoped('db', True)['State']['Running'])
            container['Mounts'][0]['Source'] = '/production'
            with patch.object(backend, 'docker', return_value=json.dumps([container]).encode()):
                with self.assertRaisesRegex(ReleaseError, 'mount_mismatch'): backend.scoped('db', True)
            container['Config']['Labels']['com.docker.compose.project'] = 'other-project'
            with patch.object(backend, 'docker', return_value=json.dumps([container]).encode()):
                with self.assertRaisesRegex(ReleaseError, 'scope_mismatch'): backend.scoped('db')

    def test_loaded_image_source_and_staging_scope_are_checked_before_use(self):
        backend = DockerBackend(self.profile); image = self.image()
        with patch.object(backend, 'inspect', return_value=image):
            backend.verify_image(self.artifacts[0][0])
            image['Config']['Labels']['org.opencontainers.image.revision'] = '0' * 40
            with self.assertRaisesRegex(ReleaseError, 'identity_mismatch'): backend.verify_image(self.artifacts[0][0])

    def test_disk_reserve_and_existing_image_count_refuse_another_candidate(self):
        backend = DockerBackend(self.profile)
        with patch('deployment.staging.release.shutil.disk_usage', return_value=SimpleNamespace(free=1)):
            with self.assertRaisesRegex(ReleaseError, 'space'): backend.capacity(100)
        with patch('deployment.staging.release.shutil.disk_usage', return_value=SimpleNamespace(free=2**32)), patch.object(backend, 'docker', return_value=b'a\nb\nc\nd\n'):
            with self.assertRaisesRegex(ReleaseError, 'cleanup'): backend.capacity(100)

    def test_start_orders_gateway_db_migration_schema_check_then_app_without_full_operator_vm(self):
        backend = DockerBackend(self.profile); calls = []
        snapshot = {'database': 'juegamuchachon_staging', 'role': 'juegamuchachon_staging', 'restricted': True,
                    'versions': ['20261102050000'], 'settings': {'competition': True, 'practice': True}, 'rooms': 0, 'matches': 0, 'participants': 0}
        def execute(command, data=None, **_):
            calls.append(command)
            return ('T17:' + json.dumps(snapshot) + '\n').encode() if 'psql' in command else b''
        with patch('deployment.staging.release.checked', side_effect=execute), patch.object(backend, 'running_app', return_value=False), patch.object(backend, 'scoped', return_value={}):
            backend.start(self.artifacts[0][0])
        selected = [' '.join(call) for call in calls]
        self.assertIn('gateway', selected[1]); self.assertIn('db', selected[2])
        self.assertIn('/app/bin/migrate', selected[3]); self.assertIn('psql', selected[4])
        self.assertTrue(selected[5].endswith('up -d --wait app gateway'))
        self.assertFalse(any('rpc' in call or 'ensure_all_started' in call for call in selected))
        snapshot['versions'] = ['1']
        with patch('deployment.staging.release.checked', side_effect=execute), patch.object(backend, 'running_app', return_value=False), patch.object(backend, 'scoped', return_value={}):
            with self.assertRaisesRegex(ReleaseError, 'snapshot'): backend.start(self.artifacts[0][0])

    def test_health_and_running_source_must_match_the_immutable_selection(self):
        backend = DockerBackend(self.profile); manifest = self.artifacts[0][0]
        with patch.object(backend, 'scoped', return_value={'Config': {'Image': 'other'}}):
            with self.assertRaisesRegex(ReleaseError, 'not_selected'): backend.verify_running(manifest)
        health = {'status': 'ok', 'environment': 'staging', 'revision': manifest['source_revision']}
        with patch.object(backend, 'scoped', return_value={}), patch.object(backend, 'docker', return_value=json.dumps(health).encode()):
            backend.verify_health(manifest)
        health['revision'] = '0' * 40
        with patch.object(backend, 'scoped', return_value={}), patch.object(backend, 'docker', return_value=json.dumps(health).encode()):
            with self.assertRaisesRegex(ReleaseError, 'unhealthy'): backend.verify_health(manifest)

    def test_cleanup_blocks_foreign_running_and_persistent_references_before_exact_removal(self):
        backend = DockerBackend(self.profile); image = self.image(); commands = []
        container = {'Name': '/owned-stopped', 'Config': {'Labels': {'com.docker.compose.project': 'other', 'com.docker.compose.service': 'app'}}, 'State': {'Running': False}, 'Mounts': []}
        def inspect(kind, _): return image if kind == 'image' else container
        def docker(*args, **_): commands.append(args); return b'fixture\n' if args[0] == 'ps' else b''
        with patch.object(backend, 'inspect', side_effect=inspect), patch.object(backend, 'docker', side_effect=docker):
            with self.assertRaisesRegex(ReleaseError, 'referenced'): backend.remove(self.artifacts[0][0])
            self.assertFalse(any('rm' in command for command in commands))
            container['Config']['Labels']['com.docker.compose.project'] = self.profile.project
            container['Mounts'] = [{'Type': 'bind', 'Source': '/protected'}]
            with self.assertRaisesRegex(ReleaseError, 'referenced'): backend.remove(self.artifacts[0][0])
            container['Mounts'] = []; container['State']['Running'] = True
            with self.assertRaisesRegex(ReleaseError, 'referenced'): backend.remove(self.artifacts[0][0])
            container['State']['Running'] = False; commands.clear(); backend.remove(self.artifacts[0][0])
            self.assertEqual(commands[-2:], [('container', 'rm', 'fixture'), ('image', 'rm', self.artifacts[0][0]['image_reference'])])
            image['RepoTags'] = ['other/production:latest']; commands.clear()
            with self.assertRaisesRegex(ReleaseError, 'scope'): backend.remove(self.artifacts[0][0], legacy=False)
            self.assertFalse(commands)

    def test_actual_restore_shell_pins_verified_image_and_ignores_poisoned_caller_scope(self):
        # Execute the actual root/path/permission shell boundary in a disposable
        # networkless existing image. Only inner resolver/Docker calls are stubs;
        # no socket, secret, target directory or newly built image is mounted.
        script = Path('deployment/backup/staging-restore.sh').resolve()
        body = r'''
set -euo pipefail
umask 077
mkdir -p /opt/juegamuchachon/backup /opt/juegamuchachon/staging /etc/juegamuchachon/staging /var/lib/juegamuchachon /tmp/bin
printf 'APP_ENV=staging\n' > /etc/juegamuchachon/staging/app.env
a=sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
b=sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
c=sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc
printf '%s\n' "$a" > /tmp/current
cat > /tmp/bin/python3 <<'SHELL'
#!/bin/bash
set -euo pipefail
[[ $1 == /opt/juegamuchachon/staging/release.py && $2 == image ]]
if [[ $# == 2 ]]; then cat /tmp/current
elif [[ -e /tmp/forward-only && $3 == sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa ]]; then exit 8
elif [[ $3 == sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa || $3 == sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb ]]; then printf '%s\n' "$3"
else exit 7
fi
SHELL
cat > /tmp/bin/docker <<'SHELL'
#!/bin/bash
printf '%s|%s|%s|%s\n' "$APP_IMAGE" "$DOCKER_HOST" "${DOCKER_CONTEXT-unset}" "$*" >> /tmp/engine.log
SHELL
chmod 700 /tmp/bin/python3 /tmp/bin/docker
export PATH=/tmp/bin:$PATH APP_IMAGE=other/production:bad DOCKER_HOST=tcp://remote:2375 DOCKER_CONTEXT=production COMPOSE_PROJECT_NAME=other COMPOSE_FILE=/protected/production.yml
bash /opt/juegamuchachon/backup/staging-restore.sh prepare
printf '%s\n' "$b" > /tmp/current
bash /opt/juegamuchachon/backup/staging-restore.sh start
printf 'APP_IMAGE=%s\n' "$c" > /var/lib/juegamuchachon/staging-restore/selection.env
if bash /opt/juegamuchachon/backup/staging-restore.sh start; then exit 99; fi
printf 'APP_IMAGE=%s\n' "$a" > /var/lib/juegamuchachon/staging-restore/selection.env
touch /tmp/forward-only
if bash /opt/juegamuchachon/backup/staging-restore.sh start; then exit 98; fi
bash /opt/juegamuchachon/backup/staging-restore.sh stop
bash /opt/juegamuchachon/backup/staging-restore.sh status
bash /opt/juegamuchachon/backup/staging-restore.sh remove
cat /tmp/engine.log
'''
        output = subprocess.check_output(['docker', 'run', '--rm', '--pull=never', '--network', 'none', '--read-only', '--memory=128m', '--cpus=0.5',
            '--tmpfs', '/opt/juegamuchachon:mode=700', '--tmpfs', '/etc/juegamuchachon:mode=700',
            '--tmpfs', '/var/lib/juegamuchachon:mode=700', '--tmpfs', '/tmp:mode=1777,exec',
            '--mount', f'type=bind,src={script},dst=/opt/juegamuchachon/backup/staging-restore.sh,readonly',
            '--entrypoint', 'bash', PG, '-c', body], stderr=subprocess.DEVNULL, timeout=30).decode().splitlines()
        self.assertEqual(len(output), 6)
        for line in output:
            identity, host, context, command = line.split('|', 3)
            self.assertEqual(identity, 'sha256:' + 'a' * 64)
            self.assertEqual(host, 'unix:///var/run/docker.sock'); self.assertEqual(context, 'unset')
            self.assertIn('-p juegamuchachon-staging-restore', command)
            self.assertNotIn('release.env', command); self.assertNotIn('/protected', command)


if __name__ == '__main__': unittest.main()
