"""Exact snake update admission. Synthetic fixtures below are not image evidence."""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from deployment.staging import compatibility, release
import test_spec27_forward as previous
from test_staging_release import artifact

ROOT = Path(__file__).resolve().parents[2]
PREDECESSOR = json.loads((ROOT / 'docs/work/spec27/issue-44-compatibility.json').read_text())['artifacts'][-1]
HISTORY = [previous.OLD, previous.HISTORY[0]]
FLOOR = 'fca48744c6aab723843178d94300b40856eb6285'
ADDITIONS = {p.name: hashlib.sha256(p.read_bytes()).hexdigest()
             for p in (ROOT / 'priv/repo/migrations').glob('20261103*.exs') if p.name[:14] > '20261103000000'}


def contract(new):
    return {'format': 4, 'environment': 'staging', 'security_floor_revision': FLOOR,
            'schema_migrations': new['schema_migrations'], 'schema_sha256': new['schema_sha256'],
            'transition': deepcopy(getattr(release, 'SPEC46_FORWARD', {})),
            'artifacts': [deepcopy(PREDECESSOR), *deepcopy(HISTORY), new], 'evidence_sha256': 'a' * 64}


class SnakeForwardReleaseTests(previous.ForwardReleaseTests):
    historical_error = 'spec46_forward_only_historical_artifact'
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name); self.profile = release.Profile(self.root / 'install', self.root / 'state')
        self.profile.incoming.mkdir(parents=True, mode=0o700); self.profile.directory.mkdir(mode=0o700)
        self.new, self.archive = artifact(self.root, 'd')
        schema = {**PREDECESSOR['schema_migrations'], **ADDITIONS}
        self.new.update(schema_migrations=schema, schema_sha256=release.schema_hash(schema))
        self.contract = contract(self.new)
        for name, value in [('OLD', PREDECESSOR), ('HISTORY', HISTORY), ('ADDITIONS', ADDITIONS)]:
            replacement = patch.object(previous, name, value); replacement.start(); self.addCleanup(replacement.stop)
        self.engine = previous.ForwardEngine()
        for manifest in self.contract['artifacts']: self.engine.images[manifest['docker_image_id']] = deepcopy(manifest)
        self.manager = release.Manager(self.profile, self.engine, self.contract)
        self.initial = {'format': 1, 'phase': 'active', 'current': {'manifest': deepcopy(PREDECESSOR), 'known_good': True},
                        'previous': [{'manifest': deepcopy(m), 'known_good': True} for m in HISTORY],
                        'candidate': None, 'retired': []}
        self.manager.save(deepcopy(self.initial))

    def test_pins_all_game_migrations_and_stronger_security_floor(self):
        self.assertEqual(len(self.new['schema_migrations']), 27)
        self.assertEqual(release.SPEC46_FORWARD['additions'], ADDITIONS)
        for mutation in ['base', 'addition', 'extra', 'floor', 'predecessor']:
            value = deepcopy(self.contract)
            if mutation == 'base':
                name = next(iter(PREDECESSOR['schema_migrations'])); value['schema_migrations'][name] = 'a' * 64
            elif mutation == 'addition': value['schema_migrations'][next(iter(ADDITIONS))] = 'a' * 64
            elif mutation == 'extra': value['schema_migrations']['20990101000000_unknown.exs'] = 'a' * 64
            elif mutation == 'floor': value['security_floor_revision'] = previous.BASELINE
            else: value['artifacts'][0]['image_config_digest'] = 'sha256:' + 'a' * 64
            value['schema_sha256'] = release.schema_hash(value['schema_migrations'])
            with self.subTest(mutation=mutation), self.assertRaises(release.ReleaseError): release.validate_contract(value)


class SnakeForwardDockerTests(previous.ForwardDockerBoundaryTests):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup); self.root = Path(self.temp.name)
        self.new, _ = artifact(self.root, 'd')
        schema = {**PREDECESSOR['schema_migrations'], **ADDITIONS}
        self.new.update(schema_migrations=schema, schema_sha256=release.schema_hash(schema))
        self.contract = contract(self.new)
        for name, value in [('OLD', PREDECESSOR), ('HISTORY', HISTORY), ('ADDITIONS', ADDITIONS)]:
            replacement = patch.object(previous, name, value); replacement.start(); self.addCleanup(replacement.stop)
        self.backend = release.DockerBackend(release.Profile(self.root / 'install', self.root / 'state'))
        self.backend.contract = self.contract


class SnakeForwardAdmissionTests(previous.ForwardAdmissionTests):
    # The legacy selector is permanently the original27-migration family.
    source_revision = '990b8b202c27c5f95e7f3ff081d757fe41a610d8'
    missing_target_error = 'reviewed_spec46_forward_artifact_required'

    def setUp(self):
        super().setUp()
        for name, value in [('OLD', PREDECESSOR), ('HISTORY', HISTORY), ('ADDITIONS', ADDITIONS)]:
            replacement = patch.object(previous, name, value); replacement.start(); self.addCleanup(replacement.stop)
        self.contract = contract(self.new)
        self.paths = []
        for i, value in enumerate(self.contract['artifacts']):
            path = self.root / f'{i}.json'; path.write_text(json.dumps(value)); path.chmod(0o600); self.paths.append(path)
        self.report = {'environment': 'staging', 'transition': self.contract['transition'],
                       'artifacts': [previous.identity(m) for m in self.contract['artifacts']],
                       'rehearsals': [{'predecessor': previous.identity(PREDECESSOR), 'target': previous.identity(self.new),
                           'checks': {k: True for k in release.FORWARD_CHECKS},
                           'measurements': {'fixture': 'Synthetic unit test only; never actual-image evidence'}}]}
        self.write_report()

    def prepare(self):
        return compatibility.prepare(self.repo, self.paths, FLOOR, self.evidence, spec46_forward=True)

    def test_real_divergent_historical_source_is_retention_only_without_lowering_floor(self):
        result = self.prepare()
        self.assertEqual(result['format'], 4); self.assertEqual(result['security_floor_revision'], FLOOR)
        self.assertEqual(result['artifacts'], self.contract['artifacts'])


if __name__ == '__main__': unittest.main()
