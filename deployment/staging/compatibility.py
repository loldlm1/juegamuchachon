#!/usr/bin/env python3
"""Off-host admission: exact same migrations, accepted ancestry and supplied test evidence.

This does not execute or manufacture compatibility tests. Supply their actual
nonsecret result only after testing both final immutable artifacts and data.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys

try:
    from .release import ReleaseError, REV, atomic_json, checked, read_json, validate_contract, validate_manifest
except ImportError:
    from release import ReleaseError, REV, atomic_json, checked, read_json, validate_contract, validate_manifest


def prepare(repository, manifests, floor, evidence_path):
    if not isinstance(floor, str) or not REV.fullmatch(floor) or not 2 <= len(manifests) <= 4:
        raise ReleaseError('explicit_accepted_floor_and_artifacts_required')
    repository = Path(repository).resolve()
    def git(*args): return checked(['git', '-C', str(repository), *args], timeout=10)
    if git('status', '--porcelain').strip(): raise ReleaseError('commit_reviewed_source_before_admission')
    git('cat-file', '-e', floor + '^{commit}')
    values = [validate_manifest(read_json(path)) for path in manifests]
    for manifest in values:
        revision = manifest['source_revision']
        git('merge-base', '--is-ancestor', floor, revision)
        files = git('ls-tree', '-r', '--name-only', revision, 'priv/repo/migrations').decode().splitlines()
        expected = ['priv/repo/migrations/' + name for name in sorted(manifest['schema_migrations'])]
        if sorted(files) != expected: raise ReleaseError('source_migration_set_mismatch')
        for path in files:
            if hashlib.sha256(git('show', revision + ':' + path)).hexdigest() != manifest['schema_migrations'][Path(path).name]:
                raise ReleaseError('source_migration_hash_mismatch')
    schema = values[0]['schema_sha256']
    evidence = read_json(evidence_path)
    if evidence.get('environment') != 'staging' or evidence.get('source_revisions') != [item['source_revision'] for item in values] or evidence.get('schema_sha256') != schema or evidence.get('checks') != {'auth_mfa': True, 'financial_replay': True, 'schema_data': True}:
        raise ReleaseError('complete_actual_local_compatibility_evidence_required')
    return validate_contract({'format': 1, 'environment': 'staging', 'security_floor_revision': floor,
        'schema_migrations': values[0]['schema_migrations'], 'schema_sha256': schema,
        'artifacts': values, 'evidence_sha256': hashlib.sha256(Path(evidence_path).read_bytes()).hexdigest()})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repository', default='.')
    parser.add_argument('--floor', required=True)
    parser.add_argument('--evidence', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('manifests', type=Path, nargs='+')
    args = parser.parse_args()
    value = prepare(args.repository, args.manifests, args.floor, args.evidence)
    atomic_json(args.output, value)
    print(json.dumps({'admitted_revisions': [item['source_revision'] for item in value['artifacts']],
                      'schema_sha256': value['schema_sha256'], 'evidence_sha256': value['evidence_sha256']}))


if __name__ == '__main__':
    try: main()
    except (ReleaseError, OSError, ValueError, subprocess.SubprocessError) as error:
        print('Staging compatibility admission refused: ' + (str(error) if isinstance(error, ReleaseError) else 'operator_failed'), file=sys.stderr)
        raise SystemExit(1)
