import { artMapping, headingFromTrail } from './culebreo-art-model.mjs';
import { artSources } from './practice-art.js';
import { backingSize, makeScene, pose, protocol, summarize, bodyLayers, bodyBounds } from './render-model.mjs';

const $ = id => document.getElementById(id);
const canvas = $('scene'), context = canvas.getContext('2d');
const labels = { geometry: 'Geometría actual aproximada', direct: 'Arte · trazos repetidos', cached: 'Arte · caché' };
const densityLabels = { sparse: 'Despejada', crowded: 'Concurrida' };
const statusLabels = { running: 'En curso', complete: 'Completado', interrupted: 'Interrumpido', failed: 'Fallido' };
const modes = Object.keys(labels);
const initialization = { assets: [], decodedRasterPixels: 0 };
let heads, vectors, caches, surface, scale, active = false, stopReason = '', report = null;
const fixed = value => Number(value).toFixed(2);

async function fetchAsset(url, decode) {
  const started = performance.now();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Recurso local no disponible: ${url}`);
  const blob = await response.blob();
  const row = { url, bytes: blob.size, fetchBodyMs: performance.now() - started };
  const decodeStart = performance.now();
  const value = await decode(blob);
  row.decodeOrParseMs = performance.now() - decodeStart;
  initialization.assets.push(row);
  return value;
}
async function imageFromBlob(blob) {
  const image = new Image(), url = URL.createObjectURL(blob);
  try { image.src = url; await image.decode(); } finally { URL.revokeObjectURL(url); }
  initialization.decodedRasterPixels += image.naturalWidth * image.naturalHeight;
  return image;
}
async function readVectors(blob) {
  const document = new DOMParser().parseFromString(await blob.text(), 'image/svg+xml');
  return Object.fromEntries(['natural', 'collision'].map(id => [id, [...document.querySelectorAll(`#${id} > *`)].map(node => {
    const path = new Path2D(node.getAttribute('d') || '');
    if (node.tagName === 'circle') path.arc(Number(node.getAttribute('cx')), Number(node.getAttribute('cy')), Number(node.getAttribute('r')), 0, Math.PI * 2);
    return { path, fill: node.getAttribute('fill'), stroke: node.getAttribute('stroke'), width: Number(node.getAttribute('stroke-width') || 1) };
  })]));
}
function foodDetail(ctx, collision) {
  for (const shape of vectors[collision ? 'collision' : 'natural']) {
    if (shape.fill !== 'none') { ctx.fillStyle = shape.fill || '#000'; ctx.fill(shape.path); }
    if (shape.stroke) { ctx.strokeStyle = shape.stroke; ctx.lineWidth = shape.width; ctx.stroke(shape.path); }
  }
}
const preparedBodies = new Map();
function bodyDetail(ctx, player, geometry = false) {
  const layers = preparedBodies.get(player.id);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (geometry) { ctx.strokeStyle = player.id === 0 ? '#67ead2' : '#b39aff'; ctx.lineWidth = 12; ctx.stroke(layers[0].path); return; }
  for (const layer of layers) {
    ctx.globalAlpha = layer.opacity ?? 1;
    if (layer.fill) { ctx.fillStyle = layer.fill; ctx.fill(layer.path); }
    else { ctx.strokeStyle = layer.stroke; ctx.lineWidth = layer.width; ctx.lineCap = layer.cap || 'round'; ctx.setLineDash(layer.dash || []); ctx.lineDashOffset = layer.offset || 0; ctx.stroke(layer.path); }
  }
  ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.lineDashOffset = 0;
}
function tile(width, height, x, y, draw) {
  const image = document.createElement('canvas'); image.width = Math.ceil(width * scale); image.height = Math.ceil(height * scale);
  const ctx = image.getContext('2d'); ctx.scale(scale, scale); ctx.translate(x, y); draw(ctx);
  return { image, width, height, x, y };
}
function makeCaches() {
  const started = performance.now();
  caches = { food: [false, true].map(collision => tile(24, 24, 2, 2, ctx => foodDetail(ctx, collision))),
    body: makeScene('crowded').players.map(player => { const b = bodyBounds(player); return tile(b.width, b.height, -b.x, -b.y, ctx => bodyDetail(ctx, player)); }) };
  initialization.cacheBuildMs = performance.now() - started;
  initialization.cachePixels = [...caches.food, ...caches.body].reduce((n, item) => n + item.image.width * item.image.height, 0);
}
function drawTile(ctx, item) { ctx.drawImage(item.image, -item.x, -item.y, item.width, item.height); }
function resize() {
  const rect = canvas.getBoundingClientRect();
  surface = { cssWidth: rect.width, cssHeight: rect.height, requestedDpr: window.devicePixelRatio, ...backingSize(rect.width, rect.height, window.devicePixelRatio) };
  canvas.width = surface.width; canvas.height = surface.height;
  scale = Math.min(surface.width / 1000, surface.height / 650);
  if (heads) makeCaches();
  $('surface').textContent = `Área CSS ${fixed(rect.width)} × ${fixed(rect.height)} px · backing ${canvas.width} × ${canvas.height} (${canvas.width * canvas.height} píxeles) · DPR solicitado ${surface.requestedDpr}; aplicado ${fixed(surface.ratio)}.`;
}
function draw(mode, scene, frame) {
  context.setTransform(1, 0, 0, 1, 0, 0); context.fillStyle = '#0a1530'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(scale, 0, 0, scale, (canvas.width - 1000 * scale) / 2, (canvas.height - 650 * scale) / 2);
  context.strokeStyle = '#163578'; context.lineWidth = 1;
  context.beginPath(); for (let x = 0; x < 1000; x += 50) { context.moveTo(x, 0); context.lineTo(x, 650); }
  for (let y = 0; y < 650; y += 50) { context.moveTo(0, y); context.lineTo(1000, y); } context.stroke();
  context.strokeStyle = '#ffd629'; context.lineWidth = 3; context.beginPath(); context.arc(500, 325, 295, 0, Math.PI * 2); context.stroke();
  context.strokeStyle = '#b9c5e5'; context.lineWidth = 1.5; context.setLineDash([6,9]); context.beginPath(); context.arc(500,325,286,0,Math.PI*2); context.stroke(); context.setLineDash([]);
  context.font = '800 15px Montserrat'; context.textAlign = 'center';
  for (const food of scene.food) {
    context.save(); context.translate(food.x - 10, food.y - 10);
    if (mode === 'geometry') { context.fillStyle = food.value === null ? '#ffd761' : '#ff8d61'; context.beginPath(); context.arc(10, 10, food.value === null ? 3 : 7, 0, Math.PI * 2); context.fill(); }
    else if (mode === 'cached') drawTile(context, caches.food[food.value === null ? 0 : 1]);
    else foodDetail(context, food.value !== null);
    context.restore();
    if (food.value !== null) { context.strokeStyle = '#0a1530'; context.lineWidth = 4; context.strokeText(String(food.value), food.x, food.y - 14); context.fillStyle = '#f7f9ff'; context.fillText(String(food.value), food.x, food.y - 14); }
  }
  for (const player of [...scene.players].reverse()) {
    const point = pose(player, frame); context.save(); context.translate(point.x, point.y);
    if (mode === 'cached') drawTile(context, caches.body[player.id]); else bodyDetail(context, player, mode === 'geometry');
    if (mode === 'geometry') {
      context.fillStyle = player.id === 0 ? '#67ead2' : '#b39aff'; context.beginPath(); context.arc(0, 0, 8, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#10212b'; for (const y of [-3, 3]) { context.beginPath(); context.arc(4, y, 1.8, 0, Math.PI * 2); context.fill(); }
    } else {
      const angle = headingFromTrail(player.body[0], player.body[1]);
      context.save(); context.rotate(angle); context.drawImage(heads[player.id === 0 ? 0 : 1], -artMapping.center.x, -artMapping.center.y, artMapping.frame.width, artMapping.frame.height); context.restore();
    }
    context.fillStyle = '#f7f9ff'; context.strokeStyle = '#080d25'; context.lineWidth = 2;
    if (player.id === 0) { context.beginPath(); const angle = headingFromTrail(player.body[0], player.body[1]), mx = -53*Math.cos(angle), my = -53*Math.sin(angle); context.moveTo(mx, my-6); context.lineTo(mx+6, my); context.lineTo(mx, my+6); context.lineTo(mx-6, my); context.closePath(); context.fill(); context.stroke(); }
    else { context.beginPath(); context.arc(-25, -31, 12, 0, Math.PI * 2); context.fillStyle = '#101a3b'; context.fill(); context.strokeStyle = '#fff'; context.stroke(); context.fillStyle = '#fff'; context.font = '800 13px Montserrat'; context.fillText(String(player.id), -25, -27); }
    context.font = '700 14px Montserrat'; context.strokeStyle = '#0a1530'; context.lineWidth = 4; context.strokeText(player.label, 0, -45); context.fillStyle = '#f7f9ff'; context.fillText(player.label, 0, -45); context.restore();
  }
}
function preview() {
  const scene = makeScene($('density').value);
  canvas.dataset.counts = JSON.stringify(scene.counts);
  $('workload').textContent = `${scene.counts.participants} participantes · ${scene.counts.natural} comida natural · ${scene.counts.collision} colisión y valores · ${scene.counts.longBodies} cuerpos de 80 puntos, resto de 24 · ${scene.counts.bodyPoints} puntos de cuerpo · ${scene.counts.playerLabels} nombres · semilla ${scene.seed}.`;
  $('quality').textContent = $('treatment').value === 'geometry' ? 'Detalle reducido: geometría actual aproximada; comparación visual separada, no calidad equivalente.' : 'Calidad propuesta compartida: mismas cabezas WebP 96×64 y formas SVG actuales, cuerpo cilíndrico de nueve bandas y patrones compartidos; sin blur ni glow por cuadro. La caché puede suavizar bordes subpíxel: revísalos.';
  draw($('treatment').value, scene, 0);
}
async function initialize() {
  const started = performance.now();
  await document.fonts.ready;
  [heads, vectors] = await Promise.all([Promise.all([artSources.focused, artSources.relaxed].map(url => fetchAsset(url, imageFromBlob))), fetchAsset(artSources.elements, readVectors)]);
  const bodyStart = performance.now();
  for (const player of makeScene('crowded').players) preparedBodies.set(player.id, bodyLayers(player).map(layer => ({...layer, path:new Path2D(layer.d)})));
  initialization.bodyPathPreparationMs = performance.now() - bodyStart;
  initialization.adapter = 'Current shared9-strip ribbon/material,18.75 outline,96x64 head centered42,32.9375 with trail tangent; authored geometry only';
  resize(); initialization.totalReadyMs = performance.now() - started;
  $('initialization').textContent = JSON.stringify(initialization, null, 2);
  preview(); $('run').disabled = false; $('status').textContent = 'Listo. La escena está quieta hasta ejecutar el protocolo.';
}
function measureAttempt(mode, scene, repeat) {
  return new Promise(resolve => {
    const attempt = { density: scene.density, mode, repeat, counts: scene.counts, status: 'running', cpuMsRaw: [], rafMsRaw: [] };
    report.attempts.push(attempt);
    let frame = 0, previous, request, settled = false;
    const finish = (status, reason) => {
      if (settled) return;
      settled = true; cancelAnimationFrame(request); clearTimeout(deadline);
      attempt.status = status; attempt.reason = reason || null; attempt.framesIncludingWarmup = frame;
      attempt.stats = attempt.cpuMsRaw.length ? summarize(attempt.cpuMsRaw, attempt.rafMsRaw) : null;
      resolve(attempt);
    };
    const deadline = setTimeout(() => finish(stopReason ? 'interrupted' : 'failed', stopReason || 'Límite de 8 s por intento'), 8000);
    const callback = timestamp => {
      if (stopReason) { finish('interrupted', stopReason); return; }
      try {
        const started = performance.now(); draw(mode, scene, frame); const cpu = performance.now() - started;
        if (frame >= protocol.warmupFrames) { attempt.cpuMsRaw.push(cpu); attempt.rafMsRaw.push(timestamp - previous); }
        previous = timestamp; frame++;
        if (frame === protocol.warmupFrames + protocol.sampleFrames) finish('complete');
        else request = requestAnimationFrame(callback);
      } catch (error) { finish('failed', error.message); }
    };
    request = requestAnimationFrame(callback);
  });
}
function showResults() {
  $('results').replaceChildren();
  for (const attempt of report.attempts) {
    const row = document.createElement('tr'), stats = attempt.stats;
    const values = [`${densityLabels[attempt.density]} / ${labels[attempt.mode]} / ${attempt.repeat}`, `${statusLabels[attempt.status]}${attempt.reason ? `: ${attempt.reason}` : ''}`,
      stats ? `${fixed(stats.cpuMs.p50)} / ${fixed(stats.cpuMs.p95)}` : 'Sin muestras',
      stats ? `${fixed(stats.rafMs.p50)} / ${fixed(stats.rafMs.p95)} / ${fixed(stats.rafMs.max)}` : 'Sin muestras',
      stats ? String(stats.intervalsOver50ms) : '—', stats ? fixed(stats.drawsPerSecond) : '—'];
    for (const value of values) { const cell = document.createElement('td'); cell.textContent = value; row.append(cell); }
    $('results').append(row);
  }
}
async function run() {
  if (active) return;
  active = true; stopReason = '';
  for (const id of ['run', 'download', 'density', 'treatment']) $(id).disabled = true;
  $('stop').disabled = false;
  report = { schema: 1, startedAt: new Date().toISOString(), protocol, surface: { ...surface, worldWidth: 1000, worldHeight: 650, backingWorldScale: scale },
    environment: { userAgent: navigator.userAgent, viewport: { width: innerWidth, height: innerHeight }, visibility: document.visibilityState, hardwareConcurrency: navigator.hardwareConcurrency },
    quality: { geometry: 'Reduced-detail current-style approximation; not unchanged runtime', direct: 'Current kit96x64 mapped heads +9 shared ribbon strips, pattern + actual SVG food; no blur/glow', cached: 'Same source/detail cached at backing scale; subpixel filtering can differ' },
    initialization: structuredClone(initialization), attempts: [] };
  window.renderLabReport = report;
  $('results').replaceChildren();
  for (const density of ['sparse', 'crowded']) {
    const scene = makeScene(density);
    for (let repeat = 0; repeat < protocol.repeats && !stopReason; repeat++) {
      const order = [...modes.slice(repeat), ...modes.slice(0, repeat)];
      for (const mode of order) {
        if (stopReason) break;
        try {
          $('density').value = density; $('treatment').value = mode; preview();
          $('status').textContent = `Midiendo · ${densityLabels[density]} · ${labels[mode]} · repetición ${repeat + 1}/3. Mantén visible esta página.`;
          await measureAttempt(mode, scene, repeat + 1);
        } catch (error) {
          report.attempts.push({ density, mode, repeat: repeat + 1, counts: scene.counts, status: 'failed', reason: error.message, cpuMsRaw: [], rafMsRaw: [], stats: null });
          stopReason = `Error de dibujo: ${error.message}`;
        }
        showResults();
      }
    }
    if (stopReason) break;
  }
  report.finishedAt = new Date().toISOString(); report.stopReason = stopReason || null;
  active = false;
  for (const id of ['run', 'download', 'density', 'treatment']) $(id).disabled = false;
  $('stop').disabled = true;
  const failures = report.attempts.filter(attempt => attempt.status !== 'complete').length;
  $('status').textContent = stopReason ? `Comparación detenida: ${stopReason}. Se conservaron ${report.attempts.length} intentos.` : `Comparación terminada: ${report.attempts.length} intentos; ${failures} incompletos o fallidos.`;
  $('judgment').textContent = `Pendiente de revisión: ${failures ? 'hay intentos incompletos o fallidos; no concluyas una mejora.' : 'compara las tres repeticiones y el detalle visible antes de decidir.'} Este resultado local no aprueba GPU, Opera con ventana ni dispositivos físicos pendientes.`;
  if (!stopReason.startsWith('Error de dibujo:')) { resize(); preview(); }
}
for (const id of ['density', 'treatment']) $(id).addEventListener('change', preview);
$('run').addEventListener('click', run);
$('stop').addEventListener('click', () => { stopReason = 'Solicitud de revisión'; });
$('download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = `culebreo-render-${report.startedAt.replaceAll(':', '-')}.json`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
new ResizeObserver(() => {
  if (!heads) return;
  const rect = canvas.getBoundingClientRect();
  if (surface && rect.width === surface.cssWidth && rect.height === surface.cssHeight) return;
  if (active) { stopReason = 'Superficie modificada'; return; }
  resize(); preview();
}).observe(canvas);
document.addEventListener('visibilitychange', () => { if (active && document.hidden) stopReason = 'Página oculta'; });
initialize().catch(error => { $('status').textContent = `No se pudo preparar: ${error.message}. Recarga para reintentar.`; });
