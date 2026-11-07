// Private replay-only numeric capture. These clocks describe listener/probe
// callbacks, never product incorporation, presentation or network-only delay.
export function createProducerCapture(config, clock = () => performance.now()) {
  if (!config || !['main', 'peer'].includes(config.role) ||
      !/^[a-f0-9]{64}$/.test(config.binding) || !/^[a-f0-9]{40}$/.test(config.source) ||
      Object.keys(config).sort().join(',') !== 'binding,role,source') throw new Error('invalid_producer_capture');
  const data = new Uint32Array(8192 * 6), view = new DataView(data.buffer);
  const missing = 0xffffffffffffffffn, max = 0xffffffff;
  let attempted = 0, stored = 0, overflow = 0, missingRows = 0, errors = 0, saturation = 0;
  let closed = false, active = false, entry = null, elapsed = null, flags = 0, previous = -1;
  const increment = value => {if (value >= max) {saturation = 1; return max;} return value + 1;};
  const read = () => {try {const n = clock(); if (Number.isFinite(n) && n >= 0) return n;}
    catch {} errors = increment(errors); return null;};
  const origin = read();
  const stamp = at => {
    if (at === null || origin === null || at < origin) return missing;
    const us = Math.floor((at - origin) * 1000);
    if (!Number.isSafeInteger(us) || us < 0) {errors = increment(errors); return missing;}
    return BigInt(us);
  };
  function abandon() {if (active && elapsed !== null) missingRows = increment(missingRows); active = false;}
  return {
    entry() {if (closed) return false; abandon(); active = true; entry = read(); elapsed = null; flags = 0; return true;},
    decoded(value, terminal) {
      if (closed || !active) return;
      if (!Number.isInteger(value) || value < 0 || value > max || typeof terminal !== 'boolean') {errors = increment(errors); return;}
      elapsed = value; flags = (terminal ? 16 : 0) | (value < previous ? 2 : value === previous ? 4 : 0);
      previous = Math.max(previous, value);
    },
    canonical(accepted) {if (!closed && active && elapsed !== null) flags |= accepted === true ? 1 : 2;},
    error() {if (!closed) {errors = increment(errors); flags |= 8;}},
    finalize(accepted) {
      if (closed || !active) return;
      active = false;
      if (elapsed === null) return;
      if (accepted !== true) flags = (flags & ~1) | 2;
      const acceptedAt = read(), start = stamp(entry), end = stamp(acceptedAt);
      attempted = increment(attempted);
      if (attempted > 8192) {overflow = increment(overflow); return;}
      if (start === missing || end === missing) missingRows = increment(missingRows);
      const offset = stored * 24, slot = config.role === 'main' ? 1 : 2;
      const w0 = (BigInt(elapsed) << 32n) | BigInt((attempted << 12) | (flags << 6) | (slot << 4) | 8);
      view.setBigUint64(offset + 8, start, true); view.setBigUint64(offset + 16, end, true);
      view.setBigUint64(offset, w0, true); stored++;
    },
    seal() {
      if (!closed) {abandon(); closed = true;}
      const complete = attempted === stored && overflow === 0 && missingRows === 0 && errors === 0 && saturation === 0;
      const header = {schema: 'jm-producer-capture-v1', role: config.role, source: config.source,
        base: '4586e36a4ef6852eae0d994443669f18c11010bf', binding: config.binding,
        capacity: 8192, header_bytes: 4096, row_bytes: 24, attempted, stored, overflow,
        missing: missingRows, errors, saturation, complete, unfinished: !complete,
        backing_bytes: data.byteLength, quantum_us: 1, tick_quantum_us: 1000};
      const encoded = new TextEncoder().encode(JSON.stringify(header));
      if (encoded.length > 4096) throw new Error('producer_header_overflow');
      const result = new Uint8Array(4096 + stored * 24); result.fill(32, 0, 4096); result.set(encoded);
      result.set(new Uint8Array(data.buffer, 0, stored * 24), 4096);
      return result;
    }
  };
}
