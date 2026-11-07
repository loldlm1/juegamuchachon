import {lstatSync, readdirSync, openSync, fstatSync, writeSync, closeSync, renameSync, readFileSync} from 'node:fs';
import {resolve, join, parse, dirname} from 'node:path';

const names = new Set(['native.bin', 'main.bin', 'peer.bin', 'native.bin.next', 'main.bin.next', 'peer.bin.next']);
const base = '4586e36a4ef6852eae0d994443669f18c11010bf';
const requireValue = value => {if (!value) throw new Error('producer_export_unavailable');};
function namespace(c) {
  requireValue(typeof c.root === 'string' && c.root.length <= 1024 && resolve(c.root) === c.root);
  requireValue(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(c.run));
  requireValue(c.directory === join(c.root, c.run));
  const uid = process.getuid();
  for (const path of [c.root, c.directory]) {
    const s = lstatSync(path); requireValue(s.isDirectory() && s.uid === uid && (s.mode & 0o777) === 0o700);
  }
  for (let p = c.directory; ; p = dirname(p)) {
    requireValue(lstatSync(p).isDirectory()); if (p === parse(p).root) break;
  }
  requireValue(readdirSync(c.directory).every(name => names.has(name)));
}
function privateFile(path) {
  const s = lstatSync(path);
  requireValue(s.isFile() && s.uid === process.getuid() && (s.mode & 0o777) === 0o600 && s.nlink === 1);
  return s;
}
function header(bytes) {
  requireValue(bytes.byteLength >= 4096 && bytes.byteLength <= 200704);
  return JSON.parse(new TextDecoder().decode(bytes.subarray(0, 4096)).trim());
}
function binding(h, c) {
  requireValue(h.schema === 'jm-producer-capture-v1' && h.role === c.role && h.source === c.source &&
    h.base === base && h.binding === c.binding && h.header_bytes === 4096 && h.row_bytes === 24);
}

// Called separately after ordinary browser collection, before closing its page.
// The caller receives a generic failure; neither raw errors nor paths/IDs enter reports.
export function exportBrowserCapture(c, bytes) {
  let fd;
  try {
    requireValue(c && ['main', 'peer'].includes(c.role) && /^[a-f0-9]{64}$/.test(c.binding) && /^[a-f0-9]{40}$/.test(c.source));
    requireValue(bytes instanceof Uint8Array);
    const h = header(bytes); binding(h, c);
    requireValue(h.capacity === 8192 && Number.isInteger(h.stored) && h.stored >= 0 && h.stored <= 8192);
    requireValue(bytes.byteLength === 4096 + h.stored * 24);
    namespace(c);
    const final = join(c.directory, `${c.role}.bin`), next = final + '.next';
    const initialStat = privateFile(final); requireValue(initialStat.size === 4096);
    const initial = header(readFileSync(final)); binding(initial, c);
    requireValue(initial.unfinished === true && initial.complete === false);
    fd = openSync(next, 'wx', 0o600);
    const created = fstatSync(fd);
    requireValue(created.isFile() && created.uid === process.getuid() && (created.mode & 0o777) === 0o600 && created.nlink === 1);
    for (let offset = 0; offset < bytes.byteLength;) {
      const length = Math.min(4096, bytes.byteLength - offset);
      const n = writeSync(fd, bytes, offset, length); requireValue(n > 0); offset += n;
    }
    closeSync(fd); fd = undefined;
    namespace(c);
    const current = privateFile(final), staged = privateFile(next);
    requireValue(current.ino === initialStat.ino && current.dev === initialStat.dev && current.size === 4096);
    requireValue(staged.ino === created.ino && staged.dev === created.dev && staged.size === bytes.byteLength);
    renameSync(next, final);
    return {ok: true};
  } catch {return {ok: false, reason: 'unavailable'};}
  finally {if (fd !== undefined) {try {closeSync(fd);} catch {}}}
}
