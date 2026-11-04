"""Exact combined Snake/admin admission; fixtures are never actual-image evidence."""
from copy import deepcopy
import hashlib
import json
import subprocess
import sys
import unittest
from unittest.mock import patch

from deployment.staging import compatibility, release
import test_spec46_forward as snake

ADMIN_MIGRATION = '20261104010000_allow_multiple_administrators.exs'
ADMIN_HASH = '6880223cdb7cd9a2f604b348c9c254c44bea5aa441f49b9ef2b9e4e5732b13a6'
SCHEMA_HASH = '448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1'
ADDITIONS = {**snake.ADDITIONS, ADMIN_MIGRATION: ADMIN_HASH}
EXPECTED = {**deepcopy(release.SPEC46_FORWARD), 'kind': 'spec46_snake_admin_forward_v1',
            'additions': ADDITIONS, 'schema_sha256': SCHEMA_HASH}
snake_contract = snake.contract


def contract(new):
    value = snake_contract(new)
    value['transition'] = deepcopy(EXPECTED)
    return value


class AdminContractTests(unittest.TestCase):
    def test_exact_reviewed_28_migration_contract_is_accepted(self):
        new = deepcopy(snake.PREDECESSOR)
        new.update(source_revision='d' * 40, image_reference='juegamuchachon/staging:' + 'd' * 40,
                   docker_image_id='sha256:' + 'd' * 64, buildkit_export_digest='sha256:' + 'd' * 64)
        new['schema_migrations'].update(ADDITIONS)
        new['schema_sha256'] = release.schema_hash(new['schema_migrations'])
        self.assertEqual(new['schema_sha256'], SCHEMA_HASH)
        self.assertEqual(release.validate_contract(contract(new))['transition'], EXPECTED)


class AdminFixture:
    def setUp(self):
        for name, value in [('ADDITIONS', ADDITIONS), ('contract', contract)]:
            replacement = patch.object(snake, name, value)
            replacement.start(); self.addCleanup(replacement.stop)
        super().setUp()


class AdminForwardReleaseTests(AdminFixture, snake.SnakeForwardReleaseTests):
    def test_pins_all_game_migrations_and_stronger_security_floor(self):
        self.assertEqual(len(self.new['schema_migrations']), 28)
        self.assertEqual(release.SPEC46_ADMIN_FORWARD, EXPECTED)
        self.assertEqual(hashlib.sha256((snake.ROOT / 'priv/repo/migrations' / ADMIN_MIGRATION).read_bytes()).hexdigest(), ADMIN_HASH)
        self.assertEqual(self.new['schema_sha256'], SCHEMA_HASH)
        for mutation in ['base', 'addition', 'admin', 'extra', 'floor', 'history', 'family', 'kind']:
            value = deepcopy(self.contract)
            if mutation == 'base': value['schema_migrations'][next(iter(snake.PREDECESSOR['schema_migrations']))] = 'a' * 64
            elif mutation == 'addition': value['schema_migrations'][next(iter(ADDITIONS))] = 'a' * 64
            elif mutation == 'admin': value['schema_migrations'][ADMIN_MIGRATION] = 'a' * 64
            elif mutation == 'extra': value['schema_migrations']['20990101000000_unknown.exs'] = 'a' * 64
            elif mutation == 'floor': value['security_floor_revision'] = 'a' * 40
            elif mutation == 'history': value['artifacts'][0]['archive_sha256'] = 'a' * 64
            elif mutation == 'family': value['transition'] = deepcopy(release.SPEC46_FORWARD)
            else: value['transition']['kind'] = 'unreviewed_admin_transition'
            value['schema_sha256'] = release.schema_hash(value['schema_migrations'])
            with self.subTest(mutation=mutation), self.assertRaises(release.ReleaseError):
                release.validate_contract(value)


class AdminForwardDockerTests(AdminFixture, snake.SnakeForwardDockerTests):
    pass


class AdminForwardAdmissionTests(AdminFixture, snake.SnakeForwardAdmissionTests):
    source_revision = '7a9642fd0caa9e2b5b0253f0f916e2641621b55a'
    missing_target_error = 'reviewed_spec46_admin_forward_artifact_required'

    def prepare(self):
        return compatibility.prepare(self.repo, self.paths, snake.FLOOR, self.evidence, spec46_admin_forward=True)

    def test_both_snake_families_require_their_explicit_selector_and_exact_schema(self):
        with self.assertRaises(release.ReleaseError):
            compatibility.prepare(self.repo, self.paths, snake.FLOOR, self.evidence, spec46_forward=True)
        value = deepcopy(self.new)
        value['schema_migrations'].pop(ADMIN_MIGRATION)
        value['schema_sha256'] = release.schema_hash(value['schema_migrations'])
        self.paths[-1].write_text(json.dumps(value))
        with self.assertRaises(release.ReleaseError): self.prepare()

    def test_new_selector_cannot_be_combined_with_any_existing_transition(self):
        for other in ['spec46_forward', 'spec27_forward', 'pending_owner_expansion']:
            with self.subTest(other=other), self.assertRaisesRegex(release.ReleaseError, 'select_one_reviewed_transition'):
                compatibility.prepare(self.repo, self.paths, snake.FLOOR, self.evidence,
                                      spec46_admin_forward=True, **{other: True})
        args = [sys.executable, str(snake.ROOT / 'deployment/staging/compatibility.py'),
                '--floor', snake.FLOOR, '--evidence', str(self.evidence), '--output', str(self.root / 'out.json'),
                '--spec46-admin-forward', '--spec46-forward', *map(str, self.paths)]
        completed = subprocess.run(args, capture_output=True, text=True)
        self.assertEqual(completed.returncode, 2)
        self.assertIn('not allowed with argument', completed.stderr)

    def test_new_selector_requires_original_immutable_spec46_floor(self):
        with self.assertRaisesRegex(release.ReleaseError, 'spec46_review_baseline_required'):
            compatibility.prepare(self.repo, self.paths, 'a' * 40, self.evidence, spec46_admin_forward=True)


if __name__ == '__main__': unittest.main()
