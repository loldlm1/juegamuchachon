// Component-only diagnostic. Numeric aggregates/first-gap joins, never traffic or pixels.
// Phase enums: 0 native RAF interval, 1 outer clear interval, 2 callback→clear,
// 3 clear-wrapper duration, 4 clear-return→restore-entry Canvas-call span,
// 5 restore chain (native + primary/local probes), 6 callback total,
// 7 restore-return→callback-exit, 8 prior callback exit→entry, 9 entry−native timestamp.
// All diagnostic clock/wrapper overhead is included; no subtraction/cause inference.
export function createFramePhases({block = 0, page = 0, warm = 60, measured = 120, gap = 30.044} = {}) {
  if (![block, page, warm, measured].every(Number.isSafeInteger) || block < 0 || block > 7 || page < 0 || page > 1 ||
      warm < 0 || warm > 60 || measured < 1 || measured > 180 || !Number.isFinite(gap) || gap <= 0)
    throw new Error('bounded_frame_phase_configuration_required');
  const bounds = [.05, .1, .2, .5, 1, 2, 4, 8, 12, 16, 20, 25, 30.044, 34, 40, 50, 75, 100, 150, 250, 500, 1000, null];
  const histogram = () => ({count: 0, sum: 0, max: null, bins: bounds.map(() => 0)});
  const groups = [0, 1].map(() => Array.from({length: 10}, histogram));
  const counts = {callbacks: 0, draws: 0, warm: 0, measured: 0, callbacks_without_draw: 0,
    invalid: 0, missing: 0, double_draw: 0, overflow: 0, incomplete: 0};
  const gaps = [[], []], gapCounts = [0, 0], rings = [[], []], triggered = [false, false];
  let frame = null, lastNative = null, lastClear = null, lastExit = null;
  const finite = value => Number.isFinite(value) && value >= 0;
  const add = (group, phase, value) => {
    if (!finite(value)) {counts.invalid++; return;}
    const h = groups[group][phase]; h.count++; h.sum += value; h.max = Math.max(h.max ?? value, value);
    h.bins[bounds.findIndex(bound => bound === null || value <= bound)]++;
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
      if (!finite(timestamp) || !finite(at) || at < timestamp) counts.invalid++;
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
        add(group, 9, f.entry - f.timestamp);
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
      return structuredClone({block, page, warm_limit: warm, measured_limit: measured, callback_limit: 512, gap, bounds,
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
  let stopped = false;
  const raf = function(callback) {
    return originalRAF.call(this, function(timestamp) {
      measurements.enter(timestamp, now());
      try {return callback.call(this, timestamp);} finally {measurements.leave(now()); completed();}
    });
  };
  const clear = function(...args) {
    if (this.canvas?.id !== 'game-canvas') return originalClear.apply(this, args);
    measurements.clearBefore(now());
    try {return originalClear.apply(this, args);} finally {measurements.clearAfter(now());}
  };
  const restore = function(...args) {
    if (this.canvas?.id !== 'game-canvas') return originalRestore.apply(this, args);
    measurements.restoreBefore(now());
    try {return originalRestore.apply(this, args);} finally {measurements.restoreAfter(now());}
  };
  environment.requestAnimationFrame = raf; proto.clearRect = clear; proto.restore = restore;
  return () => {
    if (stopped) return; stopped = true;
    if (environment.requestAnimationFrame === raf) environment.requestAnimationFrame = originalRAF;
    if (proto.clearRect === clear) proto.clearRect = originalClear;
    if (proto.restore === restore) proto.restore = originalRestore;
  };
}
