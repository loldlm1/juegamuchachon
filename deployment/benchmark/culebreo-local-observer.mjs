import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {createSceneMeasurements} from './culebreo-local-scenes.mjs';
import {boundedControllerDiagnostic} from './culebreo-death-trace.mjs';
import {createSnapshotAgeWindow} from './culebreo-age-window.mjs';
import {parsePractice} from '../../assets/js/snake/practice_protocol.ts';

// Injected only by the local replay. It does not ship in the application.
export function installLocalSceneObserver(snapshotAgeWindow = false, producerCapture = false) {
  const histogram = () => {
    const bounds = [.1, .25, .5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, Infinity];
    const bins = bounds.map(() => 0); let count = 0, sum = 0, max = 0;
    return {add(n) {if (!Number.isFinite(n) || n < 0) return; bins[bounds.findIndex(b => n <= b)]++; count++; sum += n; max = Math.max(max, n);},
      report() {let seen = 0, p95 = null; for (let i = 0; i < bins.length; i++) {seen += bins[i]; if (seen >= Math.ceil(count * .95)) {p95 = Number.isFinite(bounds[i]) ? bounds[i] : null; break;}}
        return {count, mean_ms: count ? sum / count : null, max_ms: count ? max : null, p95_upper_ms: count ? p95 : null};}};
  };
  const scenes = createSceneMeasurements({snapshotAgeWindow}), h = {draw_interval: histogram(), draw_cpu: histogram(), heartbeat_rtt: histogram()};
  let practice = null, practiceInput = 0, draws = 0, lastDraw = null, started = null, intent = null;
  const OriginalSocket = WebSocket;
  window.WebSocket = new Proxy(OriginalSocket, {construct(Target, args) {
    const socket = Reflect.construct(Target, args);
    if (new URL(String(args[0]), location.href).pathname !== '/game/websocket') return socket;
    const pending = new Map(), send = socket.send;
    socket.send = function(raw) {
      try {const f = JSON.parse(raw); if (f[2] === 'phoenix' && f[3] === 'heartbeat' && pending.size < 2) pending.set(f[1], performance.now()); if (String(f[2]).startsWith('game:') && f[3] === 'input') intent = f[4];} catch {}
      return send.call(this, raw);
    };
    socket.addEventListener('message', e => {
      try {const f = JSON.parse(e.data); if (f[2] === 'phoenix' && f[3] === 'phx_reply' && f[4]?.status === 'ok' && pending.has(f[1])) {h.heartbeat_rtt.add(performance.now() - pending.get(f[1])); pending.delete(f[1]);}} catch {}
      const state = window.__snakeProbe?.state(); const accepted = state ? scenes.observe(state, performance.now(), 1) : false;
      if (producerCapture) {try {window.__producerCapture?.finalize(accepted);} catch {}}
    });
    return socket;
  }});
  const OriginalWorker = Worker;
  window.Worker = new Proxy(OriginalWorker, {construct(Target, args) {
    const worker = Reflect.construct(Target, args); let run = null, profile = null, elapsed = 0;
    const send = worker.postMessage;
    worker.postMessage = function(data, ...rest) {
      if (data?.type === 'start') {run = data.run_id; profile = data.profile;}
      if (data?.type === 'input' && data.run_id === run) {practiceInput++; intent = data;}
      return send.call(this, data, ...rest);
    };
    worker.addEventListener('message', e => {
      if (!run || !profile) return;
      const value = parsePractice(e.data, run, profile, elapsed);
      if (value?.type === 'view_state') {practice = value.state; elapsed = practice.elapsed_ms; scenes.observe(practice, performance.now(), 3);}
    });
    return worker;
  }});
  const proto = CanvasRenderingContext2D.prototype, clear = proto.clearRect, restore = proto.restore;
  proto.clearRect = function(...args) {
    if (['game-canvas', 'practice-canvas'].includes(this.canvas?.id) && document.visibilityState === 'visible') {
      started = performance.now(); if (lastDraw !== null) h.draw_interval.add(started - lastDraw); lastDraw = started;
      const state = this.canvas.id === 'practice-canvas' ? practice : window.__snakeProbe?.state();
      if (state) scenes.observe(state, started, 2);
    }
    return clear.apply(this, args);
  };
  proto.restore = function(...args) {
    const value = restore.apply(this, args);
    if (['game-canvas', 'practice-canvas'].includes(this.canvas?.id) && started !== null) {
      const completed = performance.now(), clearStart = started; h.draw_cpu.add(completed - started); started = null; draws++;
      const own = this.canvas.id === 'practice-canvas' ? 1 : document.querySelector('#authoritative-game')?.dataset.userId;
      scenes.draw(this.canvas, completed, own, intent, window.__snakeProbe?.controllerDiagnostic?.(), clearStart);
    }
    if (this.canvas?.id === 'game-canvas') window.__snakeProbe?.flushDrawCosts?.();
    return value;
  };
  window.__localScenes = {state: () => practice, report: () => ({draws, practice_inputs: practiceInput,
    scenes: scenes.report(), histograms: Object.fromEntries(Object.entries(h).map(([key, value]) => [key, value.report()]))})};
}

export function localSceneObserverSource({snapshotAgeWindow = false, producerCapture = false} = {}) {
  if (typeof snapshotAgeWindow !== 'boolean') throw new Error('boolean_snapshot_age_window_required');
  if (typeof producerCapture !== 'boolean') throw new Error('boolean_producer_capture_required');
  const parser = stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/protocol.ts', import.meta.url), 'utf8'));
  const practice = stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/practice_protocol.ts', import.meta.url), 'utf8')).replace(/^import .*\n/m, '');
  return `(()=>{${parser.replace(/\bexport /g, '')}\n${practice.replace(/\bexport /g, '')}\n${boundedControllerDiagnostic}\n${createSnapshotAgeWindow}\n${createSceneMeasurements}\n${installLocalSceneObserver}\ninstallLocalSceneObserver(${JSON.stringify(snapshotAgeWindow)}${producerCapture ? ",true" : ""});})();`;
}
