import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

function launch({environment = {}, defaults = '', candidate = false, command = 'metrics', captureArgument = false} = {}) {
  const root = mkdtempSync(join(tmpdir(), 'culebreo-local-guard-'));
  try {
    mkdirSync(join(root, 'deployment', 'benchmark'), {recursive: true});
    mkdirSync(join(root, 'bin'));
    const filename = candidate ? 'culebreo-candidate.sh' : 'culebreo-local.sh';
    const script = join(root, 'deployment', 'benchmark', filename);
    copyFileSync(new URL('../../deployment/benchmark/' + filename, import.meta.url), script);
    // A synthetic checkout never loads the operator's private defaults or Mix.
    writeFileSync(join(root, 'bin', 'e2e-mix'), '#!/usr/bin/env bash\nprintf "owned-launcher-called\\n"\nif [[ ${CAPTURE_LAST_ARGUMENT:-0} == 1 ]]; then printf "%s\\n" "${@: -1}"; fi\n', {mode: 0o700});
    if (defaults) writeFileSync(join(root, '.env.dev'), defaults, {mode: 0o600});
    return spawnSync('bash', [script, command], {cwd: root, encoding: 'utf8',
      env: {PATH: process.env.PATH, CAPTURE_LAST_ARGUMENT: captureArgument ? '1' : '0', E2E_DATABASE: candidate ? 'juegamuchachon_e2e_spec97_i107' : 'juegamuchachon_e2e_spec97_i98', E2E_PORT: '4498',
        BENCHMARK_RUN_ID: '00000000-0000-4000-8000-000000000098', ...environment}});
  } finally {rmSync(root, {recursive: true, force: true});}
}

function refused(result) {
  assert.notEqual(result.status, 0, 'unsafe replay must stop before the application launcher');
  assert.equal(result.stdout.includes('owned-launcher-called'), false);
}

test('local replay refuses inherited clock and internal fixture harnesses', () => {
  for (const name of ['E2E_SNAKE_PREVIEW', 'E2E_INTERNAL_FIXTURE']) {
    for (const value of ['1', 'invalid']) refused(launch({environment: {[name]: value}}));
  }
});

test('local replay refuses harness overrides loaded from synthetic development defaults', () => {
  for (const name of ['E2E_SNAKE_PREVIEW', 'E2E_INTERNAL_FIXTURE'])
    refused(launch({environment: {[name]: '0'}, defaults: `${name}=1\n`}));
});

test('local replay refuses foreign and conflicting selected database or port defaults', () => {
  for (const defaults of ['E2E_DATABASE=juegamuchachon_dev\n',
    'E2E_DATABASE=juegamuchachon_e2e_other\n',
    'E2E_DATABASE=juegamuchachon_e2e_spec97_i98_other\n',
    'E2E_PORT=4499\n', 'E2E_PORT=65536\n']) refused(launch({defaults}));
});

test('local replay refuses development defaults that redirect its selected ownership cohort', () => {
  refused(launch({defaults: 'BENCHMARK_RUN_ID=00000000-0000-4000-8000-000000000099\n'}));
});

test('local replay accepts matching owned targets and ordinary harness defaults', () => {
  for (const defaults of ['', 'E2E_DATABASE=juegamuchachon_e2e_spec97_i98\nE2E_PORT=4498\nE2E_SNAKE_PREVIEW=0\nE2E_INTERNAL_FIXTURE=0\n']) {
    const result = launch({defaults});
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), 'owned-launcher-called');
  }
});


test('candidate replay has its own exact owned target and retains every inherited harness/default guard', () => {
  const valid = launch({candidate: true});
  assert.equal(valid.status, 0, valid.stderr);
  assert.equal(valid.stdout.trim(), 'owned-launcher-called');
  for (const environment of [{E2E_DATABASE: 'juegamuchachon_e2e_spec97_i98'},
    {E2E_DATABASE: 'juegamuchachon_dev'}, {E2E_PORT: '65536'}, {E2E_SNAKE_PREVIEW: '1'},
    {E2E_INTERNAL_FIXTURE: '1'}, {CULEBREO_LOCAL_PROFILE: 'latest'}]) refused(launch({candidate: true, environment}));
  for (const defaults of ['E2E_SNAKE_PREVIEW=1\n', 'E2E_INTERNAL_FIXTURE=1\n',
    'E2E_DATABASE=juegamuchachon_e2e_spec97_i107_other\n', 'E2E_PORT=4499\n',
    'BENCHMARK_RUN_ID=00000000-0000-4000-8000-000000000099\n', 'CULEBREO_LOCAL_PROFILE=latest\n'])
    refused(launch({candidate: true, defaults}));
});


test('candidate growth readback dispatches its distinct owned candidate reader before any300s candidate run', () => {
  const result = launch({candidate: true, command: 'growth_verify', captureArgument: true});
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /deployment\/benchmark\/culebreo-candidate-growth-verify\.exs/);
  assert.doesNotMatch(result.stdout, /deployment\/benchmark\/culebreo-growth-verify\.exs/);
});

for(const [selection,action] of [['feedback-0.5.0','snake_candidate'],['feedback-0.5.1','snake_camera'],['feedback-0.5.2','snake_display']])test(`${selection} wrapper selects its exact preparation/open/invariant command`,()=>{
 for(const [command,suffix]of [['snake_prepare','prepare'],['snake_open','open'],['snake_invariants','invariants']]) {
  const result=launch({candidate:true,environment:{CULEBREO_LOCAL_PROFILE:selection},command,captureArgument:true});
  assert.equal(result.status,0,result.stderr);assert.match(result.stdout,new RegExp(`Operator.run\\(:${action}_${suffix},`));
 }
 refused(launch({candidate:true,environment:{CULEBREO_LOCAL_PROFILE:selection},defaults:'CULEBREO_LOCAL_PROFILE=feedback-0.5.3\n'}));
});
