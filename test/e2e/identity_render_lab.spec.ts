import { installPreviewProbe } from '../../design/identity/tools/preview-probe.mjs';
import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!enabled, 'Standalone identity bundle; requires IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_RENDER_EVIDENCE_DIR || 'tmp/spec64-73-evidence');
if (enabled) mkdirSync(evidence, { recursive: true });

test('reviewer can change matched scenes, start, stop and retain an interrupted attempt', async ({ page }) => {
  await page.goto('/render-lab.html');
  await expect(page.getByRole('button', { name: 'Ejecutar comparación', exact: true })).toBeEnabled();
  await page.getByRole('combobox', { name: 'Densidad de arte', exact: true }).selectOption('crowded');
  const counts = JSON.parse(await page.locator('canvas').getAttribute('data-counts') || '{}');
  expect(counts).toEqual({ participants: 12, natural: 70, collision: 10, longBodies: 3, bodyPoints: 456, valueLabels: 10, playerLabels: 12 });
  await page.getByRole('combobox', { name: 'Tratamiento visible', exact: true }).selectOption('cached');
  expect(JSON.parse(await page.locator('canvas').getAttribute('data-counts') || '{}')).toEqual(counts);
  await expect(page.locator('#quality')).toContainText('Calidad propuesta compartida');
  await page.getByRole('button', { name: 'Ejecutar comparación', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Detener y conservar', exact: true })).toBeEnabled({ timeout: 2000 });
  await expect(page.getByRole('status')).toContainText('Midiendo · Despejada');
  await expect(page.locator('#results')).toContainText('Completado', { timeout: 10000 });
  await page.getByRole('button', { name: 'Detener y conservar', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('detenida', { timeout: 10000 });
  await expect(page.locator('#results')).toContainText('Despejada');
  await expect(page.locator('#results')).toContainText('Interrumpido');
  await expect(page.getByRole('button', { name: 'Guardar resultados JSON', exact: true })).toBeEnabled();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar resultados JSON', exact: true }).click();
  const exported = await download;
  expect(exported.suggestedFilename()).toMatch(/^culebreo-render-.*\.json$/);
  await exported.saveAs(`${evidence}/interrupted-download.json`);
  const report = JSON.parse(readFileSync(`${evidence}/interrupted-download.json`, 'utf8'));
  expect(report.schema).toBe(1);
  expect(report.attempts[0].density).toBe('sparse');
  expect(report.attempts[0].status).toBe('complete');
  expect(report.attempts.at(-1).status).toBe('interrupted');
  await page.screenshot({ path: `${evidence}/interrupted-desktop.png`, fullPage: true });
});

test('all fixture/mode previews use local assets and publish actual initialization and coverage', async ({ page }) => {
  const errors: string[] = [], external: string[] = [], faults: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (new URL(request.url()).origin !== new URL(process.env.BASE_URL!).origin && !request.url().startsWith('blob:')) external.push(request.url()); });
  page.on('response', response => { if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`); });
  await page.coverage.startJSCoverage();
  await page.goto('/render-lab.html');
  await expect(page.getByRole('button', { name: 'Ejecutar comparación', exact: true })).toBeEnabled();
  for (const density of ['sparse', 'crowded']) for (const mode of ['geometry', 'direct', 'cached']) {
    await page.locator('#density').selectOption(density); await page.locator('#treatment').selectOption(mode);
    const counts = JSON.parse(await page.locator('canvas').getAttribute('data-counts') || '{}');
    expect(counts.participants).toBe(density === 'sparse' ? 2 : 12);
    await page.locator('canvas').screenshot({ path: `${evidence}/${density}-${mode}.png` });
  }
  await page.getByText('Carga e inicialización separadas', { exact: true }).click();
  const init = JSON.parse(await page.locator('#initialization').innerText());
  expect(init.assets.length).toBe(3); expect(init.assets.every(asset => asset.bytes > 0 && asset.decodeOrParseMs >= 0)).toBe(true);
  expect(init.cachePixels).toBeGreaterThan(0);
  await page.locator('#run').click(); await page.locator('#stop').click();
  await expect(page.getByRole('status')).toContainText('detenida');
  await page.locator('#run').click();
  await page.evaluate(() => { (document.querySelector('canvas') as HTMLCanvasElement).getContext('2d')!.stroke = () => { throw new Error('Coverage drawing failure fixture'); }; });
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#status')).toContainText('Error de dibujo');
  const coverage = await page.coverage.stopJSCoverage();
  writeFileSync(`${evidence}/preview-coverage.json`, JSON.stringify(coverage.filter(entry => /render-(lab|model)\.(js|mjs)$/.test(entry.url)), null, 2));
  expect(errors).toEqual([]); expect(external).toEqual([]); expect(faults).toEqual([]);
});

for (const [width, height] of [[1280, 800], [390, 844], [844, 390], [320, 640], [375, 667]]) {
  test(`lab fits ${width}x${height} with focus, controls and distinct quality wording`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/render-lab.html');
    await expect(page.locator('#run')).toBeEnabled();
    await page.keyboard.press('Tab'); await expect(page.getByRole('link', { name: 'Saltar al laboratorio' })).toBeFocused();
    await page.keyboard.press('Enter'); await expect(page.locator('#lab')).toBeFocused();
    await page.locator('#treatment').selectOption('direct');
    await expect(page.locator('#quality')).toContainText('Calidad propuesta compartida');
    const result = await page.evaluate(() => {
      const controls = [...document.querySelectorAll('button, select')].map(node => { const rect = node.getBoundingClientRect(); return { width: rect.width, height: rect.height }; });
      const style = getComputedStyle(document.querySelector('select')!);
      const luminance = color => {
        const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(n => { const c = n / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
        return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
      };
      const ratio = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
      const button = getComputedStyle(document.querySelector('#run')!), muted = getComputedStyle(document.querySelector('#workload')!);
      return { overflow: document.documentElement.scrollWidth > innerWidth, controls, foreground: style.color, background: style.backgroundColor,
        contrast: { select: ratio(style.color, style.backgroundColor), action: ratio(button.color, button.backgroundColor), muted: ratio(muted.color, getComputedStyle(document.querySelector('section')!).backgroundColor) } };
    });
    expect(result.overflow).toBe(false);
    expect(result.controls.every(control => control.width >= 44 && control.height >= 44)).toBe(true);
    expect(Math.min(...Object.values(result.contrast))).toBeGreaterThanOrEqual(4.5);
    await page.locator('#treatment').focus();
    expect(await page.locator('#treatment').evaluate(node => getComputedStyle(node).outlineWidth)).toBe('3px');
    writeFileSync(`${evidence}/layout-${width}x${height}.json`, JSON.stringify(result, null, 2));
    await page.screenshot({ path: `${evidence}/lab-${width}x${height}.png`, fullPage: true });
  });
}

test('surface changes preserve partial work and touch controls remain usable with reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${process.env.BASE_URL}/render-lab.html`);
  await expect(page.locator('#run')).toBeEnabled();
  await page.locator('#run').tap();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByRole('status')).toContainText('Superficie modificada', { timeout: 10000 });
  await expect(page.locator('#results')).toContainText('Interrumpido');
  expect(await page.evaluate(() => window.renderLabReport.attempts.at(-1).status)).toBe('interrupted');
  await expect(page.locator('#download')).toBeEnabled();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await context.close();
});

test('a missing local asset leaves a visible preparation error and no fabricated results', async ({ page }) => {
  await page.goto('/render-lab.html');
  await expect(page.locator('#run')).toBeEnabled();
  const initialization = JSON.parse(await page.locator('#initialization').textContent() || '{}');
  const focused = initialization.assets.find(asset => /head-focused/.test(asset.url))?.url;
  expect(focused, 'failure fixture targets the actual loaded artSources resource').toBeTruthy();
  await page.route(focused, route => route.abort());
  await page.reload();
  await expect(page.getByRole('status')).toContainText('No se pudo preparar');
  await expect(page.locator('#run')).toBeDisabled();
  await expect(page.locator('#results tr')).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Recarga para reintentar');
});

test('current art resources prepare the lab without starting a timing run', async ({ page }) => {
  await page.goto('/render-lab.html');
  await expect(page.getByRole('status')).toContainText('Listo. La escena está quieta');
  await expect(page.locator('#run')).toBeEnabled();
  await expect(page.locator('#results tr')).toHaveCount(0);
});

test('a recurring drawing exception retains failed attempts and restores export and setup', async ({ page }) => {
  await page.goto('/render-lab.html'); await expect(page.locator('#run')).toBeEnabled();
  await page.locator('#run').click();
  await page.evaluate(() => {
    const context = (document.querySelector('canvas') as HTMLCanvasElement).getContext('2d')!;
    context.stroke = () => { throw new Error('Intentional drawing failure fixture'); };
  });
  await expect(page.locator('#download')).toBeEnabled({ timeout: 5000 });
  await expect(page.locator('#run')).toBeEnabled();
  await expect(page.locator('#results')).toContainText('Fallido');
  expect(await page.evaluate(() => window.renderLabReport.attempts.at(-1).status)).toBe('failed');
  await expect(page.locator('#status')).toContainText('Error de dibujo');
});

test('actual preview probe observes shared SVG preparation, callback work and one moved scene without scheduling work', async ({ page }) => {
  await page.addInitScript(installPreviewProbe);
  await page.goto('/index.html');
  await page.locator('#catalog-preview').scrollIntoViewIfNeeded();
  await expect(page.locator('#catalog-preview')).toHaveAttribute('data-mode','running');
  const initial = await page.evaluate(()=>({preparation:window.previewProbe.preparation,decoded:window.previewProbe.decoded,canvas:document.querySelectorAll('canvas').length,participants:document.querySelectorAll('.preview-participants > g').length}));
  expect(initial.preparation).toHaveLength(1); expect(initial.decoded).toHaveLength(3); expect(initial.canvas).toBe(0); expect(initial.participants).toBe(2);
  expect(initial.preparation[0].svgBuildAndFirstDrawMs).toBeGreaterThanOrEqual(0);
  await page.evaluate(()=>{window.previewProbe.active=true;});
  await page.waitForTimeout(200);
  const collected=await page.evaluate(()=>{window.previewProbe.active=false;return window.previewProbe.cpu.length;});
  expect(collected).toBeGreaterThan(0);
  await page.locator('[data-preview-pause]').click();
  await page.waitForTimeout(50);
  const stopped=await page.evaluate(()=>window.previewProbe.callbacks);
  await page.waitForTimeout(150);
  expect(await page.evaluate(()=>window.previewProbe.callbacks)).toBe(stopped);
  await page.locator('[data-preview-pause]').click();
  await page.locator('#view-game').click();
  await page.locator('#catalog-preview').scrollIntoViewIfNeeded();
  await expect(page.locator('#detail-preview-slot #catalog-preview')).toHaveCount(1);
  expect(await page.evaluate(()=>window.previewProbe.preparation.length)).toBe(1);
  await page.locator('[data-preview-pause]').click();
  await page.locator('#catalog-preview').screenshot({path:`${evidence}/preview-detail.png`});
  await page.locator('#back-to-games').click();
  await page.locator('#catalog-preview').screenshot({path:`${evidence}/preview-catalog.png`});
  writeFileSync(`${evidence}/preview-probe.json`,JSON.stringify(initial,null,2));
});
