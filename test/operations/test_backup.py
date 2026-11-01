"""Real PostgreSQL backup/restore tests; only filesystem/process failure edges are injected."""
import concurrent.futures
from contextlib import redirect_stdout, redirect_stderr
import fcntl
import hashlib
import io
import sys
import signal
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
import time
import unittest
from unittest.mock import patch
import zipfile

from deployment.backup.backup import BackupError, DockerDatabase, Profile, run_backup, restore_archive, main

IMAGE = 'postgres:18.6-alpine@sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5'


def command(*args, data=None):
    return subprocess.run(args, input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True).stdout


class BackupTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.prefix = f'juegamuchachon-backup-test-{os.getpid()}'
        cls.containers = []
        cls.networks = []
        try:
            for suffix in ('source', 'restore'):
                name = cls.prefix + '-' + suffix
                network = name + '_database'
                cls.networks.append(network)
                command('docker', 'network', 'create', '--internal', network)
                cls.containers.append(name)
                command('docker', 'run', '-d', '--name', name, '--network', network,
                        '--label', 'com.docker.compose.project=' + name,
                        '--label', 'com.docker.compose.service=db', '--memory=384m', '--cpus=0.5',
                        '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', IMAGE)
                for _ in range(60):
                    if b'PostgreSQL init process complete' in command('docker', 'logs', name) and subprocess.run(['docker', 'exec', name, 'pg_isready', '-U', 'postgres'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
                        break
                    time.sleep(.25)
                command('docker', 'exec', '-i', name, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1',
                        data=b'CREATE ROLE juegamuchachon_staging LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION; CREATE DATABASE juegamuchachon_staging OWNER juegamuchachon_staging;')
            command('docker', 'exec', cls.containers[0], 'psql', '-U', 'postgres', '-d', 'juegamuchachon_staging', '-c', 'CREATE EXTENSION pgcrypto;')
            command('docker', 'exec', cls.containers[0], 'psql', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging', '-c',
                    'CREATE TABLE ledger_probe(id bigint PRIMARY KEY, amount bigint NOT NULL); INSERT INTO ledger_probe VALUES(1, 1234567890123456);')
        except BaseException:
            cls.tearDownClass()
            raise

    @classmethod
    def tearDownClass(cls):
        for name in cls.containers:
            subprocess.run(['docker', 'rm', '-fv', name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for network in cls.networks:
            subprocess.run(['docker', 'network', 'rm', network], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        directory = Path(self.temp.name)
        directory.chmod(0o700)
        source = json.loads(command('docker', 'inspect', self.containers[0]))[0]
        data = next(m['Source'] for m in source['Mounts'] if m['Destination'] == '/var/lib/postgresql')
        self.profile = Profile('staging', self.containers[0], directory, data, self.containers[0], max_bytes=1024 * 1024, reserve_bytes=0)
        self.database = DockerDatabase(self.profile)

    def latest(self):
        return (self.profile.directory / 'latest.backup').read_bytes()

    def good(self):
        run_backup(self.profile, self.database)
        return self.latest()

    def assert_preserved(self, before):
        self.assertEqual(self.latest(), before)
        self.assertFalse((self.profile.directory / '.candidate').exists())
        status = json.loads((self.profile.directory / 'status.json').read_text())
        self.assertEqual(status['result'], 'failed')
        self.assertIsNotNone(status['last_success'])

    def test_operator_status_reports_last_success_without_database_output(self):
        self.good()
        output = io.StringIO()
        with patch('sys.argv', ['backup.py', '--environment', 'staging', '--status']), patch('deployment.backup.backup.profile', return_value=self.profile), redirect_stdout(output):
            self.assertEqual(main(), 0)
        signal.alarm(0)
        status = json.loads(output.getvalue())
        self.assertEqual(status['result'], 'ok')
        self.assertIn('attempt_at', status)
        self.assertIn('at', status['last_success'])

    def test_restore_rejects_production_selection_before_any_database_access(self):
        with patch('sys.argv', ['backup.py', '--environment', 'production', '--restore-staging']), patch('deployment.backup.backup.checked') as database, redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit) as error:
                main()
        self.assertEqual(error.exception.code, 2)
        database.assert_not_called()

    def test_restore_cannot_race_a_replacement_of_the_retained_archive(self):
        self.good()
        with (self.profile.directory / '.lock').open('rb') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaisesRegex(BackupError, 'overlap'):
                restore_archive(self.profile.directory / 'latest.backup', self.database, self.profile)

    def test_streaming_read_has_a_wall_clock_bound(self):
        original = subprocess.Popen
        def hung(*args, **kwargs):
            return original([sys.executable, '-c', 'import time; time.sleep(2)'], **kwargs)
        self.database.stream_timeout = .15
        started = time.monotonic()
        with patch('deployment.backup.backup.subprocess.Popen', side_effect=hung):
            with self.assertRaisesRegex(BackupError, 'timeout'):
                self.database.dump_into(io.BytesIO())
        self.assertLess(time.monotonic() - started, 1)

    def test_streaming_write_has_a_wall_clock_bound(self):
        original = subprocess.Popen
        def hung(*args, **kwargs):
            return original([sys.executable, '-c', 'import time; time.sleep(2)'], **kwargs)
        self.database.stream_timeout = .15
        started = time.monotonic()
        with patch('deployment.backup.backup.subprocess.Popen', side_effect=hung):
            with self.assertRaises(BackupError):
                self.database.validate_dump(io.BytesIO(b'x' * 1024 * 1024))
        self.assertLess(time.monotonic() - started, 1)

    def test_full_compressed_dump_restore_preserves_exact_data_roles_and_extension(self):
        self.good()
        info = json.loads(command('docker', 'inspect', self.containers[1]))[0]
        data = next(m['Source'] for m in info['Mounts'] if m['Destination'] == '/var/lib/postgresql')
        target = Profile('staging', self.containers[1], self.profile.directory, data, self.containers[1])
        restore_archive(self.profile.directory / 'latest.backup', DockerDatabase(target), self.profile)
        value = command('docker', 'exec', self.containers[1], 'psql', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging', '-Atc', 'SELECT amount FROM ledger_probe WHERE id=1').strip()
        self.assertEqual(value, b'1234567890123456')
        self.assertEqual(self.database.metadata(), DockerDatabase(target).metadata())
        self.assertEqual((self.profile.directory / 'latest.backup').stat().st_mode & 0o777, 0o600)

    def test_generation_failure_preserves_previous_good_copy(self):
        before = self.good()
        with patch.object(self.database, 'dump_into', side_effect=BackupError('generation')):
            with self.assertRaises(BackupError):
                run_backup(self.profile, self.database)
        self.assert_preserved(before)

    def test_validation_failure_preserves_previous_good_copy(self):
        before = self.good()
        with patch.object(self.database, 'validate_dump', side_effect=BackupError('validation')):
            with self.assertRaises(BackupError):
                run_backup(self.profile, self.database)
        self.assert_preserved(before)

    def test_space_failure_preserves_previous_good_copy(self):
        before = self.good()
        with patch('deployment.backup.backup.shutil.disk_usage', return_value=(0, 0, 0)):
            with self.assertRaises(BackupError):
                run_backup(self.profile, self.database)
        self.assert_preserved(before)

    def test_atomic_rename_failure_preserves_previous_good_copy(self):
        before = self.good()
        original = os.replace
        def fail_candidate(src, dst):
            if Path(src).name == '.candidate':
                raise OSError('injected rename failure')
            return original(src, dst)
        with patch('deployment.backup.backup.os.replace', side_effect=fail_candidate):
            with self.assertRaises(BackupError):
                run_backup(self.profile, self.database)
        self.assert_preserved(before)

    def test_candidate_limit_bounds_old_plus_candidate_and_preserves_good_copy(self):
        before = self.good()
        limited = Profile('staging', self.profile.container, self.profile.directory, self.profile.data_directory, self.containers[0], max_bytes=len(before) + 20, reserve_bytes=0)
        original = self.database.dump_into
        def excessive(destination):
            original(destination)
            destination.write(os.urandom(len(before) * 2))
        with patch.object(self.database, 'dump_into', side_effect=excessive):
            with self.assertRaises(BackupError):
                run_backup(limited, self.database)
        self.assert_preserved(before)

    def test_kernel_lock_prevents_overlapping_jobs(self):
        self.good()
        entered, release = threading.Event(), threading.Event()
        original = self.database.dump_into
        def held(destination):
            entered.set()
            if not release.wait(5):
                raise BackupError('barrier_timeout')
            return original(destination)
        with patch.object(self.database, 'dump_into', side_effect=held):
            with concurrent.futures.ThreadPoolExecutor() as pool:
                first = pool.submit(run_backup, self.profile, self.database)
                self.assertTrue(entered.wait(5))
                try:
                    with self.assertRaisesRegex(BackupError, 'overlap'):
                        run_backup(self.profile, self.database)
                finally:
                    release.set()
                first.result(10)
        self.assertEqual(json.loads((self.profile.directory / 'status.json').read_text())['result'], 'ok')

    def test_replacement_exposes_only_complete_archives_and_keeps_one_copy(self):
        before = self.good()
        stop = threading.Event()
        seen = []
        def read_repeatedly():
            while not stop.is_set():
                with zipfile.ZipFile(self.profile.directory / 'latest.backup') as archive:
                    self.assertIsNone(archive.testzip())
                    seen.append(json.loads(archive.read('manifest.json'))['dump_sha256'])
        with concurrent.futures.ThreadPoolExecutor() as pool:
            reader = pool.submit(read_repeatedly)
            try:
                command('docker', 'exec', self.containers[0], 'psql', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging', '-c', 'INSERT INTO ledger_probe VALUES(2,999) ON CONFLICT(id) DO NOTHING')
                run_backup(self.profile, self.database)
            finally:
                stop.set()
            reader.result(5)
        self.assertTrue(seen)
        self.assertNotEqual(before, self.latest())
        self.assertEqual(sorted(p.name for p in self.profile.directory.iterdir()), ['.lock', 'latest.backup', 'status.json'])
        with zipfile.ZipFile(self.profile.directory / 'latest.backup') as archive:
            dump = archive.read('database.dump')
            self.assertEqual(hashlib.sha256(dump).hexdigest(), json.loads(archive.read('manifest.json'))['dump_sha256'])


if __name__ == '__main__':
    unittest.main()
