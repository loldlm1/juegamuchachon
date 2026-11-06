import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

// Execute the actual guarded launcher. The mix stand-in evaluates its Elixir
// setup and observes the configured workers immediately before application boot,
// so no browser, database, recovery or settlement process starts in this probe.
const root = resolve(import.meta.dirname, '../..');
const directory = mkdtempSync(join(tmpdir(), 'ranking-e2e-controls-'));
const database = `juegamuchachon_e2e_spec97_controls_${process.pid}`;
try {
  writeFileSync(join(directory, 'mix'), `#!/usr/bin/env node
const {spawnSync} = require('node:child_process');
const args = process.argv.slice(2);
const expression = args[args.indexOf('-e') + 1];
const start = '; {:ok, _} = Application.ensure_all_started(:juegamuchachon)';
if (!expression?.endsWith(start)) process.exit(99);
const observed = expression.slice(0, -start.length) + '; IO.puts("WORKERS:" <> to_string(Application.fetch_env!(:juegamuchachon, :game_recovery_enabled)) <> ":" <> to_string(Application.fetch_env!(:juegamuchachon, :settlement_worker_enabled)))';
const result = spawnSync('elixir', ['-r', 'test/e2e/support/snake_harness.ex', '-e', observed], {encoding: 'utf8'});
process.stdout.write(result.stdout || '');
process.exit(result.status ?? 99);
`, {mode: 0o700});
  const environment = {...process.env, PATH: `${directory}:${process.env.PATH}`, E2E_DATABASE: database,
    E2E_SNAKE_PREVIEW: '1', E2E_INTERNAL_FIXTURE: '0'};
  delete environment.E2E_RECOVERY;
  delete environment.E2E_SETTLEMENT_WORKER;
  const failures = [];
  for (const [name, selected, expected] of [
    ['defaults', {}, 'WORKERS:true:true'],
    ['explicit isolated read fixture', {E2E_RECOVERY: '0', E2E_SETTLEMENT_WORKER: '0'}, 'WORKERS:false:false'],
    ['separate recovery', {E2E_RECOVERY: '0'}, 'WORKERS:false:true'],
    ['invalid recovery', {E2E_RECOVERY: '2'}, null],
    ['invalid settlement', {E2E_SETTLEMENT_WORKER: 'false'}, null],
    ['owned database guard', {E2E_DATABASE: 'not_an_owned_database'}, null],
  ]) {
    const result = spawnSync('bin/e2e-mix', ['phx.server'], {cwd: root, env: {...environment, ...selected}, encoding: 'utf8'});
    try {
      if (expected) {
        assert.equal(result.status, 0, `${name}: launcher failed`);
        assert.ok(result.stdout.includes(expected), `${name}: worker configuration differs`);
      } else {
        assert.equal(result.status, 1, `${name}: unsafe option was accepted`);
        assert.ok(!result.stdout.includes('WORKERS:'), `${name}: application setup was reached`);
      }
    } catch (error) { failures.push(error.message); }
  }
  assert.deepEqual(failures, [], 'E2E worker controls failed');
  console.log('E2E_WORKER_CONTROLS 6/6 PASS');
} finally {
  rmSync(directory, {recursive: true, force: true});
  rmSync(join(tmpdir(), `${database}_snake_clock`), {force: true});
}
