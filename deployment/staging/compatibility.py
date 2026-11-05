#!/usr/bin/env python3
"""Off-host admission: reviewed schema sets, accepted ancestry and supplied test evidence.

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
    from .release import ReleaseError, REV, MIGRATION, PENDING_OWNER_EXPANSION, SPEC27_FORWARD, SPEC46_FORWARD, SPEC46_ADMIN_FORWARD, SPEC46_STEERING_FORWARD, SPEC61_ROOM_HANDOFF_FORWARD, SPEC63_GAME_TRANSPORT_FORWARD, FORWARD_CHECKS, artifact_identity, historical_forward, atomic_json, checked, read_json, schema_hash, validate_contract, validate_manifest
except ImportError:
    from release import ReleaseError, REV, MIGRATION, PENDING_OWNER_EXPANSION, SPEC27_FORWARD, SPEC46_FORWARD, SPEC46_ADMIN_FORWARD, SPEC46_STEERING_FORWARD, SPEC61_ROOM_HANDOFF_FORWARD, SPEC63_GAME_TRANSPORT_FORWARD, FORWARD_CHECKS, artifact_identity, historical_forward, atomic_json, checked, read_json, schema_hash, validate_contract, validate_manifest


def migration_schema(repository, revision):
    """Hash exact committed migrations, excluding only Ecto formatter metadata."""
    if not isinstance(revision, str) or not REV.fullmatch(revision):
        raise ReleaseError('explicit_source_revision_required')
    def git(*args): return checked(['git', '-C', str(repository), *args], timeout=10)
    paths = git('ls-tree', '-r', '--name-only', revision, 'priv/repo/migrations').decode().splitlines()
    values = {}
    for path in paths:
        name = Path(path).name
        if path == 'priv/repo/migrations/.formatter.exs': continue
        if path != 'priv/repo/migrations/' + name or not MIGRATION.fullmatch(name):
            raise ReleaseError('source_migration_name_invalid')
        values[name] = hashlib.sha256(git('show', revision + ':' + path)).hexdigest()
    schema_hash(values)
    return values


def prepare(repository, manifests, floor, evidence_path, pending_owner_expansion=False, spec27_forward=False, spec46_forward=False, spec46_admin_forward=False, spec46_steering_forward=False, spec61_room_handoff_forward=False, spec63_game_transport_forward=False):
    if not isinstance(floor, str) or not REV.fullmatch(floor) or not 2 <= len(manifests) <= 4:
        raise ReleaseError('explicit_accepted_floor_and_artifacts_required')
    if sum([pending_owner_expansion, spec27_forward, spec46_forward, spec46_admin_forward, spec46_steering_forward, spec61_room_handoff_forward, spec63_game_transport_forward]) > 1: raise ReleaseError('select_one_reviewed_transition')
    forward = spec27_forward or spec46_forward or spec46_admin_forward or spec46_steering_forward or spec61_room_handoff_forward or spec63_game_transport_forward
    transition = SPEC63_GAME_TRANSPORT_FORWARD if spec63_game_transport_forward else SPEC61_ROOM_HANDOFF_FORWARD if spec61_room_handoff_forward else SPEC46_STEERING_FORWARD if spec46_steering_forward else SPEC46_ADMIN_FORWARD if spec46_admin_forward else SPEC46_FORWARD if spec46_forward else SPEC27_FORWARD
    if (spec46_forward or spec46_admin_forward or spec46_steering_forward or spec61_room_handoff_forward or spec63_game_transport_forward) and floor != SPEC46_FORWARD['security_floor_revision']: raise ReleaseError('spec46_review_baseline_required')
    if spec27_forward and floor != SPEC27_FORWARD['security_floor_revision']: raise ReleaseError('spec27_review_baseline_required')
    repository = Path(repository).resolve()
    def git(*args): return checked(['git', '-C', str(repository), *args], timeout=10)
    if git('status', '--porcelain').strip(): raise ReleaseError('commit_reviewed_source_before_admission')
    git('cat-file', '-e', floor + '^{commit}')
    values = [validate_manifest(read_json(path)) for path in manifests]
    for manifest in values:
        revision = manifest['source_revision']
        if not forward or not historical_forward(manifest, {'transition': transition}): git('merge-base', '--is-ancestor', floor, revision)
        if migration_schema(repository, revision) != manifest['schema_migrations']:
            raise ReleaseError('source_migration_hash_mismatch')
    selected = values[0]
    if pending_owner_expansion:
        selected = next((item for item in values if item['schema_migrations'].get(PENDING_OWNER_EXPANSION['migration']) == PENDING_OWNER_EXPANSION['migration_sha256']), None)
        if selected is None: raise ReleaseError('reviewed_pending_owner_expansion_required')
    if forward:
        selected = next((item for item in values if not historical_forward(item, {'transition': transition})), None)
        if selected is None: raise ReleaseError('reviewed_spec63_game_transport_artifact_required' if spec63_game_transport_forward else 'reviewed_spec61_room_handoff_artifact_required' if spec61_room_handoff_forward else 'reviewed_spec46_steering_forward_artifact_required' if spec46_steering_forward else 'reviewed_spec46_admin_forward_artifact_required' if spec46_admin_forward else 'reviewed_spec46_forward_artifact_required' if spec46_forward else 'reviewed_spec27_forward_artifact_required')
    schema = selected['schema_sha256']
    evidence = read_json(evidence_path)
    if not forward and (evidence.get('environment') != 'staging' or evidence.get('source_revisions') != [item['source_revision'] for item in values] or evidence.get('schema_sha256') != schema or evidence.get('checks') != {'auth_mfa': True, 'financial_replay': True, 'schema_data': True}):
        raise ReleaseError('complete_actual_local_compatibility_evidence_required')
    contract = {'format': 1, 'environment': 'staging', 'security_floor_revision': floor,
        'schema_migrations': selected['schema_migrations'], 'schema_sha256': schema,
        'artifacts': values, 'evidence_sha256': hashlib.sha256(Path(evidence_path).read_bytes()).hexdigest()}
    if pending_owner_expansion:
        if evidence.get('migration_expansion') != PENDING_OWNER_EXPANSION:
            raise ReleaseError('complete_actual_local_compatibility_evidence_required')
        contract.update(format=2, migration_expansion=PENDING_OWNER_EXPANSION.copy())
    if forward:
        contract.update(format=4 if spec46_forward or spec46_admin_forward or spec46_steering_forward or spec61_room_handoff_forward or spec63_game_transport_forward else 3, transition=transition)
        validate_contract(contract)
        try:
            predecessor = next(item for item in values if item['source_revision'] == transition['predecessor_revision'])
            targets = [item for item in values if not historical_forward(item, {'transition': transition})]
            if evidence.get('environment') != 'staging' or evidence.get('transition') != transition or evidence.get('artifacts') != [artifact_identity(item) for item in values]: raise ValueError()
            rehearsals = evidence['rehearsals']
            if not isinstance(rehearsals, list) or len(rehearsals) != len(targets): raise ValueError()
            for target, rehearsal in zip(targets, rehearsals):
                if rehearsal['predecessor'] != artifact_identity(predecessor) or rehearsal['target'] != artifact_identity(target) or not isinstance(rehearsal['checks'], dict) or set(rehearsal['checks']) != FORWARD_CHECKS or any(value is not True for value in rehearsal['checks'].values()): raise ValueError()
                if not isinstance(rehearsal['measurements'], dict) or not rehearsal['measurements']: raise ValueError()
        except (KeyError, TypeError, ValueError, StopIteration) as error:
            raise ReleaseError('complete_actual_local_forward_evidence_required') from error
    return validate_contract(contract)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repository', default='.')
    parser.add_argument('--floor', required=True)
    parser.add_argument('--evidence', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    transition = parser.add_mutually_exclusive_group()
    transition.add_argument('--spec63-game-transport-forward', action='store_true', help='Admit only exact a3 current29 to game-transport29; all historical binaries remain retention-only')
    transition.add_argument('--spec61-room-handoff-forward', action='store_true', help='Admit only exact current29 to room-handoff repair29; all historical binaries remain retention-only')
    transition.add_argument('--spec46-steering-forward', action='store_true', help='Admit only exact current28 to steering29; all historical binaries remain retention-only')
    transition.add_argument('--spec46-admin-forward', action='store_true', help='Admit only the exact combined snake and staging-admin expansion; predecessor binaries remain retention-only')
    transition.add_argument('--spec46-forward', action='store_true', help='Admit only the pinned snake schema expansion; all predecessor binaries remain retention-only')
    transition.add_argument('--spec27-forward', action='store_true', help='Admit only the pinned forward transition; historical images cannot start or roll back')
    transition.add_argument('--pending-owner-expansion', action='store_true', help='Admit only the reviewed consent expansion with explicit actual-image evidence')
    parser.add_argument('manifests', type=Path, nargs='+')
    args = parser.parse_args()
    value = prepare(args.repository, args.manifests, args.floor, args.evidence, pending_owner_expansion=args.pending_owner_expansion, spec27_forward=args.spec27_forward, spec46_forward=args.spec46_forward, spec46_admin_forward=args.spec46_admin_forward, spec46_steering_forward=args.spec46_steering_forward, spec61_room_handoff_forward=args.spec61_room_handoff_forward, spec63_game_transport_forward=args.spec63_game_transport_forward)
    atomic_json(args.output, value)
    print(json.dumps({'admitted_revisions': [item['source_revision'] for item in value['artifacts']],
                      'schema_sha256': value['schema_sha256'], 'evidence_sha256': value['evidence_sha256']}))


if __name__ == '__main__':
    try: main()
    except (ReleaseError, OSError, ValueError, subprocess.SubprocessError) as error:
        print('Staging compatibility admission refused: ' + (str(error) if isinstance(error, ReleaseError) else 'operator_failed'), file=sys.stderr)
        raise SystemExit(1)
