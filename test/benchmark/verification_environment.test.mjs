import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {verificationEnvironment} from '../../deployment/benchmark/verification-environment.mjs';

function fixture(t, membership = '0::/slice/task') {
  const root = mkdtempSync(join(tmpdir(), 'jm-host-test-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const procRoot = join(root, 'proc'), cgroupRoot = join(root, 'cgroup');
  mkdirSync(join(procRoot, 'self'), {recursive: true});
  mkdirSync(join(cgroupRoot, 'slice/task'), {recursive: true});
  writeFileSync(join(procRoot, 'self/cgroup'), membership);
  writeFileSync(join(procRoot, 'cpuinfo'), 'model name\t: Fixture CPU\n');
  writeFileSync(join(procRoot, 'meminfo'), 'MemTotal: 8388608 kB\nMemAvailable: 4194304 kB\n');
  return {procRoot, cgroupRoot};
}

test('a host snapshot includes inherited quotas even when its own group says max', t => {
  const paths = fixture(t);
  for (const scope of ['', 'slice', 'slice/task']) {
    writeFileSync(join(paths.cgroupRoot, scope, 'cpu.max'), scope === 'slice' ? '50000 100000' : 'max 100000');
    writeFileSync(join(paths.cgroupRoot, scope, 'memory.max'), scope === 'slice' ? '1073741824' : 'max');
  }
  const report = verificationEnvironment({...paths, role: 'test-driver'});
  assert.equal(report.cpu.model, 'Fixture CPU');
  assert.equal(report.memory.kernel_visible_bytes, 8589934592);
  assert.equal(report.memory.available_bytes, 4294967296);
  assert.equal(report.limits.cpu_quota_cores_upper_bound, 0.5);
  assert.equal(report.limits.memory_bytes_upper_bound, 1073741824);
  assert.equal(report.limits.ancestors_complete, true);
  assert.equal(report.role, 'test-driver');
  assert.equal(report.browser_renderer, null);
  assert.equal(report.installed_ram_bytes, null);
});

test('unreadable ancestors stay explicitly incomplete rather than claiming unlimited resources', t => {
  const paths = fixture(t);
  writeFileSync(join(paths.cgroupRoot, 'slice/task/cpu.max'), 'max 100000');
  writeFileSync(join(paths.cgroupRoot, 'slice/task/memory.max'), 'max');
  const report = verificationEnvironment(paths);
  assert.equal(report.limits.ancestors_complete, false);
  assert.equal(report.limits.cpu_quota_cores_upper_bound, null);
  assert.equal(report.limits.memory_bytes_upper_bound, null);
});

test('a namespace path escaping the cgroup mount is unavailable', t => {
  const report = verificationEnvironment(fixture(t, '0::/../../outside'));
  assert.equal(report.limits.status, 'unavailable');
  assert.equal(report.limits.ancestors_complete, false);
});

test('unsupported cgroups and missing Linux data stay unknown without disclosing identifiers', t => {
  const paths = fixture(t, '4:cpu:/legacy');
  rmSync(join(paths.procRoot, 'cpuinfo'));
  rmSync(join(paths.procRoot, 'meminfo'));
  const report = verificationEnvironment({...paths, role: 'backend'});
  assert.equal(report.cpu.model, null);
  assert.equal(report.memory.kernel_visible_bytes, null);
  assert.equal(report.limits.status, 'unavailable');
  for (const forbidden of ['hostname', 'username', 'environment_variables', 'serial', 'machine_id', paths.procRoot])
    assert.equal(JSON.stringify(report).includes(forbidden), false);
});
