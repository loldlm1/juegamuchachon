#!/usr/bin/env python3
"""One bounded, private, compressed local database copy. No history or cloud transport."""
import argparse
from dataclasses import dataclass
from datetime import datetime, timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shutil
import signal
import stat
import subprocess
import sys
import threading
import zipfile


class BackupError(Exception):
    """A deliberately non-sensitive operator failure code."""


@dataclass(frozen=True)
class Profile:
    environment: str
    container: str
    directory: Path
    data_directory: str
    project: str
    max_bytes: int = 256 * 1024 * 1024
    reserve_bytes: int = 256 * 1024 * 1024

    @property
    def database(self):
        return 'juegamuchachon_' + self.environment


def profile(environment, restore=False):
    suffix = '-restore' if restore else ''
    project = 'juegamuchachon-' + environment + suffix
    return Profile(environment, project + '-db-1',
                   Path('/var/lib/juegamuchachon') / environment / 'backups',
                   '/var/lib/juegamuchachon/' + environment + suffix + '/postgres', project)


def utc_now():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


def checked(command, data=None):
    try:
        return subprocess.run(command, input=data, stdout=subprocess.PIPE,
                              stderr=subprocess.DEVNULL, check=True, timeout=300).stdout
    except (OSError, subprocess.SubprocessError) as error:
        raise BackupError('database_command_failed') from error


def kill_process_group(process):
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass


class ProcessDeadline:
    """Bounds blocking pipe reads/writes as well as child wait, without buffering the dump."""
    def __init__(self, process, seconds):
        self.expired = False
        self.process = process
        self.timer = threading.Timer(seconds, self.expire)
        self.timer.daemon = True
        self.timer.start()

    def expire(self):
        self.expired = True
        kill_process_group(self.process)

    def close(self):
        self.timer.cancel()
        self.timer.join()


class DockerDatabase:
    def __init__(self, selected):
        self.profile = selected
        self.stream_timeout = 300

    def check(self):
        p = self.profile
        info = json.loads(checked(['docker', 'inspect', p.container]))[0]
        labels = info['Config']['Labels'] or {}
        mounts = [m for m in info['Mounts'] if m['Destination'] == '/var/lib/postgresql']
        if (labels.get('com.docker.compose.project') != p.project or
                labels.get('com.docker.compose.service') != 'db' or
                not info['State']['Running'] or info['HostConfig']['PortBindings'] or
                len(mounts) != 1 or mounts[0]['Source'] != p.data_directory):
            raise BackupError('database_scope_mismatch')
        networks = info['NetworkSettings']['Networks']
        if set(networks) != {p.project + '_database'}:
            raise BackupError('database_network_mismatch')
        network = json.loads(checked(['docker', 'network', 'inspect', p.project + '_database']))[0]
        if not network['Internal']:
            raise BackupError('database_network_not_internal')
        backup = p.directory.resolve()
        data = Path(p.data_directory).resolve()
        if backup == data or backup.is_relative_to(data) or data.is_relative_to(backup):
            raise BackupError('backup_inside_database_storage')

    def sql(self, sql, superuser=False):
        return checked(['docker', 'exec', '-i', '-e', 'PGOPTIONS=-c statement_timeout=240000 -c lock_timeout=10000', self.profile.container, 'psql', '-X',
                        '-U', 'postgres' if superuser else self.profile.database,
                        '-d', self.profile.database, '-At', '-v', 'ON_ERROR_STOP=1'], sql.encode())

    def metadata(self):
        value = json.loads(self.sql("""
SELECT json_build_object('database', current_database(), 'owner', pg_get_userbyid(d.datdba),
 'encoding', pg_encoding_to_char(d.encoding), 'collate', d.datcollate, 'ctype', d.datctype,
 'role', json_build_object('name', r.rolname, 'login', r.rolcanlogin,
   'superuser', r.rolsuper, 'createdb', r.rolcreatedb, 'createrole', r.rolcreaterole,
   'replication', r.rolreplication, 'bypassrls', r.rolbypassrls),
 'extensions', (SELECT json_agg(x ORDER BY x.name) FROM
   (SELECT extname AS name, extversion AS version FROM pg_extension) x))
FROM pg_database d JOIN pg_roles r ON r.rolname = current_user
WHERE d.datname = current_database();
"""))
        role = value['role']
        if (value['database'] != self.profile.database or value['owner'] != self.profile.database or
                role['name'] != self.profile.database or not role['login'] or
                any(role[k] for k in ('superuser', 'createdb', 'createrole', 'replication', 'bypassrls'))):
            raise BackupError('role_scope_mismatch')
        return value

    def dump_into(self, destination):
        command = ['docker', 'exec', '-e', 'PGOPTIONS=-c statement_timeout=240000 -c lock_timeout=10000', self.profile.container, 'pg_dump', '-U', self.profile.database,
                   '-d', self.profile.database, '--format=custom', '--compress=gzip:6']
        process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, start_new_session=True)
        deadline = ProcessDeadline(process, self.stream_timeout)
        try:
            while block := process.stdout.read(64 * 1024):
                destination.write(block)
            result = process.wait(timeout=self.stream_timeout)
            if deadline.expired:
                raise BackupError('stream_timeout')
            if result:
                raise BackupError('generation_failed')
        finally:
            deadline.close()
            process.stdout.close()
            if process.poll() is None:
                kill_process_group(process)
                process.wait()

    def feed_dump(self, stream, arguments):
        process = subprocess.Popen(['docker', 'exec', '-i', '-e', 'PGOPTIONS=-c statement_timeout=240000 -c lock_timeout=10000', self.profile.container, 'pg_restore'] + arguments,
                                   stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        deadline = ProcessDeadline(process, self.stream_timeout)
        try:
            while block := stream.read(64 * 1024):
                process.stdin.write(block)
            process.stdin.close()
            result = process.wait(timeout=self.stream_timeout)
            if deadline.expired:
                raise BackupError('stream_timeout')
            if result:
                raise BackupError('archive_validation_or_restore_failed')
        except (OSError, subprocess.SubprocessError) as error:
            raise BackupError('stream_timeout' if deadline.expired else 'archive_validation_or_restore_failed') from error
        finally:
            deadline.close()
            if process.poll() is None:
                kill_process_group(process)
                process.wait()
            try:
                process.stdin.close()
            except OSError:
                pass

    def validate_dump(self, stream):
        # Parse/decompress the entire archive, not merely its table of contents.
        self.feed_dump(stream, ['--file=/dev/null'])

    def restore_dump(self, stream):
        self.feed_dump(stream, ['--username=postgres', '--dbname=' + self.profile.database,
                                '--single-transaction', '--exit-on-error'])


class BoundedFile:
    def __init__(self, stream, limit):
        self.stream, self.limit = stream, limit

    def write(self, block):
        if self.stream.tell() + len(block) > self.limit:
            raise BackupError('candidate_size_limit')
        return self.stream.write(block)

    def __getattr__(self, name):
        return getattr(self.stream, name)


class HashedWriter:
    def __init__(self, stream):
        self.stream, self.hash, self.size = stream, hashlib.sha256(), 0

    def write(self, block):
        self.stream.write(block)
        self.hash.update(block)
        self.size += len(block)


def private_regular(path):
    entry = path.lstat()
    if not stat.S_ISREG(entry.st_mode) or entry.st_uid != os.geteuid() or entry.st_mode & 0o077:
        raise BackupError('unsafe_file_permissions')
    return entry


def sync_directory(directory):
    descriptor = os.open(directory, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(descriptor)
    finally:
        os.close(descriptor)


def write_status(directory, result, last_success, reason=None):
    temporary = directory / '.status-candidate'
    if temporary.exists() or temporary.is_symlink():
        private_regular(temporary)
        temporary.unlink()
    descriptor = os.open(temporary, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(descriptor, 'w') as stream:
        json.dump({'attempt_at': utc_now(), 'result': result, 'reason': reason,
                   'last_success': last_success}, stream)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, directory / 'status.json')
    sync_directory(directory)


def validate_archive(path, database, selected):
    private_regular(path)
    if path.stat().st_size > selected.max_bytes:
        raise BackupError('archive_size_limit')
    with zipfile.ZipFile(path) as archive:
        if sorted(archive.namelist()) != ['database.dump', 'manifest.json']:
            raise BackupError('archive_members_invalid')
        if any(m.compress_type != zipfile.ZIP_STORED or m.file_size > selected.max_bytes for m in archive.infolist()):
            raise BackupError('archive_members_invalid')
        if archive.getinfo('manifest.json').file_size > 16384:
            raise BackupError('manifest_invalid')
        manifest = json.loads(archive.read('manifest.json'))
        if (manifest['version'] != 1 or manifest['environment'] != selected.environment or
                manifest['metadata']['database'] != selected.database):
            raise BackupError('archive_scope_mismatch')
        digest, size = hashlib.sha256(), 0
        with archive.open('database.dump') as stream:
            while block := stream.read(64 * 1024):
                digest.update(block)
                size += len(block)
        if digest.hexdigest() != manifest['dump_sha256'] or size != manifest['dump_size']:
            raise BackupError('archive_checksum_mismatch')
        with archive.open('database.dump') as stream:
            database.validate_dump(stream)
        return manifest


def run_backup(selected, database=None):
    directory = selected.directory
    if directory.resolve() != directory.absolute() or directory.is_symlink():
        raise BackupError('unsafe_backup_directory')
    entry = directory.stat()
    if not stat.S_ISDIR(entry.st_mode) or entry.st_uid != os.geteuid() or entry.st_mode & 0o077:
        raise BackupError('unsafe_backup_directory')
    descriptor = os.open(directory / '.lock', os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    with os.fdopen(descriptor, 'r+') as lock:
        private_regular(directory / '.lock')
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise BackupError('overlap') from error
        latest, candidate, status = directory / 'latest.backup', directory / '.candidate', directory / 'status.json'
        previous = None
        if status.exists() or status.is_symlink():
            private_regular(status)
            previous = json.loads(status.read_text())['last_success']
        committed = False
        try:
            write_status(directory, 'running', previous)
            if candidate.exists() or candidate.is_symlink():
                private_regular(candidate)
                candidate.unlink()
            if latest.exists() or latest.is_symlink():
                old = private_regular(latest)
                if old.st_dev != entry.st_dev or old.st_size > selected.max_bytes:
                    raise BackupError('retained_copy_exceeds_budget')
            if shutil.disk_usage(directory)[2] < selected.max_bytes + selected.reserve_bytes:
                raise BackupError('insufficient_space')
            database = database or DockerDatabase(selected)
            database.check()
            metadata = database.metadata()
            descriptor = os.open(candidate, os.O_RDWR | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
            with os.fdopen(descriptor, 'w+b') as stream:
                with zipfile.ZipFile(BoundedFile(stream, selected.max_bytes), 'w', compression=zipfile.ZIP_STORED) as archive:
                    with archive.open('database.dump', 'w', force_zip64=True) as member:
                        writer = HashedWriter(member)
                        database.dump_into(writer)
                    manifest = {'version': 1, 'environment': selected.environment, 'created_at': utc_now(),
                                'metadata': metadata, 'dump_sha256': writer.hash.hexdigest(), 'dump_size': writer.size}
                    archive.writestr('manifest.json', json.dumps(manifest, sort_keys=True))
                stream.flush()
                os.fsync(stream.fileno())
            validate_archive(candidate, database, selected)
            if candidate.stat().st_dev != entry.st_dev:
                raise BackupError('candidate_filesystem_mismatch')
            sync_directory(directory)
            os.replace(candidate, latest)
            committed = True
            sync_directory(directory)
            success = {'at': manifest['created_at'], 'dump_sha256': manifest['dump_sha256'], 'bytes': latest.stat().st_size}
            write_status(directory, 'ok', success)
            return success
        except Exception as error:
            reason = str(error) if isinstance(error, BackupError) else 'backup_io_or_database_failure'
            if candidate.exists() and not candidate.is_symlink():
                candidate.unlink()
            # A post-rename fsync/status failure cannot undo the already valid replacement.
            write_status(directory, 'durability_unknown' if committed else 'failed', previous, reason)
            raise BackupError(reason) from error


def restore_archive(path, target, selected):
    # Hold the retained archive stable through both validation and consumption.
    private_regular(selected.directory / '.lock')
    descriptor = os.open(selected.directory / '.lock', os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(descriptor, 'r') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_SH | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise BackupError('overlap') from error
        return _restore_archive(path, target, selected)


def _restore_archive(path, target, selected):
    target.check()
    if target.profile.container == selected.container or target.profile.project == selected.project:
        raise BackupError('restore_target_not_isolated')
    manifest = validate_archive(path, target, selected)
    before = target.metadata()
    expected = manifest['metadata']
    if any(before[key] != expected[key] for key in ('database', 'owner', 'encoding', 'collate', 'ctype', 'role')):
        raise BackupError('restore_role_or_locale_mismatch')
    if target.sql("SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','S','v','m','f');").strip() != b'0':
        raise BackupError('restore_target_not_empty')
    with zipfile.ZipFile(path) as archive, archive.open('database.dump') as stream:
        target.restore_dump(stream)
    if target.metadata() != expected:
        raise BackupError('restored_metadata_mismatch')
    return {'result': 'restored', 'backup_at': manifest['created_at'], 'dump_sha256': manifest['dump_sha256']}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--environment', required=True, choices=('staging', 'production'))
    parser.add_argument('--restore-staging', action='store_true')
    parser.add_argument('--status', action='store_true')
    arguments = parser.parse_args()
    if arguments.restore_staging and arguments.environment != 'staging':
        parser.error('The prepared restore drill supports staging only.')
    for number in (signal.SIGTERM, signal.SIGINT):
        signal.signal(number, lambda _number, _frame: (_ for _ in ()).throw(BackupError('interrupted')))
    signal.signal(signal.SIGALRM, lambda _number, _frame: (_ for _ in ()).throw(BackupError("job_timeout")))
    signal.alarm(840)
    selected = profile(arguments.environment)
    try:
        if arguments.status:
            private_regular(selected.directory / 'status.json')
            result = json.loads((selected.directory / 'status.json').read_text())
        elif arguments.restore_staging:
            result = restore_archive(selected.directory / 'latest.backup', DockerDatabase(profile('staging', restore=True)), selected)
        else:
            result = run_backup(selected)
        print(json.dumps(result, sort_keys=True))
    except Exception as error:
        reason = str(error) if isinstance(error, BackupError) else 'backup_operation_failed'
        print(json.dumps({'result': 'failed', 'reason': reason, 'at': utc_now()}), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
