// Component-only diagnostic. Numeric aggregates/first-gap joins, never traffic or pixels.
// Phase enums: 0 native RAF interval, 1 outer clear interval, 2 callback→clear,
// 3 clear-wrapper duration, 4 clear-return→restore-entry Canvas-call span,
// 5 restore chain (native + primary/local probes), 6 callback total,
// 7 restore-return→callback-exit, 8 prior callback exit→entry,
// 9 finite signed entry−native timestamp offset (not a duration).
// All diagnostic clock/wrapper overhead is included; no subtraction/cause inference.
export function createFramePhases({block = 0, page = 0, warm = 60, measured = 120, gap = 30.044} = {}) {
  if (![block, page, warm, measured].every(Number.isSafeInteger) || block < 0 || block > 7 || page < 0 || page > 1 ||
      warm < 0 || warm > 60 || measured < 1 || measured > 180 || !Number.isFinite(gap) || gap <= 0)
    throw new Error('bounded_frame_phase_configuration_required');
  const bounds = [.05, .1, .2, .5, 1, 2, 4, 8, 12, 16, 20, 25, 30.044, 34, 40, 50, 75, 100, 150, 250, 500, 1000, null];
  const offsetBounds = [...bounds.slice(0, -1).map(n => -n).reverse(), 0, ...bounds];
  const histogram = phase => ({count: 0, sum: 0, min: null, max: null, negative_count: 0,
    bins: (phase === 9 ? offsetBounds : bounds).map(() => 0)});
  const groups = [0, 1].map(() => Array.from({length: 10}, (_, phase) => histogram(phase)));
  const negativeOffsets = [];
  const counts = {callbacks: 0, draws: 0, warm: 0, measured: 0, callbacks_without_draw: 0,
    invalid: 0, missing: 0, double_draw: 0, overflow: 0, incomplete: 0};
  const gaps = [[], []], gapCounts = [0, 0], rings = [[], []], triggered = [false, false];
  let frame = null, lastNative = null, lastClear = null, lastExit = null;
  const finite = value => Number.isFinite(value) && value >= 0;
  const add = (group, phase, value) => {
    if (!(phase === 9 ? Number.isFinite(value) : finite(value))) {counts.invalid++; return;}
    const h = groups[group][phase]; h.count++; h.sum += value;
    h.min = Math.min(h.min ?? value, value); h.max = Math.max(h.max ?? value, value);
    if (value < 0) h.negative_count++;
    h.bins[(phase === 9 ? offsetBounds : bounds).findIndex(bound => bound === null || value <= bound)]++;
  };
  const stamp = (key, at) => {
    if (!frame || !finite(at) || at < frame.entry || frame[key] !== null) {counts.invalid++; return false;}
    frame[key] = at; return true;
  };
  return {
    enter(timestamp, at) {
      counts.callbacks++;
      if (frame) {counts.invalid++; counts.missing++;}
      if (counts.callbacks > 512) {counts.overflow++; frame = null; return;}
      if (!finite(timestamp) || !finite(at)) counts.invalid++;
      frame = {ordinal: counts.callbacks, timestamp, entry: at, clear: null, clearEnd: null, restore: null, restoreEnd: null, draw: null, interval: null};
    },
    clearBefore(at) {
      if (frame?.clear !== null && frame?.clear !== undefined) {counts.double_draw++; counts.invalid++; return;}
      counts.draws++;
      if (counts.draws > warm + measured) counts.overflow++;
      else if (counts.draws <= warm) counts.warm++; else counts.measured++;
      if (!stamp('clear', at)) {counts.missing++; return;}
      frame.draw = counts.draws;
      if (lastClear !== null) frame.interval = at - lastClear;
      lastClear = at;
    },
    clearAfter(at) {stamp('clearEnd', at);},
    restoreBefore(at) {stamp('restore', at);},
    restoreAfter(at) {stamp('restoreEnd', at);},
    leave(at) {
      if (!frame) {counts.invalid++; return;}
      const f = frame; frame = null;
      if (!finite(at) || at < f.entry) counts.invalid++;
      const group = (f.draw ?? counts.draws + 1) <= warm ? 0 : 1;
      if ((f.draw ?? counts.draws + 1) <= warm + measured) {
        if (lastNative !== null) add(group, 0, f.timestamp - lastNative);
        add(group, 6, at - f.entry);
        if (lastExit !== null) add(group, 8, f.entry - lastExit);
        const offset = f.entry - f.timestamp;
        add(group, 9, offset);
        // Independent from first-gap context: first seven negative origins/page/block.
        if (Number.isFinite(offset) && offset < 0 && negativeOffsets.length < 7)
          negativeOffsets.push([block, page, f.ordinal, f.draw ?? 0, f.timestamp, f.entry, offset]);
      }
      if (f.draw === null) {counts.callbacks_without_draw++; counts.missing++; lastNative = f.timestamp; lastExit = at; return;}
      if (f.draw <= warm + measured) {
        if (f.interval !== null) add(group, 1, f.interval);
        add(group, 2, f.clear - f.entry);
        if ([f.clearEnd, f.restore, f.restoreEnd].some(value => value === null)) counts.missing++;
        else {
          add(group, 3, f.clearEnd - f.clear); add(group, 4, f.restore - f.clearEnd);
          add(group, 5, f.restoreEnd - f.restore); add(group, 7, at - f.restoreEnd);
        }
        // Join row enum positions: block,page,callback,draw,native,entry,clear,
        // clear-return,restore-entry,restore-return,exit,outer-clear-interval.
        const row = [block, page, f.ordinal, f.draw, f.timestamp, f.entry, f.clear, f.clearEnd, f.restore, f.restoreEnd, at, f.interval];
        const crossing = f.interval !== null && f.interval > gap;
        if (crossing) gapCounts[group]++;
        // Context is the first measured crossing only; all warm counts/histograms remain.
        if (group === 0) {lastNative = f.timestamp; lastExit = at; return;}
        if (!triggered[group] && crossing) {triggered[group] = true; gaps[group].push(...rings[group], row);}
        else if (triggered[group] && gaps[group].length < 7) gaps[group].push(row);
        rings[group].push(row); if (rings[group].length > 3) rings[group].shift();
      }
      lastNative = f.timestamp; lastExit = at;
    },
    report() {
      const incomplete = frame ? 1 : 0;
      return structuredClone({block, page, warm_limit: warm, measured_limit: measured, callback_limit: 512, gap, bounds, offset_bounds: offsetBounds, negative_offsets: negativeOffsets,
        counts: {...counts, incomplete}, groups, gaps, gap_counts: gapCounts,
        complete: counts.warm === warm && counts.measured === measured && counts.invalid === 0 && counts.missing === 0 && counts.overflow === 0 && !incomplete});
    },
  };
}

// Install after the unmodified composed observers, immediately before mount.
// Callback argument/receiver, scheduling and chained return values are preserved.
export function installFramePhaseWrappers(environment, measurements, completed = () => {}) {
  const originalRAF = environment.requestAnimationFrame, proto = environment.CanvasRenderingContext2D.prototype;
  const originalClear = proto.clearRect, originalRestore = proto.restore;
  const now = () => environment.performance.now();
  let stopped = false, capturing = true;
  const raf = function(callback) {
    return originalRAF.call(this, function(timestamp) {
      if (stopped) return callback.call(this, timestamp);
      const capture = capturing;
      if (capture) measurements.enter(timestamp, now());
      try {return callback.call(this, timestamp);} finally {
        if (capture) measurements.leave(now());
        completed(timestamp);
      }
    });
  };
  const clear = function(...args) {
    if (stopped || !capturing || this.canvas?.id !== 'game-canvas') return originalClear.apply(this, args);
    measurements.clearBefore(now());
    try {return originalClear.apply(this, args);} finally {measurements.clearAfter(now());}
  };
  const restore = function(...args) {
    if (stopped || !capturing || this.canvas?.id !== 'game-canvas') return originalRestore.apply(this, args);
    measurements.restoreBefore(now());
    try {return originalRestore.apply(this, args);} finally {measurements.restoreAfter(now());}
  };
  environment.requestAnimationFrame = raf; proto.clearRect = clear; proto.restore = restore;
  const cleanup = () => {
    if (stopped) return; stopped = true;
    if (environment.requestAnimationFrame === raf) environment.requestAnimationFrame = originalRAF;
    if (proto.clearRect === clear) proto.clearRect = originalClear;
    if (proto.restore === restore) proto.restore = originalRestore;
  };
  cleanup.freeze = () => {capturing = false;};
  return cleanup;
}

// Root-owned, fixed two-page milestone join. Ordinals establish ordering without
// comparing unrelated page clock origins. A failed first boundary stays failed.
// Error enums: 0 preparation/release, 1 start, 2 join/ACK, 3 measured boundary,
// 4 target, 5 early stop/count/overflow, 6 deadline/abort.
export function createFrameOverlap({warm = 60, measured = 120} = {}) {
  if (!Number.isSafeInteger(warm) || warm < 0 || warm > 60 ||
      !Number.isSafeInteger(measured) || measured < 1 || measured > 180)
    throw new Error('bounded_frame_overlap_configuration_required');
  let ordinal = 0, release = 0, join = 0, invalid = 0;
  const errors = Array(7).fill(0);
  const pages = [0, 1].map(() => ({prepared: 0, mounted: 0, native: 0, advanced: 0,
    acknowledged: 0, measured: 0, target: 0, stopped: 0, native_callback: 0,
    observer_callback: 0, observer_snapshots: 0, measured_callback: 0,
    target_callback: 0, stop_callbacks: 0, stop_draws: 0, tail_callbacks: 0, tail_draws: 0}));
  const fail = reason => {invalid++; errors[reason]++; return false;};
  const page = id => Number.isSafeInteger(id) && id >= 0 && id < 2 ? pages[id] : null;
  const callback = n => Number.isSafeInteger(n) && n > 0 && n <= 512;
  return {
    prepare(id) {
      const p = page(id); if (!p || p.prepared || release) return fail(0);
      p.prepared = ++ordinal; return true;
    },
    release() {
      if (release || pages.some(p => !p.prepared)) {fail(0); return 0;}
      release = ++ordinal; return release;
    },
    mount(id) {
      const p = page(id); if (!p || !release || p.mounted) return fail(1);
      p.mounted = ++ordinal; return true;
    },
    native(id, n) {
      const p = page(id); if (!p || !p.mounted || p.native || n !== 1 || p.stopped) return fail(1);
      p.native = ++ordinal; p.native_callback = n; return true;
    },
    advance(id, n, snapshots) {
      const p = page(id);
      if (!p || !p.native || p.advanced || !callback(n) || !Number.isSafeInteger(snapshots) || snapshots < 2 || p.stopped)
        return fail(1);
      p.advanced = ++ordinal; p.observer_callback = n; p.observer_snapshots = snapshots; return true;
    },
    join() {
      if (join) return join;
      if (pages.some(p => !p.native || !p.advanced || p.stopped)) return 0;
      join = ++ordinal; return join;
    },
    ack(id, value) {
      const p = page(id); if (!p || !join || value !== join || p.acknowledged || p.measured || p.stopped) return fail(2);
      p.acknowledged = ++ordinal; return true;
    },
    measure(id, n, value) {
      const p = page(id);
      if (!p || !join || value !== join || !p.acknowledged || p.measured || n !== warm + 1 || p.stopped) return fail(3);
      p.measured = ++ordinal; p.measured_callback = n; return true;
    },
    target(id, n) {
      const p = page(id); if (!p || !p.measured || p.target || n !== warm + measured || p.stopped) return fail(4);
      p.target = ++ordinal; p.target_callback = n; return true;
    },
    stop(id, callbacks, draws) {
      const p = page(id);
      if (!p || p.stopped || pages.some(peer => !peer.target) || !callback(callbacks) || !callback(draws) ||
          callbacks < warm + measured || draws < warm + measured || callbacks !== draws) return fail(5);
      p.stopped = ++ordinal; p.stop_callbacks = callbacks; p.stop_draws = draws;
      p.tail_callbacks = callbacks - (warm + measured); p.tail_draws = draws - (warm + measured); return true;
    },
    fail(reason = 6) {return fail(Number.isSafeInteger(reason) && reason >= 0 && reason < 7 ? reason : 6);},
    report() {return structuredClone({warm, measured, callback_limit: 512, release, join, ordinal, invalid, errors, pages,
      complete: invalid === 0 && pages.every(p => p.target && p.stopped)});},
  };
}

// Warm-up handshake only: coordinator ACK (milestone 5) must be confirmed before
// joined is visible to the synchronous native callback. Evaluation response order
// supplies no ordering guarantee for separate page milestone notifications.
export async function acknowledgeFrameJoin(notify, publish, value) {
  if (await notify(5, 0, value) !== true) return false;
  publish(value);
  return true;
}
