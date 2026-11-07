import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium} from '@playwright/test';
import {Histogram} from '../../deployment/benchmark/protocol.mjs';
import {createDrawCostMeasurements} from '../../deployment/benchmark/snake-draw-cost.mjs';
import {localSceneObserverSource} from '../../deployment/benchmark/culebreo-local-observer.mjs';
import {snakeObserverSource} from '../../deployment/benchmark/snake-source.mjs';

const renderer = stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/render.ts', import.meta.url), 'utf8'))
  .replace(/^import .*\n/gm, '').replace(/\bexport /g, '');

async function actualScene({enabled = true, fakeClock = false, mode = 'actual', composed = false, advancingWork = false, throwOldEffect = false, hidden = false, drawCount = 1, ageWindow = false, ageCrossing = false, advancingTrace = false, throwTrace = false} = {}) {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
    await page.goto('about:blank');
    await page.evaluate(fakeClock => {
      window.__clockReads = 0;window.__pixelReads = 0;window.__groupWorkMs = 0;window.__layoutReads = 0;
      const rect = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function(...args) {window.__layoutReads++;return rect.apply(this,args);};
      if (fakeClock) Object.defineProperty(performance, 'now', {value: () => ++window.__clockReads + window.__groupWorkMs});
      const read = CanvasRenderingContext2D.prototype.getImageData;
      CanvasRenderingContext2D.prototype.getImageData = function(...args) {window.__pixelReads++;return read.apply(this, args);};
    }, fakeClock);
    await page.evaluate(() => {window.WebSocket = class extends EventTarget {send() {}};});
    let observer = snakeObserverSource({v6DrawCosts: enabled});
    if (advancingWork) observer = observer.replace('\ninstallSnakeObserver(', `
      const originalDrawFactory=createDrawCostMeasurements;
      createDrawCostMeasurements=function(histogram){return originalDrawFactory(()=>{
        const h=histogram(),add=h.add;h.add=function(n){window.__groupWorkMs+=50;return add.call(h,n);};return h;
      });};
      installSnakeObserver(`);
    if (throwOldEffect) observer = observer.replace('visible.complete(this.canvas,drawn,completedAt);', 'throw new Error("controlled_old_effect");');
    await page.evaluate(observer);
    if (composed) {
      let local = localSceneObserverSource({snapshotAgeWindow: ageWindow});
      if (advancingTrace || throwTrace) local = local.replace('\ninstallLocalSceneObserver(', `
        const originalAgeFactory=createSnapshotAgeWindow;
        createSnapshotAgeWindow=function(){const meter=originalAgeFactory(),draw=meter.draw;meter.draw=function(...args){
          ${throwTrace ? 'throw new Error("controlled_diagnostic_error");' : 'const result=draw(...args);window.__groupWorkMs+=50;return result;'}
        };return meter;};
        installLocalSceneObserver(`);
      await page.evaluate(local);
    }
    await page.evaluate(`${renderer}\nwindow.__draw = draw;`);
    const result = await page.evaluate(({mode,hidden,drawCount,ageCrossing}) => {
      document.body.style.margin = '0';
      document.body.innerHTML = '<div id="authoritative-game"><canvas id="game-canvas" data-viewport="immersive" data-camera-span="520" style="width:1280px;height:1000px"></canvas></div>';
      document.querySelector('#authoritative-game').dataset.userId = '1';
      document.querySelector('#authoritative-game').dataset.playerNames = JSON.stringify({1: 'Uno', 2: 'Dos'});
      window.__snakeProbe.configure(1, ['1', '2'], 'local');
      const actual = {status: 'running', rules_version: 'snake-configured-steering-rules-v1', elapsed_ms: 20000,
        duration_ms: 300000, arena_radius: 400, natural_introduced: 40, boost_enabled: true,
        sequences: {1: 1, 2: 1}, players: [1, 2].map(user_id => ({user_id, x: (user_id - 1) * 100, y: (user_id - 1) * 100,
          angle: 0, score: 0, boosting: false, protected_ms: 0, deaths: 0, last_loss: 0, last_drop: 0, last_collision_ms: 0,
          body: Array.from({length: 12}, (_, i) => ({x: (user_id - 1) * 100 - i * 4, y: (user_id - 1) * 100}))})),
        food: [{id: 1, x: 60, y: 30, kind: 'natural', value: 1}, {id: 2, x: -60, y: 30, kind: 'collision', value: 2}]};
      if (mode === 'natural') actual.food = actual.food.filter(f => f.kind === 'natural');
      const latest = {...actual, food: [], players: actual.players.map(p => ({...p, body: p.body.slice(0, 2)}))};
      const socket = new WebSocket('https://example.test/game/websocket');
      socket.dispatchEvent(new MessageEvent('message', {data: JSON.stringify(['1', null, 'game:local', 'state', latest])}));
      if(ageCrossing)window.__groupWorkMs+=230;
      if(hidden)Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
      let canvas = document.querySelector('canvas'), drawn = false, error = null;
      try {
      if (mode === 'foreign') {const other = document.createElement('canvas');other.id = 'unrelated';other.style = canvas.style.cssText;document.body.append(other);canvas = other;}
      if (['borrowed','reentrant'].includes(mode)) {
        const first=canvas;first.dataset.cameraX='0';first.dataset.cameraY='0';
        if(mode==='borrowed'){canvas=document.createElement('canvas');canvas.id='game-canvas';canvas.width=1280;canvas.height=1000;document.body.append(canvas);}
        const context=canvas.getContext('2d');context.clearRect(0,0,1280,1000);
        if(mode==='reentrant')context.clearRect(0,0,1280,1000);
        context.fillStyle='#101e2b';context.fillRect(0,0,1280,1000);
        const ownerContext=first.getContext('2d');ownerContext.font='14px sans-serif';ownerContext.fillText('Uno (tú)',0,-18);
        context.restore();drawn=true;
      }
      else if (mode === 'cleared') {const context = canvas.getContext('2d');context.clearRect(0,0,100,100);context.restore();}
      else {drawn = window.__draw(canvas, actual, '1', {1: 'Uno', 2: 'Dos'});
        for(let frame=1;frame<drawCount;frame++)window.__draw(canvas,actual,'1',{1:'Uno',2:'Dos'});
        if (mode === 'mixed') window.__draw(canvas, {...actual, food: actual.food.filter(f => f.kind === 'natural')}, '1', {1: 'Uno', 2: 'Dos'});}
      } catch (caught) {error = caught.message;}
      const pixel = Array.from(canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data);
      const report = window.__snakeProbe.report();
      window.__snakeProbe.stop();
      return {drawn, pixel, report, error, clockReads: window.__clockReads, pixelReads: window.__pixelReads, layoutReads: window.__layoutReads, local: window.__localScenes?.report()};
    }, {mode,hidden,drawCount,ageCrossing});
    return result;
  } finally {
    await browser.close();
  }
}

test('v6 cost attribution follows actual Canvas body/food calls when the latest public snapshot differs', async () => {
  const result = await actualScene();
    assert.equal(result.drawn, true);
    assert.equal(result.pixel[3], 255);
    assert.equal(result.report.invalid, 0);
    assert.equal(result.report.histograms.draw_cpu.count, 1);
    const group = result.report.draw_workload_costs?.groups.body_0_31_collision;
    assert.equal(group?.cost.count, 1);
    assert.equal(group.workload.body_segments.sum, 22);
    assert.equal(group.workload.natural_items.sum, 1);
    assert.equal(group.workload.collision_items.sum, 1);
    assert.equal(group.workload.collision_labels.sum, 1);
    assert.equal(group.workload.backing_pixels.sum, 1280000);
    assert.equal(JSON.stringify(result.report.draw_workload_costs).includes('user_id'), false);
});

test('fake-clock opt-in preserves every old field and clock/pixel-read count exactly', async () => {
  const off = await actualScene({enabled: false, fakeClock: true, mode: 'mixed'});
  const on = await actualScene({enabled: true, fakeClock: true, mode: 'mixed'});
  assert.equal(off.report.draw_workload_costs, undefined);
  const {draw_workload_costs, ...old} = on.report;
  assert.deepEqual(old, off.report);
  assert.equal(on.clockReads, off.clockReads);
  assert.equal(on.pixelReads, off.pixelReads);
  assert.equal(on.pixelReads, 1, 'only the test setup proof reads pixels; metadata adds none');
  assert.equal(draw_workload_costs.recorded_costs, on.report.histograms.draw_cpu.count);
  const grouped = [...Object.values(draw_workload_costs.groups), draw_workload_costs.unpaired];
  const legacy = on.report.histograms.draw_cpu;
  assert.equal(legacy.count, 2);
  assert.equal(legacy.bucket_counts.length, 19);
  assert.equal(grouped.reduce((n, g) => n + g.cost.count, 0), legacy.count);
  assert.equal(grouped.reduce((n, g) => n + g.cost.sum_ms, 0), legacy.count * legacy.mean_ms);
  for (let i = 0; i < 19; i++) assert.equal(grouped.reduce((n, g) => n + g.cost.bucket_counts[i], 0), legacy.bucket_counts[i]);
});

test('actual natural-only, cleared and unrelated canvases remain distinct without dropping old CPU samples', async () => {
  const natural = await actualScene({mode: 'natural'});
  assert.equal(natural.report.draw_workload_costs.groups.body_0_31_no_collision.cost.count, 1);
  assert.equal(natural.report.draw_workload_costs.groups.body_0_31_no_collision.workload.collision_labels.sum, 0);
  const cleared = await actualScene({mode: 'cleared'});
  assert.equal(cleared.report.histograms.draw_cpu.count, 1);
  assert.equal(cleared.report.draw_workload_costs.unpaired.cost.count, 1);
  const foreign = await actualScene({mode: 'foreign'});
  assert.equal(foreign.drawn, true);
  assert.equal(foreign.report.histograms.draw_cpu.count, 0);
  assert.equal(foreign.report.draw_workload_costs.recorded_costs, 0);
});

test('fixed groups retain large bodies and elapsed tails while incomplete, invalid and cross-canvas scopes stay explicit', () => {
  const meter = createDrawCostMeasurements(() => new Histogram());
  const canvas = {width: 1280, height: 1000}, other = {width: 1, height: 1};
  const context = {canvas, lineWidth: 12, fillStyle: '#ff8d61', font: '12px sans-serif'};
  for (const count of [31, 32, 63, 64, 127, 128, 255, 256, 500]) {
    meter.begin(canvas);
    for (let i = 0; i < count; i++) meter.lineTo(context);
    meter.arc(context, 7);context.fillStyle='#ffffff';meter.label(context);context.fillStyle='#ff8d61';
    meter.ownLabel(context);meter.complete(canvas, count === 500 ? 70000 : 1, true);
  }
  meter.begin(canvas);meter.begin(canvas);meter.ownLabel(context);meter.complete(canvas, 2, true);
  meter.begin(canvas);meter.complete(other, 3, true);
  meter.begin(canvas);meter.arc(context, 7);meter.complete(canvas, 4, true);
  meter.begin(canvas);meter.complete(canvas, NaN, true);
  meter.begin(canvas);
  const report = meter.report();
  assert.equal(report.abandoned_frames, 1);
  assert.equal(report.incomplete_frames, 1);
  assert.equal(report.invalid_duration_draws, 1);
  assert.equal(report.unpaired_draws, 3);
  assert.equal(report.groups.body_256_plus_collision.cost.count, 2);
  assert.equal(report.groups.body_256_plus_collision.cost.max_ms, 70000);
  assert.equal(report.groups.body_256_plus_collision.cost.bucket_counts.at(-1), 1);
  const groups = [...Object.values(report.groups), report.unpaired];
  assert.equal(groups.reduce((n,g) => n + g.cost.count, 0), report.recorded_costs);
  assert.equal(report.recorded_costs + report.invalid_duration_draws, report.completed_draw_scopes);
  for (const group of groups) assert.equal(group.cost.bucket_counts.reduce((a,b)=>a+b,0),group.cost.count);
  report.groups.body_256_plus_collision.cost.bucket_counts.fill(999);
  assert.equal(meter.report().groups.body_256_plus_collision.cost.count, 2);
  assert.ok(!meter.report().groups.body_256_plus_collision.cost.bucket_counts.includes(999));
  assert.equal(JSON.stringify(meter.report()).includes('\"canvas\":'), false, 'no live Canvas reference is serialized');
  assert.equal(JSON.stringify(meter.report()).includes('user_id'), false);
});

test('a foreign owner marker cannot qualify an active second game-canvas frame', async () => {
  const result=await actualScene({mode:'borrowed'});
  assert.equal(result.report.histograms.draw_cpu.count,1);
  assert.equal(result.pixel[3],255);
  assert.equal(result.report.draw_workload_costs.unpaired.cost.count,1);
  assert.equal(Object.values(result.report.draw_workload_costs.groups).reduce((n,g)=>n+g.cost.count,0),0);
});

test('a replaced clear scope remains unpaired even when a later own label satisfies legacy globals', async () => {
  const result=await actualScene({mode:'reentrant'});
  assert.equal(result.report.histograms.draw_cpu.count,1);
  assert.equal(result.report.draw_workload_costs.abandoned_frames,1);
  assert.equal(result.report.draw_workload_costs.unpaired.cost.count,1);
});

test('composed legacy CPU and scene effects finish before advancing fake group work', async () => {
  const off=await actualScene({enabled:false,fakeClock:true,composed:true,advancingWork:true});
  const on=await actualScene({enabled:true,fakeClock:true,composed:true,advancingWork:true});
  const {draw_workload_costs,...old}=on.report;
  assert.equal(on.report.histograms.draw_cpu.count,1);
  assert.deepEqual(old,off.report,'primary old population must retain all old fields');
  assert.equal(on.local.histograms.draw_cpu.mean_ms,off.local.histograms.draw_cpu.mean_ms,'secondary CPU cannot contain group work');
  assert.deepEqual(on.local,off.local,'secondary legacy timestamp/hist/scenes effects must precede new group work');
  assert.equal(draw_workload_costs.recorded_costs,1);
});

test('an existing primary effect throw propagates while its already-recorded CPU remains report-drainable', async () => {
  const result=await actualScene({enabled:true,fakeClock:true,composed:true,throwOldEffect:true});
  assert.equal(result.error,'controlled_old_effect');
  assert.equal(result.report.histograms.draw_cpu.count,1);
  assert.equal(result.report.draw_workload_costs.recorded_costs,1);
});

test('hidden composed primary draws flush after the secondary path skips its visible-only effects', async () => {
  const result=await actualScene({enabled:true,fakeClock:true,composed:true,hidden:true,drawCount:70});
  assert.equal(result.report.histograms.draw_cpu.count,70);
  assert.equal(result.local.histograms.draw_cpu.count,0);
  const cost=result.report.draw_workload_costs;
  assert.equal(cost.pending_peak,1);
  assert.equal(cost.missing_metadata_count,0);
  assert.equal(cost.complete_attribution,true);
  assert.equal(cost.reconciliation.count_delta,0);
  assert.equal(cost.reconciliation.sum_delta_ms,0);
  assert.ok(cost.reconciliation.bucket_deltas.every(n=>n===0));
});

test('standalone pending overflow fails attribution closed while every legacy count and tail remains retained', async () => {
  const result=await actualScene({enabled:true,fakeClock:true,drawCount:70});
  const legacy=result.report.histograms.draw_cpu,cost=result.report.draw_workload_costs;
  assert.equal(legacy.count,70);
  assert.equal(cost.pending_limit,64);
  assert.equal(cost.pending_peak,64);
  assert.equal(cost.missing_metadata_count,6);
  assert.equal(cost.missing_metadata_sum_ms,6);
  assert.equal(cost.missing_metadata_max_ms,1);
  assert.equal(cost.complete_attribution,false);
  assert.equal(cost.reconciliation.count_delta,6);
  assert.equal(cost.reconciliation.legacy_bucket_counts.reduce((a,b)=>a+b,0),70);
});

test('invalid intrinsic dimensions cannot stage an object or invoke its coercion during report', () => {
  const meter=createDrawCostMeasurements(()=>new Histogram());
  const canvas={width:{[Symbol.toPrimitive](){throw new Error('raw_object_must_not_enter_numeric_stage');}},height:1000};
  const context={canvas};meter.begin(canvas);meter.ownLabel(context);meter.complete(canvas,1,true);
  assert.doesNotThrow(()=>meter.report());
  assert.equal(meter.report().unpaired.cost.count,1);
});


test('age-window opt-in preserves complete composed legacy reports, clock, layout and pixel reads', async () => {
  const config={enabled:false,fakeClock:true,composed:true,mode:'mixed',ageCrossing:true};
  const off=await actualScene(config),on=await actualScene({...config,ageWindow:true});
  const {snapshot_age_window,...scenes}=on.local.scenes;
  assert.equal(snapshot_age_window.crossing_total,2);
  assert.equal(snapshot_age_window.records.length,2);
  assert.equal(snapshot_age_window.next_observation_missing,true);
  assert.equal(snapshot_age_window.next_draw_missing,true);
  const cross=snapshot_age_window.records.find(r=>r[0]===3);
  assert.equal(snapshot_age_window.crossing_split_ms.age,cross[8]-cross[6]);
  assert.equal(snapshot_age_window.crossing_split_ms.age,
    snapshot_age_window.crossing_split_ms.before_clear+snapshot_age_window.crossing_split_ms.clear_to_completion);
  assert.deepEqual(on.report,off.report);
  assert.deepEqual({...on.local,scenes},off.local);
  for(const field of ['clockReads','pixelReads','layoutReads','pixel'])assert.deepEqual(on[field],off[field]);
  assert.equal(on.report.draw_workload_costs,undefined,'standard-cost source keeps optional v6 cost probe off');
});

test('advancing trace work occurs after all legacy primary/secondary draw and scene effects', async () => {
  const config={enabled:false,fakeClock:true,composed:true,ageCrossing:true};
  const off=await actualScene(config),on=await actualScene({...config,ageWindow:true,advancingTrace:true});
  const {snapshot_age_window,...scenes}=on.local.scenes;
  assert.equal(snapshot_age_window.crossing_total,1);
  assert.deepEqual(on.report,off.report);
  assert.deepEqual({...on.local,scenes},off.local);
  assert.equal(on.clockReads,off.clockReads);
});

test('diagnostic error is explicit and cannot replace already-completed legacy draw results', async () => {
  const config={enabled:false,fakeClock:true,composed:true,ageCrossing:true};
  const off=await actualScene(config),on=await actualScene({...config,ageWindow:true,throwTrace:true});
  const {snapshot_age_window,...scenes}=on.local.scenes;
  assert.equal(on.error,null); assert.equal(snapshot_age_window.diagnostic_errors,1);
  assert.deepEqual(on.report,off.report); assert.deepEqual({...on.local,scenes},off.local);
  const oldThrow=await actualScene({...config,ageWindow:true,throwOldEffect:true});
  assert.equal(oldThrow.error,'controlled_old_effect');
  assert.equal(oldThrow.local.histograms.draw_cpu.count,0);
  assert.equal(oldThrow.local.scenes.snapshot_age_window.crossing_total,0);
});
