#!/usr/bin/env python3
"""Staging-only immutable selection and bounded retention. Never reverses database data."""
import argparse
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
import fcntl
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import selectors
import shutil
import signal
import stat
import subprocess
import sys
import tarfile
import time

SOURCE = 'https://github.com/loldlm1/juegamuchachon'
MAX_ARCHIVE = 128 * 1024 * 1024
MAX_EXPANDED = 512 * 1024 * 1024
RESERVE = 512 * 1024 * 1024
SHA = re.compile(r'[0-9a-f]{64}\Z')
REV = re.compile(r'[0-9a-f]{40}\Z')
DIGEST = re.compile(r'sha256:[0-9a-f]{64}\Z')
MIGRATION = re.compile(r'[0-9]{14}_[a-z0-9_]+\.exs\Z')
CHECKS = {'https', 'access', 'accounts_mfa', 'financial_replay', 'compatibility'}

# Format two permits this one reviewed forward-only expansion. The source hash
# is bound before admission; it is never a general migration-mismatch override.
PENDING_OWNER_EXPANSION = {
    'kind': 'pending_owner_declarations_v1',
    'base_schema_sha256': 'd6e365b1572b7f70515bc05023b2f3b0754304752331040ad2bf97ec7519eefd',
    'migration': '20261102060000_allow_pending_owner_declarations.exs',
    'migration_sha256': 'e38688e2df8c86f403d35af56fa0e2b67ef5f914de79224c9da08c1ffc31ee06',
}


# Spec27 changes mailbox-proof policy, consent and saved payout contracts. The
# three exact historical artifacts may remain recorded but can never execute
# once this contract is installed. The baseline is not lowered to their fork.
SPEC27_FORWARD = {
    'kind': 'spec27_accounts_and_payouts_forward_v1',
    'security_floor_revision': 'b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c',
    'base_schema_sha256': '371707b07d6370f55617e813cbafbe4ba50c1027e3e3920b993b153f42c4d466',
    'schema_sha256': '86396dfb1088d0e02bcbf79298d6f8393990851b8b57a70a68b488f26f77fda0',
    'predecessor_revision': '1c2fb9cb1205faafeb9d2952ce34906c2ff7228d',
    'additions': {
        '20261102110000_add_public_usernames.exs': '4b61aae7789c10a0aac7a68fc84e1e63ed306f114d2eda6819d4fb29fa6dbf6c',
        '20261102120000_accept_terms_without_adult_declaration.exs': '0e12926b4b5f1374968c7175818ee6319809be31ca75123b693f0fd9f69d49b5',
        '20261102163000_add_authoritative_match_finish.exs': '10e4ee644d0decaa3d49286e1f2c4febbe227466355627c9d55f4c7e5943c8b6',
        '20261102220000_add_explicit_email_proof.exs': '697b5e65a9c0d53ec415baa210743ab30270b7dc673b49ac1230d1bbc9030b16',
        '20261103000000_add_account_mail_budgets.exs': '6801ad76ab5aa5389c1fc1e9bb44f320b0f990c5a406285207a59d4262d7e053',
    },
    'history': [
        {'source_revision': '1c2fb9cb1205faafeb9d2952ce34906c2ff7228d',
         'docker_image_id': 'sha256:4b750923ca0ed9570adde4adec5bdb0753539af4fca37b5b1801d34c911fe3bc',
         'image_config_digest': 'sha256:f3cf960d9c058fd361e76a9b0c248d047df21880be7a31916ba99d0479f55819',
         'schema_sha256': '371707b07d6370f55617e813cbafbe4ba50c1027e3e3920b993b153f42c4d466'},
        {'source_revision': 'ca74d411f8d16f14b8cced8a780350c39f7686b9',
         'docker_image_id': 'sha256:c0c52e99f8cb212082494f6c1ac89061d4c63a878ff9547c1aa39a7a09065c2e',
         'image_config_digest': 'sha256:696fb4c992793b542bd26dd41dba21e15974edb6a0739a62a6a4fdad77c6a6d4',
         'schema_sha256': 'd6e365b1572b7f70515bc05023b2f3b0754304752331040ad2bf97ec7519eefd'},
        {'source_revision': '22ad261a26278c2bc9e6b61342f44bb70c55a4b6',
         'docker_image_id': 'sha256:e7c8a4856ca3a6e1cf41b33a12d5726a9dc0f8e16ee6d6a802a1d458e28a5e09',
         'image_config_digest': 'sha256:b73a5579674956a07d416c3d22c0afb57f514806426698686b93a541104dced6',
         'schema_sha256': 'd6e365b1572b7f70515bc05023b2f3b0754304752331040ad2bf97ec7519eefd'},
    ],
}
FORWARD_CHECKS = {'old_auth_mfa', 'migration_data', 'new_auth_mfa', 'financial_replay', 'restart', 'old_execution_denied'}


# Snake readers/settings are an exact forward expansion of the accepted final
# spec27 artifact. Older code cannot execute after this contract is installed.
SPEC46_FORWARD = {
    'kind': 'spec46_snake_forward_v1',
    'security_floor_revision': 'fca48744c6aab723843178d94300b40856eb6285',
    'base_schema_sha256': SPEC27_FORWARD['schema_sha256'],
    'schema_sha256': '6cf2b755ecbc72655569fbe47be6732c1db2eae6a03510293fbe3412c12a2a0d',
    'predecessor_revision': '59023d521c9e7320362565dcd49b3bac8c5878c5',
    'additions': {
        '20261103010000_add_snake_candidate_identity.exs': '27ebcf05fa922727fcf2e827a9388c397ca6a53490233b2c341f879b125bedc9',
        '20261103020000_allow_adaptive_snake_offers.exs': '10ee01a983debd9097ee18f22ed795f625d29964343c1140293c361ffc2c7eb7',
        '20261103030000_allow_snake_comeback_offers.exs': 'aad6e63a7f946450e0386529e1cf27197406e18f02269b875cc8e29c11ec33ff',
        '20261103040000_scope_game_settings.exs': '0de53f6d62093b62128463fa749b69d4782eeea53c6ff01af8e03250eb9bb1f3',
        '20261103050000_allow_snake_contact_offers.exs': '3ac5e95f855a9ba64a9f49276045659bbd91d3eb7057a451eaa48bdd44acc6f0',
    },
    'history': [*SPEC27_FORWARD['history'], {
        'source_revision': '59023d521c9e7320362565dcd49b3bac8c5878c5',
        'docker_image_id': 'sha256:5d71747d97d2b1da9655fff9c07d4a4ef55faa334b196835bb9711893d614e67',
        'image_config_digest': 'sha256:ef0734ad5e293f6587863ded5b0ee8e86f0c5f7dc51e81b2a37023081329325b',
        'schema_sha256': '86396dfb1088d0e02bcbf79298d6f8393990851b8b57a70a68b488f26f77fda0',
        'archive_sha256': '92c4fd25ee5e234481a04108698a3babeca9e69c3fbb565c9fb7a2546171ce2a',
        'archive_bytes': 46989225,
    }],
}


# The combined administrator amendment is a separate exact reviewed family.
# Original Snake-only and spec27 contracts retain their immutable identities.
SPEC46_ADMIN_FORWARD = {
    **SPEC46_FORWARD,
    'kind': 'spec46_snake_admin_forward_v1',
    'schema_sha256': '448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1',
    'additions': {
        **SPEC46_FORWARD['additions'],
        '20261104010000_allow_multiple_administrators.exs': '6880223cdb7cd9a2f604b348c9c254c44bea5aa441f49b9ef2b9e4e5732b13a6',
    },
}


# Steering0.2 is a distinct exact current28 -> new29 family. Earlier families
# remain immutable; all pinned predecessors are retained metadata only.
SPEC46_STEERING_FORWARD = {
    'kind': 'spec46_snake_steering_forward_v1',
    'security_floor_revision': SPEC46_FORWARD['security_floor_revision'],
    'base_schema_sha256': SPEC46_ADMIN_FORWARD['schema_sha256'],
    'schema_sha256': '95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e',
    'predecessor_revision': '7a9642fd0caa9e2b5b0253f0f916e2641621b55a',
    'additions': {
        '20261104020000_allow_snake_steering_offers.exs': '7f0f83ddc316261cd9981351ab7b9a788fbf26a832ad5e250ca3ad8e8aa84b66',
    },
    'history': [*SPEC46_ADMIN_FORWARD['history'], {
        'source_revision': '7a9642fd0caa9e2b5b0253f0f916e2641621b55a',
        'docker_image_id': 'sha256:c954eb1b860194b36aa81c00194b1f7e4cedf3b23eef15ccca73d46e231c5ec1',
        'image_config_digest': 'sha256:1fa5611e0aec404b1557ca246f045761b4b397bac9d398b163479e7a948d0471',
        'schema_sha256': '448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1',
        'archive_sha256': 'd828444a6cce43a756db8ca7b5d350d184c411b30d9c61de32e4eb23fae175e4',
        'archive_bytes': 47121284,
    }],
}


# The platform room handoff repair changes no game contract or schema byte.
# Retained predecessors remain metadata; only a newly reviewed artifact runs.
SPEC61_ROOM_HANDOFF_FORWARD = {
    'kind': 'spec61_room_handoff_forward_v1',
    'security_floor_revision': SPEC46_FORWARD['security_floor_revision'],
    'base_schema_sha256': SPEC46_STEERING_FORWARD['schema_sha256'],
    'schema_sha256': SPEC46_STEERING_FORWARD['schema_sha256'],
    'predecessor_revision': '902b5e03727bb0234175dc70b6aa96349161af81',
    'additions': {},
    'history': [*SPEC46_STEERING_FORWARD['history'], {
        'source_revision': '902b5e03727bb0234175dc70b6aa96349161af81',
        'docker_image_id': 'sha256:4f0be6277e4f906f8188ffb09d0eb371fd75911b2ff710995d12f311ad0c7705',
        'image_config_digest': 'sha256:2eea6ff7eb6d6169a9858ef436b7f17a44e4da28a527f5f967f70c0f97d87f89',
        'schema_sha256': '95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e',
        'archive_sha256': 'dbe238f445071f8d3647e2b3ab43fb6cd7fe967613f378029d8332d87e8ae17a',
        'archive_bytes': 47180175,
    }],
}


# The game transport mitigation preserves every schema and saved game byte.
# Only a newly reviewed artifact may execute; all seven predecessors are history.
SPEC63_GAME_TRANSPORT_FORWARD = {
    'kind': 'spec63_game_transport_forward_v1',
    'security_floor_revision': SPEC46_FORWARD['security_floor_revision'],
    'base_schema_sha256': SPEC61_ROOM_HANDOFF_FORWARD['schema_sha256'],
    'schema_sha256': SPEC61_ROOM_HANDOFF_FORWARD['schema_sha256'],
    'predecessor_revision': 'a3c3afc0d47c325880185205b33cde8fa239c73b',
    'additions': {},
    'history': [*SPEC61_ROOM_HANDOFF_FORWARD['history'], {
        'source_revision': 'a3c3afc0d47c325880185205b33cde8fa239c73b',
        'docker_image_id': 'sha256:cbea88775163d70e515eede0393be53d678f756ab9f2b39681dbb0f263c8e534',
        'image_config_digest': 'sha256:8c4416f4a4605dbe1c38d6fa20129abf4dab5b05e59cde9e900013f629f0b0b3',
        'schema_sha256': '95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e',
        'archive_sha256': 'c15730d375b43cedffe7e8f42749e889fb8b1b27592aef6d62e6f433d09bd43b',
        'archive_bytes': 47179651,
    }],
}


def historical_forward(manifest, contract):
    transition = contract['transition']
    return any(all(manifest.get(key) == value for key, value in item.items()) for item in transition['history'])


def artifact_identity(manifest):
    return {key: manifest[key] for key in ['source_revision', 'docker_image_id', 'image_config_digest',
                                         'schema_sha256', 'archive_sha256', 'archive_bytes']}


def historical_spec27(manifest):
    return any(all(manifest.get(key) == value for key, value in item.items()) for item in SPEC27_FORWARD['history'])


class ReleaseError(Exception):
    """Non-sensitive operator failure code; subprocess stderr is never copied."""


def now(): return datetime.now(timezone.utc).isoformat(timespec='seconds')


def safe_file(path, maximum):
    details = Path(path).lstat()
    if not stat.S_ISREG(details.st_mode) or details.st_uid != os.geteuid() or details.st_mode & 0o022 or details.st_size > maximum:
        raise ReleaseError('unsafe_operator_file')
    return Path(path)


def read_json(path, maximum=128 * 1024):
    try: return json.loads(safe_file(path, maximum).read_text(encoding='utf8'))
    except (OSError, ValueError, UnicodeError) as error: raise ReleaseError('invalid_operator_json') from error


def schema_hash(migrations):
    if not isinstance(migrations, dict) or not migrations or len(migrations) > 500 or not all(
        isinstance(name, str) and MIGRATION.fullmatch(name) and isinstance(value, str) and SHA.fullmatch(value)
        for name, value in migrations.items()
    ): raise ReleaseError('invalid_schema_manifest')
    return hashlib.sha256(json.dumps(migrations, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def validate_manifest(value):
    try:
        if value['artifact_format'] != 1 or value['release_scope'] != 'staging': raise ValueError()
        revision = value['source_revision']
        if not REV.fullmatch(revision) or value['image_reference'] != 'juegamuchachon/staging:' + revision: raise ValueError()
        for key in ['docker_image_id', 'buildkit_export_digest', 'image_config_digest']:
            if not DIGEST.fullmatch(value[key]): raise ValueError()
        if value['docker_image_id'] != value['buildkit_export_digest']: raise ValueError()
        if value['image_config_media_type'] != 'application/vnd.oci.image.config.v1+json': raise ValueError()
        if not SHA.fullmatch(value['archive_sha256']) or type(value['archive_bytes']) is not int or not 0 < value['archive_bytes'] <= MAX_ARCHIVE: raise ValueError()
        if schema_hash(value['schema_migrations']) != value['schema_sha256']: raise ValueError()
    except (KeyError, TypeError, ValueError) as error: raise ReleaseError('invalid_artifact_manifest') from error
    return value


def validate_contract(value):
    try:
        if type(value['format']) is not int or value['format'] not in [1, 2, 3, 4] or value['environment'] != 'staging' or not REV.fullmatch(value['security_floor_revision']): raise ValueError()
        if not SHA.fullmatch(value['evidence_sha256']) or schema_hash(value['schema_migrations']) != value['schema_sha256']: raise ValueError()
        if not isinstance(value['artifacts'], list) or not 2 <= len(value['artifacts']) <= 4: raise ValueError()
        schemas = [value['schema_migrations']]
        if value['format'] == 2:
            expansion = value['migration_expansion']
            if expansion != PENDING_OWNER_EXPANSION or not SHA.fullmatch(expansion['migration_sha256']): raise ValueError()
            base = dict(value['schema_migrations'])
            if base.pop(expansion['migration'], None) != expansion['migration_sha256'] or schema_hash(base) != expansion['base_schema_sha256']: raise ValueError()
            schemas.append(base)
        if value['format'] in [3, 4]:
            if value['format'] == 3:
                transition = SPEC27_FORWARD
            else:
                transition = next((item for item in [SPEC46_FORWARD, SPEC46_ADMIN_FORWARD, SPEC46_STEERING_FORWARD, SPEC61_ROOM_HANDOFF_FORWARD, SPEC63_GAME_TRANSPORT_FORWARD]
                                   if value['transition'] == item), None)
                if transition is None: raise ValueError()
            if value['transition'] != transition or value['security_floor_revision'] != transition['security_floor_revision'] or value['schema_sha256'] != transition['schema_sha256']: raise ValueError()
            base = dict(value['schema_migrations'])
            for name, digest in transition['additions'].items():
                if base.pop(name, None) != digest: raise ValueError()
            base_count = 17 if value['format'] == 3 else 29 if transition in [SPEC61_ROOM_HANDOFF_FORWARD, SPEC63_GAME_TRANSPORT_FORWARD] else 28 if transition == SPEC46_STEERING_FORWARD else 22
            if len(base) != base_count or schema_hash(base) != transition['base_schema_sha256']: raise ValueError()
            if transition == SPEC63_GAME_TRANSPORT_FORWARD:
                retained = [transition['predecessor_revision'], SPEC46_FORWARD['predecessor_revision'], SPEC27_FORWARD['predecessor_revision']]
                if len(value['artifacts']) != 4 or [item['source_revision'] for item in value['artifacts'][:3]] != retained: raise ValueError()
                if historical_forward(value['artifacts'][3], value): raise ValueError()
        identities = []; revisions = []; seen_schemas = set()
        for manifest in value['artifacts']:
            validate_manifest(manifest)
            if value['format'] in [3, 4]:
                if not historical_forward(manifest, value):
                    if manifest['schema_migrations'] != value['schema_migrations'] or manifest['source_revision'] in [item['source_revision'] for item in value['transition']['history']]: raise ValueError()
            elif manifest['schema_migrations'] not in schemas: raise ValueError()
            seen_schemas.add(manifest['schema_sha256'])
            identities.append(manifest['docker_image_id'])
            revisions.append(manifest['source_revision'])
        if len(set(identities)) != len(identities) or len(set(revisions)) != len(revisions): raise ValueError()
        if value['format'] in [3, 4] and (value['transition']['predecessor_revision'] not in revisions or value['schema_sha256'] not in seen_schemas): raise ValueError()
        if value['format'] == 2 and seen_schemas != {value['schema_sha256'], PENDING_OWNER_EXPANSION['base_schema_sha256']}: raise ValueError()
    except (KeyError, TypeError, ValueError) as error: raise ReleaseError('invalid_compatibility_contract') from error
    return value


class LimitedReader:
    def __init__(self, stream): self.stream = stream; self.total = 0; self.deadline = time.monotonic() + 60
    def read(self, size):
        if time.monotonic() > self.deadline: raise ReleaseError('archive_validation_timeout')
        data = self.stream.read(min(size, 1024 * 1024))
        self.total += len(data)
        if self.total > MAX_EXPANDED: raise ReleaseError('expanded_archive_too_large')
        return data


def validate_archive(path, manifest):
    validate_manifest(manifest)
    path = safe_file(path, MAX_ARCHIVE)
    if path.stat().st_size != manifest['archive_bytes']: raise ReleaseError('archive_size_mismatch')
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''): digest.update(block)
    if digest.hexdigest() != manifest['archive_sha256']: raise ReleaseError('archive_hash_mismatch')
    wanted = {'manifest.json', 'blobs/sha256/' + manifest['image_config_digest'][7:],
              'blobs/sha256/' + manifest['docker_image_id'][7:]}
    values = {}; names = set()
    try:
        with gzip.open(path, 'rb') as compressed, tarfile.open(fileobj=LimitedReader(compressed), mode='r|') as archive:
            for member in archive:
                if member.name in names or len(names) > 10000: raise ReleaseError('ambiguous_archive')
                names.add(member.name)
                if member.name in wanted:
                    if not member.isfile() or member.size > 1024 * 1024: raise ReleaseError('invalid_archive_metadata')
                    values[member.name] = archive.extractfile(member).read()
        if set(values) != wanted: raise ReleaseError('missing_archive_metadata')
        config_bytes = values['blobs/sha256/' + manifest['image_config_digest'][7:]]
        descriptor_bytes = values['blobs/sha256/' + manifest['docker_image_id'][7:]]
        if hashlib.sha256(config_bytes).hexdigest() != manifest['image_config_digest'][7:] or hashlib.sha256(descriptor_bytes).hexdigest() != manifest['docker_image_id'][7:]: raise ValueError()
        config = json.loads(config_bytes); descriptor = json.loads(descriptor_bytes)
        entries = json.loads(values['manifest.json'])
        if len(entries) != 1 or entries[0]['Config'] != 'blobs/sha256/' + manifest['image_config_digest'][7:] or entries[0]['RepoTags'] != [manifest['image_reference']]: raise ValueError()
        if descriptor['config']['digest'] != manifest['image_config_digest'] or descriptor['config']['mediaType'] != manifest['image_config_media_type']: raise ValueError()
        labels = config['config']['Labels']; environment = config['config']['Env']
        if config['architecture'] != 'amd64' or config['os'] != 'linux' or labels['org.opencontainers.image.source'] != SOURCE or labels['org.opencontainers.image.revision'] != manifest['source_revision'] or labels['io.juegamuchachon.release-scope'] != 'staging': raise ValueError()
        if environment.count('RELEASE_DISTRIBUTION=none') != 1 or environment.count('SOURCE_REVISION=' + manifest['source_revision']) != 1: raise ValueError()
    except (OSError, tarfile.TarError, KeyError, TypeError, ValueError) as error: raise ReleaseError('archive_identity_mismatch') from error


def kill_group(process):
    try: os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError: pass


def checked(command, data=None, timeout=60, env=None, monitor=None, maximum=2 * 1024 * 1024):
    if data is not None and len(data) > 4096: raise ReleaseError('operator_input_too_large')
    process = subprocess.Popen(command, stdin=subprocess.PIPE if data is not None else subprocess.DEVNULL,
                               stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, start_new_session=True, env=env)
    deadline = time.monotonic() + timeout
    selector = selectors.DefaultSelector()
    try:
        if data is not None:
            # The sole stdin payload is the small fixed SQL snapshot. It fits in
            # PIPE_BUF, so writing an empty pipe cannot block waiting for a reader.
            os.write(process.stdin.fileno(), data); process.stdin.close()
        selector.register(process.stdout, selectors.EVENT_READ)
        output = bytearray()
        while True:
            if monitor: monitor()
            if time.monotonic() >= deadline: raise ReleaseError('command_timeout')
            for key, _ in selector.select(.05):
                block = os.read(key.fd, 16384)
                if not block: selector.unregister(key.fileobj)
                output.extend(block)
                if len(output) > maximum: raise ReleaseError('operator_output_too_large')
            if not selector.get_map() and process.poll() is not None: break
        if process.returncode != 0: raise ReleaseError('operator_command_failed')
        if monitor: monitor()
        return bytes(output)
    except BaseException:
        kill_group(process); process.wait(timeout=5); raise
    finally:
        selector.close()
        if process.stdin and not process.stdin.closed: process.stdin.close()
        if process.stdout and not process.stdout.closed: process.stdout.close()


# This normal transaction makes no data changes. FOR UPDATE is deliberately not
# BEGIN READ ONLY: it holds the existing admission/settings gate through app stop.
SNAPSHOT = """
SELECT 'T17:' || json_build_object(
 'database',current_database(),'role',current_user,
 'restricted',NOT (SELECT rolsuper OR rolcreatedb OR rolcreaterole FROM pg_roles WHERE rolname=current_user),
 'settings',(SELECT json_build_object('competition',competition_enabled,'practice',practice_enabled) FROM room_settings WHERE id=1),
 'versions',(SELECT json_agg(version::text ORDER BY version) FROM schema_migrations),
 'rooms',(SELECT count(*) FROM rooms WHERE status NOT IN ('finished','cancelled')),
 'matches',(SELECT count(*) FROM matches m WHERE status NOT IN ('settled','refunded') OR
   (status='settled' AND (financial_receipt->>'decision' IS DISTINCT FROM 'settled' OR settled_at IS NULL OR to_jsonb(m)->>'refunded_at' IS NOT NULL)) OR
   (status='refunded' AND (financial_receipt->>'decision' IS DISTINCT FROM 'refunded' OR to_jsonb(m)->>'refunded_at' IS NULL OR settled_at IS NOT NULL))),
 'participants',(SELECT count(*) FROM room_participations p LEFT JOIN wallet_operations op ON op.id=p.settlement_operation_id
   WHERE p.status NOT IN ('left','cancelled','finished','refunded') OR
    (p.status IN ('finished','refunded') AND (op.id IS NULL OR op.status<>'completed' OR op.kind<>CASE p.status WHEN 'finished' THEN 'match_settlement' ELSE 'match_refund' END)))
)::text;
"""


def snapshot_value(data, versions, require_closed=True, allow_uninitialized_settings=False):
    try:
        lines = [line[4:] for line in data.decode('ascii').splitlines() if line.startswith('T17:')]
        if len(lines) != 1: raise ValueError()
        value = json.loads(lines[0])
        accepted = versions if versions and isinstance(versions[0], list) else [versions]
        if value['database'] != 'juegamuchachon_staging' or value['role'] != 'juegamuchachon_staging' or value['restricted'] is not True or value['versions'] not in accepted: raise ValueError()
        if any(type(value[key]) is not int or value[key] < 0 for key in ['rooms', 'matches', 'participants']): raise ValueError()
        empty = not any(value[key] for key in ['rooms', 'matches', 'participants'])
        settings = value['settings']
        # Only pre-start inspection may bootstrap lazy settings in an empty DB.
        # A missing row cannot hold the singleton gate for any shutdown/abort.
        if settings is None and allow_uninitialized_settings and not require_closed and empty: return True
        if not isinstance(settings, dict) or type(settings.get('competition')) is not bool or type(settings.get('practice')) is not bool: raise ValueError()
        if require_closed and (settings['competition'] or settings['practice']): raise ReleaseError('admissions_not_closed')
        return empty
    except (UnicodeError, KeyError, TypeError, ValueError) as error: raise ReleaseError('invalid_drain_snapshot') from error


class DrainGuard:
    def __init__(self, command, versions, timeout=300, env=None, require_closed=True):
        self.command = command; self.versions = versions; self.timeout = timeout; self.env = env
        self.require_closed = require_closed; self.process = None
        self.next_heartbeat = 0; self.hold_deadline = 0

    def __enter__(self):
        deadline = time.monotonic() + self.timeout
        # Do not monopolize the gate while the normal runtime/settler needs it.
        while time.monotonic() < deadline:
            snapshot = checked(self.command, SNAPSHOT.encode(), timeout=10, env=self.env)
            if not snapshot_value(snapshot, self.versions, self.require_closed):
                time.sleep(min(.2, max(deadline - time.monotonic(), 0))); continue
            self.process = subprocess.Popen(self.command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL, start_new_session=True, env=self.env)
            self.next_heartbeat = 0; self.hold_deadline = time.monotonic() + 75
            sql = "BEGIN; SET LOCAL application_name='juegamuchachon_t17_guard'; SET LOCAL statement_timeout='10s'; SET LOCAL lock_timeout='5s'; SET LOCAL idle_in_transaction_session_timeout='90s'; SELECT id FROM room_settings WHERE id=1 FOR UPDATE;\n" + SNAPSHOT
            try:
                self.process.stdin.write(sql.encode()); self.process.stdin.flush()
                selector = selectors.DefaultSelector(); selector.register(self.process.stdout, selectors.EVENT_READ)
                output = b''; final = time.monotonic() + min(12, max(deadline - time.monotonic(), .1))
                try:
                    while b'T17:' not in output or not output.endswith(b'\n'):
                        if time.monotonic() >= final: raise ReleaseError('drain_guard_timeout')
                        if selector.select(.1):
                            block = os.read(self.process.stdout.fileno(), 4096)
                            if not block: raise ReleaseError('drain_guard_lost')
                            output += block
                            if len(output) > 32768: raise ReleaseError('invalid_drain_snapshot')
                finally: selector.close()
                if snapshot_value(output, self.versions, self.require_closed):
                    self.ensure_alive(); return self
                self.close()
            except BaseException:
                self.close(); raise
        raise ReleaseError('drain_timeout')

    def ensure_alive(self):
        if self.process is None or self.process.poll() is not None: raise ReleaseError('drain_guard_lost')
        if time.monotonic() > self.hold_deadline: raise ReleaseError('drain_guard_timeout')
        if time.monotonic() < self.next_heartbeat: return
        # psql can stay alive awaiting stdin after PostgreSQL killed its backend.
        # Prove the *same transaction* still owns the relation lock, rather than
        # mistaking Docker/psql process liveness for the admission gate.
        query = b"SELECT 'T17_HELD:' || EXISTS(SELECT 1 FROM pg_locks WHERE pid=pg_backend_pid() AND relation='room_settings'::regclass AND mode='RowShareLock' AND granted)::text;\n"
        selector = selectors.DefaultSelector()
        try:
            self.process.stdin.write(query); self.process.stdin.flush()
            selector.register(self.process.stdout, selectors.EVENT_READ)
            output = b''; deadline = time.monotonic() + 2
            while not output.endswith(b'\n'):
                if time.monotonic() >= deadline: raise ReleaseError('drain_guard_lost')
                if selector.select(.05):
                    block = os.read(self.process.stdout.fileno(), 1024)
                    if not block: raise ReleaseError('drain_guard_lost')
                    output += block
                    if len(output) > 1024: raise ReleaseError('drain_guard_lost')
            if output.strip() != b'T17_HELD:true': raise ReleaseError('drain_guard_lost')
            self.next_heartbeat = time.monotonic() + .2
        except (OSError, ValueError) as error: raise ReleaseError('drain_guard_lost') from error
        finally: selector.close()

    def close(self):
        process, self.process = self.process, None
        if process is not None:
            try:
                if process.poll() is None:
                    process.stdin.write(b'ROLLBACK;\n\\q\n'); process.stdin.flush()
                process.communicate(timeout=5)
            except (OSError, subprocess.SubprocessError):
                kill_group(process); process.wait(timeout=5)
            finally:
                for stream in [process.stdin, process.stdout]:
                    if stream:
                        try: stream.close()
                        except OSError: pass

    def __exit__(self, *_): self.close()


@dataclass(frozen=True)
class Profile:
    install: Path = Path('/opt/juegamuchachon/staging')
    directory: Path = Path('/var/lib/juegamuchachon/staging/releases')
    project: str = 'juegamuchachon-staging'
    data: str = '/var/lib/juegamuchachon/staging/postgres'
    @property
    def incoming(self): return self.install / 'incoming'
    @property
    def state_file(self): return self.directory / 'state.json'
    @property
    def lock_file(self): return self.directory / '.lock'
    @property
    def app(self): return self.project + '-app-1'
    @property
    def database(self): return self.project + '-db-1'


def atomic_json(path, value):
    candidate = path.with_suffix('.candidate')
    if candidate.exists() or candidate.is_symlink(): safe_file(candidate, 256 * 1024).unlink()
    descriptor = os.open(candidate, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(descriptor, 'w') as stream:
        json.dump(value, stream, sort_keys=True); stream.write('\n'); stream.flush(); os.fsync(stream.fileno())
    os.replace(candidate, path)
    directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
    try: os.fsync(directory)
    except OSError as error: raise ReleaseError('selection_durability_unknown') from error
    finally: os.close(directory)


class Manager:
    def __init__(self, profile, backend, contract):
        self.profile = profile; self.backend = backend; self.contract = validate_contract(contract)
        if isinstance(backend, DockerBackend): backend.contract = self.contract

    def state(self):
        if not self.profile.state_file.exists():
            return {'format': 1, 'current': None, 'previous': [], 'candidate': None, 'retired': [], 'phase': 'unmanaged'}
        value = read_json(self.profile.state_file)
        try:
            if value['format'] != 1 or len(value['previous']) > 2 or len(value['retired']) > 1: raise ValueError()
            for record in [value['current'], value['candidate'], *value['previous'], *value['retired']]:
                if record:
                    self.admitted(record['manifest'])
                    if type(record['known_good']) is not bool: raise ValueError()
            if any(not item['known_good'] for item in value['previous']): raise ValueError()
        except (KeyError, TypeError, ValueError) as error: raise ReleaseError('invalid_release_state') from error
        return value

    @contextmanager
    def operation(self):
        self.profile.directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        directory = self.profile.directory.lstat()
        if not stat.S_ISDIR(directory.st_mode) or directory.st_uid != os.geteuid() or directory.st_mode & 0o077: raise ReleaseError('unsafe_release_directory')
        descriptor = os.open(self.profile.lock_file, os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
        with os.fdopen(descriptor, 'rb') as lock:
            try: fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError as error: raise ReleaseError('release_operation_overlap') from error
            yield

    def admitted(self, manifest):
        validate_manifest(manifest)
        if manifest not in self.contract['artifacts']: raise ReleaseError('artifact_not_admitted')

    def executable(self, manifest): executable(manifest, self.contract)

    def forward_recovery(self, state):
        current = state['current']
        return self.contract['format'] in [3, 4] and current and not current['known_good'] and not historical_forward(current['manifest'], self.contract)

    def stopped_predecessor_repair(self, state):
        # Import-only exceptions for the exact reviewed unconfirmed selections.
        # This never grants historical execution or broad partial-schema recovery.
        current = state['current']
        transition = self.contract.get('transition')
        return (transition in [SPEC46_STEERING_FORWARD, SPEC61_ROOM_HANDOFF_FORWARD, SPEC63_GAME_TRANSPORT_FORWARD] and current
                and not current['known_good'] and state['phase'] in ['stopped', 'stopped_forward_failure']
                and artifact_identity(current['manifest']) == transition['history'][-1])

    def inspect_stopped(self, state):
        manifest = state['current']['manifest']
        if hasattr(self.backend, 'ensure_database'): self.backend.ensure_database(manifest)
        with self.backend.drain_guard(self.state_versions(state)): pass

    def state_versions(self, state):
        manifest = state['current']['manifest']
        return recovery_versions(manifest, self.contract) if self.forward_recovery(state) else accepted_versions(manifest, self.contract)

    def inspect_running(self, state):
        failed_forward = self.contract['format'] in [3, 4] and state['phase'] in ['startup_state_unknown', 'shutdown_state_unknown', 'failed_active_state_unknown']
        method = 'verify_running_identity' if self.forward_recovery(state) or failed_forward else 'verify_running'
        if hasattr(self.backend, method): getattr(self.backend, method)(state['current']['manifest'])

    def save(self, value): atomic_json(self.profile.state_file, value)

    def import_candidate(self):
        with self.operation():
            state = self.state()
            repair = (self.forward_recovery(state) and state['phase'] in ['stopped', 'stopped_forward_failure']) or self.stopped_predecessor_repair(state)
            if state['candidate'] or state['retired'] or (state['current'] and (not state['current']['known_good'] or state['phase'] == 'awaiting_verification') and not repair): raise ReleaseError('finish_or_cleanup_previous_candidate')
            manifest = read_json(self.profile.incoming / 'manifest.json'); self.executable(manifest)
            if repair:
                if self.backend.running_app(): raise ReleaseError('repair_requires_stopped_forward_selection')
                self.inspect_stopped(state)
            if any(item and item['manifest']['docker_image_id'] == manifest['docker_image_id'] for item in [state['current'], *state['previous']]): raise ReleaseError('image_already_retained')
            archive = self.profile.incoming / 'image.tar.gz'; validate_archive(archive, manifest)
            self.backend.capacity(manifest['archive_bytes'])
            self.backend.load(archive, manifest); self.backend.verify_image(manifest)
            state['candidate'] = {'manifest': manifest, 'known_good': False}; self.save(state)
            safe_file(archive, MAX_ARCHIVE).unlink()
            safe_file(self.profile.incoming / 'manifest.json', 128 * 1024).unlink()

    def activate(self):
        with self.operation():
            state = self.state()
            record = state['candidate']
            if not record and self.forward_recovery(state): record = state['current']
            if not record: raise ReleaseError('no_verified_candidate')
            self.switch(state, record)

    def rollback(self, revision):
        with self.operation():
            state = self.state()
            if state['candidate'] or state['retired']: raise ReleaseError('finish_or_cleanup_previous_candidate')
            record = next((item for item in state['previous'] if item['manifest']['source_revision'] == revision and item['known_good']), None)
            if not record: raise ReleaseError('no_compatible_known_good_rollback')
            self.switch(state, record)

    def switch(self, state, record):
        manifest = record['manifest']; self.executable(manifest); self.backend.verify_image(manifest)
        old = state['current']
        if self.contract['format'] in [3, 4] and (not old or (historical_forward(old['manifest'], self.contract) and old['manifest']['source_revision'] != self.contract['transition']['predecessor_revision'])):
            raise ReleaseError('reviewed_predecessor_selection_required')
        if self.backend.running_app():
            if not old: raise ReleaseError('unmanaged_app_must_already_be_stopped')
            self.inspect_running(state)
            self.stop_running(state)
        elif old:
            self.inspect_stopped(state)
        previous = [item for item in ([old] if old and old['known_good'] else []) + state['previous']
                    if item['manifest']['docker_image_id'] != manifest['docker_image_id']]
        retired = state['retired'] + previous[2:] + ([old] if old and not old['known_good'] and old['manifest']['docker_image_id'] != manifest['docker_image_id'] else [])
        if len(retired) > 1: raise ReleaseError('cleanup_retired_before_switch')
        next_state = dict(state, current=record, previous=previous[:2], retired=retired, candidate=None,
                          phase='awaiting_verification')
        self.save(next_state)
        try:
            if self.contract['format'] in [3, 4] and isinstance(self.backend, DockerBackend): self.backend.start(manifest, recovering=True)
            else: self.backend.start(manifest)
            self.backend.verify_health(manifest)
        except BaseException:
            try:
                if self.contract['format'] in [3, 4] and isinstance(self.backend, DockerBackend): self.backend.stop_failed_candidate(manifest)
                else: self.backend.stop_failed_candidate()
            except BaseException:
                next_state['phase'] = 'failed_active_state_unknown'; self.save(next_state); raise
            if self.contract['format'] in [3, 4]:
                next_state['phase'] = 'stopped_forward_failure'; self.save(next_state)
            else:
                state['phase'] = 'stopped_after_failure'; self.save(state)
            raise

    def confirm(self, evidence_path):
        with self.operation():
            state = self.state(); current = state['current']
            if not current: raise ReleaseError('no_selected_release')
            manifest = current['manifest']; self.executable(manifest); evidence = read_json(evidence_path)
            if evidence.get('image_id') != manifest['docker_image_id'] or evidence.get('revision') != manifest['source_revision'] or evidence.get('schema_sha256') != manifest['schema_sha256'] or evidence.get('checks') != {key: True for key in CHECKS}: raise ReleaseError('incomplete_target_verification')
            self.backend.verify_image(manifest); self.inspect_running(state); self.backend.verify_health(manifest)
            current.update(known_good=True, verified_at=now(), evidence_sha256=hashlib.sha256(safe_file(evidence_path, 128 * 1024).read_bytes()).hexdigest())
            state['phase'] = 'active'; self.save(state)

    def start(self):
        with self.operation():
            state = self.state(); current = state['current']
            if not current or not current['known_good']: raise ReleaseError('no_selected_known_good_release')
            self.executable(current['manifest'])
            if self.backend.running_app(): raise ReleaseError('application_already_running')
            self.backend.verify_image(current['manifest'])
            if self.contract['format'] in [3, 4]: self.inspect_stopped(state)
            try:
                self.backend.start(current['manifest']); self.backend.verify_health(current['manifest'])
            except BaseException:
                if self.contract['format'] in [3, 4]:
                    try:
                        if isinstance(self.backend, DockerBackend): self.backend.stop_failed_candidate(current['manifest'], recovering=False)
                        else: self.backend.stop_failed_candidate()
                    except BaseException:
                        state['phase'] = 'startup_state_unknown'; self.save(state); raise
                    state['phase'] = 'stopped_forward_failure'
                else:
                    state['phase'] = 'startup_state_unknown'
                self.save(state); raise
            state['phase'] = 'active'; self.save(state)

    def stop(self):
        with self.operation():
            state = self.state()
            if self.backend.running_app():
                if not state['current']: raise ReleaseError('unmanaged_app_cannot_claim_drain')
                self.inspect_running(state)
                self.stop_running(state)
            elif state['current']:
                self.inspect_stopped(state)
            self.backend.stop_db(); state['phase'] = 'stopped'; self.save(state)

    def stop_running(self, state):
        with self.backend.drain_guard(self.state_versions(state)) as guard:
            if guard: guard.ensure_alive()
            try:
                self.backend.stop_app()
                if guard: guard.ensure_alive()
            except BaseException:
                state['phase'] = 'shutdown_state_unknown'; self.save(state); raise

    def cleanup(self, legacy=()):
        with self.operation():
            state = self.state()
            protected = {item['manifest']['docker_image_id'] for item in [state['current'], state['candidate'], *state['previous']] if item}
            if len(legacy) > 3 or any(not DIGEST.fullmatch(identity) or identity in protected for identity in legacy): raise ReleaseError('protected_cleanup_identity')
            for identity in legacy: self.backend.remove(identity, legacy=True)
            for record in state['retired']: self.backend.remove(record['manifest'])
            state['retired'] = []; self.save(state)

    def discard(self):
        with self.operation():
            state = self.state(); candidate = state['candidate']
            if not candidate: raise ReleaseError('no_verified_candidate')
            protected = [item['manifest']['docker_image_id'] for item in [state['current'], *state['previous']] if item]
            if candidate['manifest']['docker_image_id'] in protected: raise ReleaseError('protected_cleanup_identity')
            self.backend.remove(candidate['manifest']); state['candidate'] = None; self.save(state)

    def image(self, identity=None):
        """Pin restore startup to verified current/history, never caller APP_IMAGE."""
        with self.operation():
            state = self.state(); current = state['current']
            if identity is None:
                if not current or not current['known_good'] or state['phase'] not in ['active', 'stopped']: raise ReleaseError('no_verified_current_image')
                record = current
            else:
                if not DIGEST.fullmatch(identity): raise ReleaseError('image_not_retained_known_good')
                record = next((item for item in [current, *state['previous']] if item and item['known_good'] and item['manifest']['docker_image_id'] == identity), None)
                if record is None: raise ReleaseError('image_not_retained_known_good')
            self.executable(record['manifest']); self.backend.verify_image(record['manifest'])
            return record['manifest']['docker_image_id']


def executable(manifest, contract):
    validate_manifest(manifest)
    if contract:
        validate_contract(contract)
        if manifest not in contract['artifacts']: raise ReleaseError('artifact_not_admitted')
        if contract['format'] in [3, 4] and historical_forward(manifest, contract): raise ReleaseError('spec27_forward_only_historical_artifact' if contract['format'] == 3 else 'spec46_forward_only_historical_artifact')


def recovery_versions(manifest, contract):
    if contract['format'] in [3, 4] and not historical_forward(manifest, contract):
        executable(manifest, contract)
        additions = sorted(contract['transition']['additions'])
        base = sorted(name[:14] for name in contract['schema_migrations'] if name not in additions)
        return [sorted(base + [name[:14] for name in additions[:count]]) for count in range(len(additions) + 1)]
    return accepted_versions(manifest, contract)


def versions(manifest): return sorted(name[:14] for name in manifest['schema_migrations'])


def accepted_versions(manifest, contract=None):
    """Old images can retain the exact reviewed expanded schema, never roll it down."""
    if contract and contract['format'] == 2:
        validate_contract(contract)
        if manifest not in contract['artifacts']: raise ReleaseError('artifact_not_admitted')
        if manifest['schema_sha256'] == PENDING_OWNER_EXPANSION['base_schema_sha256']:
            return [versions(manifest), sorted(name[:14] for name in contract['schema_migrations'])]
    return versions(manifest)


class DockerBackend:
    def __init__(self, profile):
        self.profile = profile; self.guard = None; self.contract = None
        self.env = {key: value for key, value in os.environ.items() if not key.startswith('COMPOSE_') and key not in
                    ['APP_IMAGE', 'STAGING_CONFIG_DIR', 'STAGING_DATA_DIR', 'STAGING_GATEWAY_IP', 'STAGING_PROXY_SUBNET', 'DOCKER_CONTEXT', 'DOCKER_TLS_VERIFY', 'DOCKER_CERT_PATH']}
        self.env.update(DOCKER_HOST='unix:///var/run/docker.sock', STAGING_CONFIG_DIR='/etc/juegamuchachon/staging', STAGING_DATA_DIR='/var/lib/juegamuchachon/staging')

    def docker(self, *args, **options): return checked(['docker', *args], env=self.env, **options)

    def inspect(self, kind, identity):
        return json.loads(self.docker(kind, 'inspect', identity, maximum=256 * 1024))[0]

    def scoped(self, service, running=None):
        container = self.inspect('container', self.profile.app if service == 'app' else self.profile.database)
        labels = container['Config'].get('Labels') or {}
        if labels.get('com.docker.compose.project') != self.profile.project or labels.get('com.docker.compose.service') != service: raise ReleaseError('container_scope_mismatch')
        if running is not None and container['State']['Running'] != running: raise ReleaseError('container_state_mismatch')
        if service == 'db' and not any(mount.get('Destination') == '/var/lib/postgresql' and mount.get('Source') == self.profile.data and mount.get('Type') == 'bind' for mount in container['Mounts']): raise ReleaseError('database_mount_mismatch')
        return container

    def running_app(self):
        names = self.docker('ps', '-a', '--filter', 'name=^/' + self.profile.app + '$', '--format', '{{.Names}}').decode().split()
        return bool(names) and self.scoped('app')['State']['Running']

    def verify_running_identity(self, manifest):
        container = self.scoped('app', True)
        if container['Config']['Image'] != manifest['docker_image_id']: raise ReleaseError('running_image_not_selected')
        self.verify_image(manifest)

    def verify_running(self, manifest):
        self.verify_running_identity(manifest)
        self.verify_health(manifest)

    def compose(self, manifest, *args):
        env = dict(self.env, APP_IMAGE=manifest['docker_image_id'])
        return checked(['docker', 'compose', '-p', self.profile.project, '--project-directory', str(self.profile.install),
                        '--env-file', str(self.profile.install / 'proxy.env'), '-f', str(self.profile.install / 'compose.yml'), *args], env=env, timeout=120)

    def verify_image(self, manifest):
        image = self.inspect('image', manifest['docker_image_id']); labels = image['Config'].get('Labels') or {}
        if image['Id'] != manifest['docker_image_id'] or (image.get('Descriptor') or {}).get('digest') != manifest['docker_image_id'] or labels.get('org.opencontainers.image.source') != SOURCE or labels.get('org.opencontainers.image.revision') != manifest['source_revision'] or labels.get('io.juegamuchachon.release-scope') != 'staging' or 'RELEASE_DISTRIBUTION=none' not in image['Config'].get('Env', []): raise ReleaseError('image_identity_mismatch')

    def load(self, archive, manifest): self.docker('image', 'load', '--input', str(archive), timeout=180)

    def capacity(self, archive_bytes):
        if shutil.disk_usage(self.profile.install).free < RESERVE + MAX_EXPANDED: raise ReleaseError('insufficient_deployment_space')
        images = self.docker('image', 'ls', '--filter', 'reference=juegamuchachon/staging:*', '--format', '{{.ID}}', '--no-trunc').decode().split()
        images += self.docker('image', 'ls', '--filter', 'label=io.juegamuchachon.release-scope=staging', '--format', '{{.ID}}', '--no-trunc').decode().split()
        if len(set(images)) >= 4: raise ReleaseError('cleanup_staging_images_before_import')

    @contextmanager
    def drain_guard(self, version_list):
        self.scoped('db', True)
        command = ['docker', 'exec', '-i', self.profile.database, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging']
        with DrainGuard(command, version_list, env=self.env) as guard:
            self.guard = guard
            try: yield guard
            finally: self.guard = None

    def stop_app(self):
        self.scoped('app', True)
        if self.guard is None: raise ReleaseError('missing_final_drain_gate')
        self.docker('stop', '--time', '30', self.profile.app, timeout=60, monitor=self.guard.ensure_alive)

    def stop_failed_candidate(self, manifest=None, recovering=True):
        if self.contract and self.contract['format'] in [3, 4]:
            executable(manifest, self.contract)
            running = self.running_app()
            if running: self.verify_running_identity(manifest)
            # The reviewed predecessor was already drained before selection. A
            # forward failure cannot use bootstrap's open-mode abort exception.
            with self.drain_guard(recovery_versions(manifest, self.contract) if recovering else accepted_versions(manifest, self.contract)):
                if running: self.stop_app()
            return
        if self.running_app():
            self.scoped('db', True)
            # Abort may occur on initial bootstrap before an owner can close modes.
            # Still require no nonterminal financial work and hold the gate.
            command = ['docker', 'exec', '-i', self.profile.database, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging']
            migration_versions = json.loads(self.docker('exec', self.profile.database, 'psql', '-X', '-qAt', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging', '-c', 'SELECT json_agg(version::text ORDER BY version) FROM schema_migrations').decode())
            with DrainGuard(command, migration_versions, timeout=10, env=self.env, require_closed=False) as guard:
                self.guard = guard
                try: self.stop_app()
                finally: self.guard = None

    def ensure_database(self, manifest): self.compose(manifest, 'up', '-d', '--wait', 'db')

    def start(self, manifest, recovering=False):
        executable(manifest, self.contract)
        checked([sys.executable, str(self.profile.install / 'proxy_context.py'), str(self.profile.install / 'proxy.env')], env=self.env)
        if self.running_app(): raise ReleaseError('application_already_running')
        self.compose(manifest, 'up', '-d', '--wait', 'gateway')
        self.ensure_database(manifest)
        if self.contract and self.contract['format'] in [3, 4]:
            with self.drain_guard(recovery_versions(manifest, self.contract) if recovering else accepted_versions(manifest, self.contract)): pass
        self.compose(manifest, 'run', '--rm', '--no-deps', 'app', '/app/bin/migrate')
        self.scoped('db', True)
        command = ['docker', 'exec', '-i', self.profile.database, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging']
        snapshot_value(checked(command, SNAPSHOT.encode(), timeout=10, env=self.env), accepted_versions(manifest, self.contract), require_closed=False, allow_uninitialized_settings=True)
        self.compose(manifest, 'up', '-d', '--wait', 'app', 'gateway')

    def verify_health(self, manifest):
        self.scoped('app', True)
        health = json.loads(self.docker('exec', self.profile.app, 'curl', '--fail', '--silent', '--max-time', '5', 'http://127.0.0.1:4000/health', timeout=10))
        if health != {'status': 'ok', 'environment': 'staging', 'revision': manifest['source_revision']}: raise ReleaseError('unhealthy_candidate')
        if self.contract and self.contract['format'] in [3, 4]:
            # Read-only health also serves the historical predecessor's drain.
            # Execution/confirmation callers enforce eligibility separately.
            self.scoped('db', True)
            command = ['docker', 'exec', '-i', self.profile.database, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'juegamuchachon_staging', '-d', 'juegamuchachon_staging']
            snapshot_value(checked(command, SNAPSHOT.encode(), timeout=10, env=self.env), accepted_versions(manifest, self.contract), require_closed=False)

    def stop_db(self):
        container = self.scoped('db')
        if container['State']['Running']: self.docker('stop', '--time', '30', self.profile.database, timeout=60)

    def remove(self, manifest, legacy=False):
        identity = manifest if legacy else manifest['docker_image_id']
        image = self.inspect('image', identity); labels = image['Config'].get('Labels') or {}; tags = image.get('RepoTags') or []
        if labels.get('org.opencontainers.image.source') != SOURCE or not REV.fullmatch(labels.get('org.opencontainers.image.revision', '')) or not tags or any(not re.fullmatch(r'juegamuchachon/staging:[0-9a-f]{40}', tag) for tag in tags) or any(not item.startswith('juegamuchachon/staging@sha256:') for item in (image.get('RepoDigests') or [])): raise ReleaseError('cleanup_image_scope_mismatch')
        if not legacy: self.verify_image(manifest)
        references = self.docker('ps', '-a', '--filter', 'ancestor=' + identity, '--format', '{{.ID}}').decode().split()
        for reference in references:
            container = self.inspect('container', reference); scope = container['Config'].get('Labels') or {}
            if container['State']['Running'] or scope.get('com.docker.compose.project') != self.profile.project or scope.get('com.docker.compose.service') != 'app' or any(mount.get('Type') != 'tmpfs' for mount in container['Mounts']): raise ReleaseError('image_still_referenced')
            self.docker('container', 'rm', reference)
        self.docker('image', 'rm', *tags)


def main(arguments=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['status', 'import', 'activate', 'rollback', 'confirm', 'start', 'stop', 'cleanup', 'discard', 'image'])
    parser.add_argument('value', nargs='?')
    args = parser.parse_args(arguments)
    if args.value and args.action not in ['rollback', 'confirm', 'cleanup', 'image']: raise ReleaseError('unexpected_operator_argument')
    if os.geteuid() != 0: raise ReleaseError('staging_operator_requires_root')
    profile = Profile()
    app_config = safe_file('/etc/juegamuchachon/staging/app.env', 32768).read_text().splitlines()
    if [line for line in app_config if line.startswith('APP_ENV=')] != ['APP_ENV=staging']: raise ReleaseError('staging_configuration_required')
    manager = Manager(profile, DockerBackend(profile), read_json(profile.install / 'compatibility.json'))
    if args.action == 'image': print(manager.image(args.value)); return 0
    if args.action == 'status': print(json.dumps(manager.state(), indent=2)); return 0
    if args.action in ['rollback', 'confirm'] and not args.value: raise ReleaseError('required_operator_argument')
    if args.action == 'import': manager.import_candidate()
    elif args.action == 'rollback': manager.rollback(args.value)
    elif args.action == 'confirm': manager.confirm(Path(args.value))
    elif args.action == 'cleanup': manager.cleanup(args.value.split(',') if args.value else [])
    else: getattr(manager, args.action)()
    print(json.dumps({'action': args.action, 'phase': manager.state()['phase'], 'current_revision': (manager.state()['current'] or {}).get('manifest', {}).get('source_revision')}))
    return 0


if __name__ == '__main__':
    signal.signal(signal.SIGALRM, lambda *_: (_ for _ in ()).throw(ReleaseError('operator_wall_clock_timeout')))
    signal.alarm(900)
    try: raise SystemExit(main())
    except (ReleaseError, OSError, ValueError, KeyError, subprocess.SubprocessError) as error:
        code = str(error) if isinstance(error, ReleaseError) else 'operator_failed'
        print('Staging release refused: ' + code, file=sys.stderr)
        raise SystemExit(1)
