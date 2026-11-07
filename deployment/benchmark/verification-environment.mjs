// Read-only metadata for the process running a check; never collects credentials or host identifiers.
import {readFileSync} from 'node:fs';
import {availableParallelism, cpus, platform, release} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const read = path => {try {return readFileSync(path, 'utf8');} catch {return null;}};
const minimum = values => values.length ? Math.min(...values) : null;

export function verificationEnvironment({procRoot = '/proc', cgroupRoot = '/sys/fs/cgroup', role = 'test-driver'} = {}) {
  const info = read(join(procRoot, 'meminfo')) || '';
  const memory = key => {
    const match = info.match(new RegExp(`^${key}:\\s+(\\d+) kB$`, 'm'));
    return match ? Number(match[1]) * 1024 : null;
  };
  const limits = {status: 'unavailable', ancestors_complete: false,
    cpu_quota_cores_upper_bound: null, memory_bytes_upper_bound: null};
  const membership = read(join(procRoot, 'self/cgroup'))?.match(/^0::(\/.*)$/m)?.[1];
  const parts = membership?.split('/').filter(Boolean);
  if (parts && !parts.some(part => part === '..' || part === '.')) {
    const quotas = [], memories = [];
    let complete = true;
    for (let depth = parts.length; depth >= 0; depth--) {
      const scope = join(cgroupRoot, ...parts.slice(0, depth));
      const cpu = read(join(scope, 'cpu.max'))?.trim().match(/^(max|\d+) ([1-9]\d*)$/);
      const mem = read(join(scope, 'memory.max'))?.trim();
      if (!cpu || !/^(max|\d+)$/.test(mem || '')) complete = false;
      if (cpu && cpu[1] !== 'max') quotas.push(Number(cpu[1]) / Number(cpu[2]));
      if (mem && /^\d+$/.test(mem)) memories.push(Number(mem));
    }
    Object.assign(limits, {status: 'cgroup-v2', ancestors_complete: complete,
      cpu_quota_cores_upper_bound: minimum(quotas), memory_bytes_upper_bound: minimum(memories)});
  }
  return {
    schema: 'jm-verification-environment-v1', observed_at_utc: new Date().toISOString(), role,
    os: {platform: platform(), kernel: release()}, runtime: {node: process.version},
    cpu: {model: read(join(procRoot, 'cpuinfo'))?.match(/^model name\s*:\s*(.+)$/m)?.[1] || null,
      logical_cpus: cpus().length, available_parallelism: availableParallelism(),
      affinity: read(join(procRoot, 'self/status'))?.match(/^Cpus_allowed_list:\s*([\d,-]+)$/m)?.[1] || null},
    memory: {kernel_visible_bytes: memory('MemTotal'), available_bytes: memory('MemAvailable')},
    limits, installed_ram_bytes: null, browser_renderer: null,
    limitations: ['Metadata identifies this process only; collect each remote/container role separately.',
      'Null values are unknown or no finite constraint observed; inspect ancestors_complete.',
      'Kernel-visible memory is not installed DIMM capacity.',
      'GPU acceleration, actual browser renderer, competing load and slowdown cause are not established.'],
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const role = process.argv[2] || 'test-driver';
  if (!['test-driver', 'browser', 'backend', 'database'].includes(role)) {
    process.stderr.write('Choose test-driver, browser, backend or database.\n');
    process.exitCode = 1;
  } else process.stdout.write(JSON.stringify(verificationEnvironment({role}), null, 2) + '\n');
}
