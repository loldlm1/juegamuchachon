import { expect, test } from './support/private';
import { readFileSync } from 'node:fs';
import { registerAndConfirm } from './support/player';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(90_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Private fixture requires explicit isolated runner.');
test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    for (const key of ['message', 'stack'] as const) {
      if (error[key]) error[key] = error[key]!.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
    }
  }
});

test('local worker practice bounds work, validates messages, recovers and leaves financial state unchanged', async ({ page }) => {
  await registerAndConfirm(page, 'practice');
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('12,34');
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas');
  const before = await page.locator('section[aria-label="Movimientos de saldo"]').innerText();
  const unexpected: string[] = [];
  let workerResponse: {status: number, contentType: string | undefined} | null = null;
  page.on('response', response => {
    if (response.url().endsWith('/practica/integracion/worker.js')) workerResponse = {status: response.status(), contentType: response.headers()['content-type']};
  });
  page.on('request', request => {
    const url = new URL(request.url());
    if (/\/salas|\/saldo\/(recargas|retiros)|\/socket|\/game/.test(url.pathname)) unexpected.push(url.pathname);
  });
  await page.addInitScript(() => {
    const Original = window.Worker;
    (window as any).__activePracticeWorkers = 0;
    (window as any).__practiceWorkers = [];
    window.Worker = class extends Original {
      live = true;
      runId: string | null = null;
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener('error', event => { (window as any).__practiceWorkerError = event.message; });
        (window as any).__activePracticeWorkers++;
        (window as any).__practiceWorkers.push(this);
      }
      postMessage(data: any) {
        if (data.type === 'start') this.runId = data.run_id;
        super.postMessage(data);
      }
      terminate() {
        if (this.live) { this.live = false; (window as any).__activePracticeWorkers--; }
        super.terminate();
      }
    } as typeof Worker;
  });
  await page.goto('/practica/integracion');
  const root = page.locator('#local-practice');
  await expect(root).toHaveAttribute('data-status', 'idle');
  await page.locator('#practice-start').click();
  await expect(root).toHaveAttribute('data-status', 'running');
  await page.locator('#practice-input').click();
  try { await expect(page.locator('#practice-state')).toContainText('Jugador: 1'); }
  catch {
    const diagnostic = await page.evaluate(() => ({status: document.querySelector('#local-practice')?.getAttribute('data-status'), workerError: (window as any).__practiceWorkerError || null, active: (window as any).__activePracticeWorkers}));
    throw new Error(`Local practice did not accept input: ${JSON.stringify({...diagnostic, workerResponse})}`);
  }
  await page.evaluate(() => {
    const worker = (window as any).__practiceWorkers.at(-1);
    worker.postMessage({v: 1, run_id: '00000000-0000-0000-0000-000000000000', type: 'dispose'});
  });
  await expect(root).toHaveAttribute('data-status', 'running');
  for (let index = 0; index < 4; index++) await page.locator('#practice-reset').click();
  await expect.poll(() => page.evaluate(() => (window as any).__activePracticeWorkers)).toBe(1);
  await page.locator('#practice-fail').click();
  await expect(root).toHaveAttribute('data-status', 'error');
  await expect(page.locator('#practice-status')).toContainText('sin afectar tu saldo');
  await expect.poll(() => page.evaluate(() => (window as any).__activePracticeWorkers)).toBe(0);
  await page.locator('#practice-reset').click();
  await expect(root).toHaveAttribute('data-status', 'running');
  await page.evaluate(() => {
    const worker = (window as any).__practiceWorkers.at(-1);
    worker.postMessage({v: 1, run_id: worker.runId, type: 'input', action: 'x'.repeat(5000)});
  });
  await expect(root).toHaveAttribute('data-status', 'error');
  await page.locator('#practice-reset').click();
  await expect(root).toHaveAttribute('data-status', 'completed');
  await expect(page.locator('#practice-state')).toContainText('Pasos: 40');
  await expect.poll(() => page.evaluate(() => (window as any).__activePracticeWorkers)).toBe(0);
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', {persisted: true}));
    window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true}));
  });
  await page.locator('#practice-start').click();
  await expect(root).toHaveAttribute('data-status', 'running');
  await page.locator('#practice-reset').click();
  await page.locator('#practice-exit').click();
  await expect(root).toHaveAttribute('data-status', 'disposed');
  await expect.poll(() => page.evaluate(() => (window as any).__activePracticeWorkers)).toBe(0);
  await page.locator('#practice-reset').click();
  await page.getByRole('link', { name: 'Volver al catálogo', exact: true }).click();
  expect(unexpected).toEqual([]);
  const forged = await page.request.post('/practica/integracion/completar', {data: {winner: 'self', prize: '999999'}});
  expect(forged.status()).toBe(404);
  await page.goto('/saldo');
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas');
  await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');
  expect(await page.locator('section[aria-label="Movimientos de saldo"]').innerText()).toBe(before);
});

test('an unresponsive local worker is terminated within the practice budget', async ({ page }) => {
  await registerAndConfirm(page, 'practice-timeout');
  await page.route('**/practica/integracion/worker.js', route => route.fulfill({status: 200, contentType: 'text/javascript', body: 'onmessage = () => {}'}));
  await page.goto('/practica/integracion');
  await page.locator('#practice-start').click();
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'running');
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'error', {timeout: 11_000});
  await expect(page.locator('#practice-status')).toContainText('Puedes reiniciar');
});

test('a missing browser capability fails locally without leaving broken controls', async ({ page }) => {
  await registerAndConfirm(page, 'practice-capability');
  await page.goto('/practica/integracion');
  await page.evaluate(() => Object.defineProperty(window.crypto, 'randomUUID', {configurable: true, value: () => {throw new Error('simulated missing browser capability')}}));
  await page.locator('#practice-start').click();
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'error');
  await expect(page.locator('#practice-reset')).toBeEnabled();
});

test('the practice component restores controls after persisted page lifecycle events', async ({ page }) => {
  await registerAndConfirm(page, 'practice-lifecycle');
  await page.goto('/practica/integracion');
  const section = await page.locator('#local-practice').evaluate(element => {
    const clone = element.cloneNode(true) as HTMLElement;
    clone.removeAttribute('data-initialized');
    return clone.outerHTML;
  });
  // Isolate the actual component and server-rendered controls from LiveSocket's
  // global pageshow reload, while retaining normal same-origin resource gates.
  const source = readFileSync('assets/js/practice.js', 'utf8');
  await page.route('**/isolated-practice-lifecycle', route => route.fulfill({status: 200, contentType: 'text/html', body: `<!doctype html><html lang="es-VE"><head><meta charset="utf-8"></head><body>${section}<script type="module">${source}\ninitPractice()</script></body></html>`}));
  await page.goto('/isolated-practice-lifecycle');
  await page.locator('#practice-start').click();
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'running');
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', {persisted: true}));
    window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true}));
  });
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'idle');
  await page.locator('#practice-start').click();
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'running');
  await page.locator('#practice-input').click();
  await expect(page.locator('#practice-state')).toContainText('Jugador: 1');
  await page.locator('#practice-exit').click();
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'disposed');
});
