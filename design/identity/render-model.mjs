// Bounded visual-lab model; no application imports. Counts come from the #66 kit.
import { sceneSpecimens } from './practice-art.js';
export const protocol = Object.freeze({ warmupFrames: 30, sampleFrames: 90, repeats: 3, seed: 64 });
export function backingSize(width, height, requested) {
  if (![width, height, requested].every(Number.isFinite) || width <= 0 || height <= 0) throw new RangeError('Invalid surface');
  const ratio = Math.min(Math.max(1, requested), 2, Math.sqrt(2_000_000 / (width * height)));
  return { width: Math.max(1, Math.floor(width * ratio)), height: Math.max(1, Math.floor(height * ratio)), ratio };
}
export function makeScene(density, seed = protocol.seed) {
  const fixture = sceneSpecimens[density];
  if (!fixture || !Number.isInteger(seed)) throw new RangeError('Invalid fixture');
  let state = seed >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const food = Array.from({ length: fixture.natural + fixture.collision }, (_, i) => {
    const angle = random() * Math.PI * 2, radius = Math.sqrt(random()) * 235;
    return { x: 500 + Math.cos(angle) * radius, y: 325 + Math.sin(angle) * radius, value: i < fixture.natural ? null : [5, 12, 3, 8, 20][i % 5] };
  });
  const players = Array.from({ length: fixture.participants }, (_, i) => {
    const angle = i * 2.399963, radius = i === 0 ? 0 : 80 + (i * 29 % 140);
    return { id: i, x: 500 + Math.cos(angle) * radius, y: 325 + Math.sin(angle) * radius,
      body: Array.from({ length: i % 4 === 0 ? 80 : 24 }, (_, j) => ({ x: -j * 2.5, y: Math.sin(j / 8) * 14 })),
      label: i === 0 ? 'Tú · rombo y bandas' : `Bot ${i} · puntos` };
  });
  return { density, seed, players, food, counts: { ...fixture, longBodies: players.filter(p => p.body.length === 80).length,
    bodyPoints: players.reduce((n, p) => n + p.body.length, 0), valueLabels: fixture.collision, playerLabels: fixture.participants } };
}
export function pose(player, frame) {
  if (!Number.isInteger(frame) || frame < 0) throw new RangeError('Invalid frame');
  return { x: player.x + Math.sin(frame / 60 + player.id) * 12, y: player.y + Math.cos(frame / 75 + player.id) * 10 };
}
export function summarize(cpu, intervals) {
  if (!cpu.length || cpu.length !== intervals.length || !cpu.every(n => Number.isFinite(n) && n >= 0) || !intervals.every(n => Number.isFinite(n) && n > 0)) throw new RangeError('Invalid samples');
  const distribution = values => {
    const sorted = [...values].sort((a, b) => a - b);
    const percentile = p => sorted[Math.ceil(sorted.length * p) - 1];
    return { min: sorted[0], p50: percentile(.5), p95: percentile(.95), p99: percentile(.99), max: sorted.at(-1), mean: sorted.reduce((a, b) => a + b, 0) / sorted.length };
  };
  const elapsedMs = intervals.reduce((a, b) => a + b, 0);
  return { cpuMs: distribution(cpu), rafMs: distribution(intervals), intervalsOver50ms: intervals.filter(n => n > 50).length,
    draws: cpu.length, elapsedMs, drawsPerSecond: cpu.length * 1000 / elapsedMs };
}
