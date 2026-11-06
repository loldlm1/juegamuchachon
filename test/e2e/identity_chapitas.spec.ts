import { expect, test, type Page, type Locator } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const identityReview = process.env.IDENTITY_REVIEW === '1';
if (identityReview && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!identityReview, 'Standalone identity bundle only; opt in with IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_CHAPITAS_EVIDENCE_DIR || 'tmp/spec64-71-evidence');
if (identityReview) mkdirSync(evidence, { recursive: true });
async function open(page: Page, query = '') {
  const response = await page.goto(`/chapitas.html${query}`);
  expect(response?.status()).toBe(200);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(img => img.decode())); });
}
async function snapshot(page: Page, filename: string) {
  // Full-page capture must start at the top: Chromium otherwise paints an
  // offscreen fixed skip link at its previous document scroll offset.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  expect(await page.locator('.skip-link').evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: resolve(evidence, filename), fullPage: true });
}
async function review(page: Page) { await page.getByText('Revisar chapitas', { exact: true }).click(); }
async function balances(page: Page, available: string, reserved: string) {
  await expect(page.locator('#available-balance')).toHaveText(available);
  await expect(page.locator('#reserved-balance')).toHaveText(reserved);
}
async function send(page: Page, kind: 'recharge' | 'withdrawal', value: string) {
  await page.locator(`#${kind}-amount`).fill(value);
  await page.locator(`#${kind}-form button[type=submit]`).click();
}
async function contrast(target: Locator, property = 'color') {
  return target.evaluate((el, prop) => {
    const rgb = (value: string) => value.match(/[\d.]+/g)!.map(Number).slice(0,3).map(n => { n /= 255; return n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4; });
    const lum = (v: number[]) => v[0]*.2126 + v[1]*.7152 + v[2]*.0722;
    let parent: Element | null = prop === 'outlineColor' ? el.parentElement : el;
    while (parent && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement;
    const back = lum(rgb(getComputedStyle(parent!).backgroundColor));
    const front = lum(rgb(getComputedStyle(el).getPropertyValue(prop)));
    return (Math.max(front,back)+.05)/(Math.min(front,back)+.05);
  }, property);
}

test('confirmed catalog exposes a chapitas journey through its current account action', async ({ page }) => {
  expect((await page.goto('/'))?.status()).toBe(200);
  await page.getByText('Revisar estados', { exact: true }).click();
  await page.getByLabel('Cuenta de muestra').selectOption('signed-in');
  await page.getByRole('button', { name: 'Perfil de Arepita', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Ver mis chapitas', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Ver mis chapitas', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tus chapitas, bien claras', exact: true })).toBeVisible();
});

test('catalog utility dialogs clear previous actions and lead to actual access', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Revisar estados', { exact: true }).click();
  await page.getByLabel('Cuenta de muestra').selectOption('signed-in');
  const profile = page.getByRole('button', { name: 'Perfil de Arepita', exact: true });
  await profile.click();
  await expect(page.getByRole('dialog').getByRole('heading')).toBeFocused();
  await expect(page.getByRole('link', { name: 'Ver mis chapitas', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explorar mi cuenta', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(profile).toBeFocused();
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Culebreo', level: 1, exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Practicar', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Explorar práctica', exact: true })).toBeVisible();
  await expect(page.locator('#account-sample, #chapitas-sample')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByLabel('Cuenta de muestra').selectOption('signed-out');
  await page.getByRole('button', { name: 'Chapitas', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Inicia sesión con correo confirmado');
  await expect(page.locator('#practice-sample, #chapitas-sample')).toHaveCount(0);
  await page.getByRole('link', { name: 'Explorar acceso', exact: true }).click({ timeout: 3000 });
  await expect(page.locator('#login-panel')).toBeVisible();
  await page.goto('/');
  await page.getByText('Revisar estados', { exact: true }).click();
  await page.getByLabel('Cuenta de muestra').selectOption('unverified');
  await page.getByRole('button', { name: 'Chapitas', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Confirma tu correo');
  await page.getByRole('link', { name: 'Confirmar correo', exact: true }).click();
  await expect(page.locator('#verification-panel')).toBeVisible();
  await expect(page.locator('#account-fixture')).toHaveValue('unverified');
  await page.goto('/');
  await page.getByText('Revisar estados', { exact: true }).click();
  await page.getByLabel('Cuenta de muestra').selectOption('signed-in');
  await page.getByRole('button', { name: 'Chapitas', exact: true }).click();
  await expect(page).toHaveURL(/chapitas.html\?account=signed-in$/);
  await page.getByRole('link', { name: 'Ver salas', exact: true }).click();
  await page.getByRole('link', { name: 'Ver mis chapitas', exact: true }).click();
  await expect(page).toHaveURL(/chapitas.html/);
});

for (const account of ['signed-out','unverified']) {
  test(`chapita access gates reach actual account flow for ${account}`, async ({ page }) => {
    await open(page, `?account=${account}`);
    await page.getByRole('link', { name: 'Chapitas', exact: true }).click();
    await expect(page.locator('#wallet-content')).toBeHidden();
    await expect(page.locator('#access-panel')).toBeVisible();
    const destination = account === 'signed-out' ? './account.html?view=login' : './account.html?view=verification&account=unverified';
    await expect(page.locator('#access-next')).toHaveAttribute('href', destination, { timeout: 3000 });
    await review(page);
    await page.getByLabel('Cuenta de muestra').selectOption('signed-in');
    await balances(page, '383,33', '100');
    await open(page, `?account=${account}`);
    await page.locator('#access-next').click();
    await expect(page.locator(account === 'signed-out' ? '#login-panel' : '#verification-panel')).toBeVisible();
    if (account === 'unverified') await expect(page.locator('#account-fixture')).toHaveValue('unverified');
  });
}

test('whole recarga input, exact withdrawal and wallet bounds reject without losing correctable text', async ({ page }) => {
  await open(page);
  for (const value of ['', '0','-1','+1','1e2',' 10','1.000','10,01','90000000001','9999999999999999']) {
    await send(page, 'recharge', value);
    await expect(page.locator('#recharge-amount')).toBeFocused();
    await expect(page.locator('#recharge-amount')).toHaveValue(value);
    await expect(page.locator('#recharge-amount')).toHaveAttribute('aria-invalid','true');
    await expect(page.locator('#recharge-error')).toBeVisible();
    await balances(page,'383,33','100');
  }
  await page.locator('#recharge-amount').fill('10,00');
  await expect(page.locator('#recharge-amount')).toHaveAttribute('aria-invalid','false');
  await send(page,'recharge','90000000000');
  await expect(page.locator('#recharge-error')).toContainText('límite');
  for (const value of ['0,001','0','383,34']) {
    await send(page,'withdrawal',value);
    await expect(page.locator('#withdrawal-amount')).toHaveValue(value);
    await expect(page.locator('#withdrawal-amount')).toBeFocused();
    await expect(page.locator('#withdrawal-error')).toBeVisible();
  }
  await send(page,'withdrawal','0.01');
  await balances(page,'383,32','100,01');
  await expect(page.locator('#request-title')).toBeFocused();
  await expect(page.locator('#request-status')).toHaveText('◷ Pendiente');
  await expect(page.locator('#request-copy')).toContainText('reservado');
  await expect(page.locator('#recharge-form button')).toBeDisabled();
});

for (const kind of ['recharge','withdrawal'] as const) {
  test(`${kind} request and separate outcome fixtures keep exact accounting and request meaning`, async ({ page }) => {
    test.setTimeout(60000);
    await open(page);
    await send(page,kind,kind === 'recharge' ? '10,00' : '3,33');
    await expect(page.locator('#request-status')).toHaveText('◷ Pendiente');
    await balances(page,kind === 'recharge' ? '383,33' : '380',kind === 'recharge' ? '100' : '103,33');
    await snapshot(page, `${kind}-pending-1280.png`);
    await review(page);
    await page.getByLabel('Estado de la solicitud de muestra').selectOption('completed');
    await expect(page.locator('#request-status')).toHaveText('✓ Completada');
    await balances(page,kind === 'recharge' ? '393,33' : '380','100');
    await snapshot(page, `${kind}-completed-1280.png`);
    await page.getByLabel('Estado de la solicitud de muestra').selectOption('failed');
    await expect(page.locator('#request-status')).toHaveText('! Fallida');
    await balances(page,'383,33','100');
    await expect(page.locator('#request-copy')).toContainText(kind === 'recharge' ? 'no se acreditó' : 'reserva se liberó');
    await snapshot(page, `${kind}-failed-1280.png`);
    await page.getByLabel('Estado de la solicitud de muestra').selectOption('pending');
    await balances(page,kind === 'recharge' ? '383,33' : '380',kind === 'recharge' ? '100' : '103,33');
    await page.getByRole('button', { name:'Preparar otra muestra',exact:true }).click();
    await expect(page.locator(`#${kind}-amount`)).toBeFocused();
    await expect(page.locator(`#${kind}-amount`)).toHaveValue(kind === 'recharge' ? '10,00' : '3,33');
    await balances(page,'383,33','100');
  });
}

test('empty wallet permits the exact maximum recarga and a fractional maximum withdrawal', async ({ page }) => {
  await open(page);
  await review(page);
  await page.getByLabel('Actividad de muestra').selectOption('empty');
  await balances(page,'0','0');
  await snapshot(page, 'empty-wallet-1280.png');
  await send(page,'recharge','90000000000');
  await page.getByLabel('Estado de la solicitud de muestra').selectOption('completed');
  await balances(page,'90.000.000.000','0');
  await page.getByRole('button',{name:'Preparar otra muestra',exact:true}).click();
  await page.getByLabel('Actividad de muestra').selectOption('available');
  await page.getByLabel('Importes y texto largos').check();
  await send(page,'withdrawal','89999999899,99');
  await balances(page,'0','89.999.999.999,99');
});

test('activity empty/loading/error/unavailable/partial/recovered states have meaningful recovery', async ({ page }) => {
  await open(page);
  await review(page);
  for (const state of ['empty','loading','error','unavailable','partial']) {
    await page.getByLabel('Actividad de muestra').selectOption(state);
    await expect(page.locator('#activity-feedback')).toBeVisible();
    await page.locator('#activity-recovery').click();
    await expect(page.locator('#activity-list')).toBeVisible();
    await expect(page.locator('#activity-title')).toBeFocused();
    await expect(page.locator('#activity-list > li')).toHaveCount(6);
  }
});

test('activity reads distinguish unknown balances, retained confirmed data and capped history without settling a request', async ({ page }) => {
  await open(page);
  await expect(page.locator('#activity-scope')).toContainText('Solo tu cuenta');
  await expect(page.locator('#activity-completeness')).toContainText('6 movimientos de esta muestra');
  await expect(page.locator('#activity-source-limit')).toContainText('últimos 100');
  await send(page, 'withdrawal', '3,33');
  await review(page);
  for (const state of ['partial', 'stale']) {
    await page.getByLabel('Actividad de muestra').selectOption(state);
    await balances(page, '380', '103,33');
    await expect(page.locator('#balance-confirmation')).toContainText('Último saldo confirmado');
    await expect(page.locator('#activity-freshness')).toContainText('06/11/2026');
    await expect(page.locator('#activity-completeness')).toContainText(state === 'partial' ? '3 de 6' : '6 movimientos');
    await expect(page.locator('#request-status')).toHaveText('◷ Pendiente');
    await page.locator('#activity-refresh').click();
    await expect(page.locator('#activity-title')).toBeFocused();
    await expect(page.locator('#activity-state')).toHaveValue('success');
    await balances(page, '380', '103,33');
  }
  for (const state of ['loading', 'error', 'unavailable']) {
    await page.getByLabel('Actividad de muestra').selectOption(state);
    await balances(page, 'Sin confirmar', 'Sin confirmar');
    await expect(page.locator('#balance-confirmation')).toContainText('No hay un saldo confirmado');
    await expect(page.locator('#activity-completeness')).toContainText('Sin confirmar');
    await expect(page.locator('#request-status')).toHaveText('◷ Pendiente');
    await page.locator('#activity-recovery').click();
    await balances(page, '380', '103,33');
    await expect(page.locator('#request-status')).toHaveText('◷ Pendiente');
  }
});

test('pending recharge capacity is separate from available and reserved, with useful local next steps', async ({ page }) => {
  await open(page);
  await send(page, 'recharge', '10');
  await balances(page, '383,33', '100');
  await expect(page.locator('#incoming-capacity')).toContainText('10 chapitas');
  await expect(page.locator('#incoming-capacity')).toContainText('no es saldo disponible');
  await expect(page.locator('#real-payments')).toContainText('no están disponibles');
  await expect(page.getByRole('link', { name: 'Ver mi ranking', exact: true })).toHaveAttribute('href', './ranking.html');
  for (const account of ['signed-out', 'unverified']) {
    await open(page, `?account=${account}`);
    await expect(page.locator('#access-practice')).toHaveAttribute('href', `./practice.html?account=${account}`);
  }
});

test('refresh keeps a known new wallet empty and cannot manufacture funds or activity', async ({ page }) => {
  await open(page);
  await review(page);
  await page.getByLabel('Actividad de muestra').selectOption('empty');
  await page.locator('#activity-refresh').click();
  await balances(page, '0', '0');
  await expect(page.locator('#activity-completeness')).toContainText('0 movimientos');
  await expect(page.locator('#activity-list')).toBeHidden();
  await page.locator('#activity-recovery').click();
  await balances(page, '383,33', '100');
  await expect(page.locator('#activity-list > li')).toHaveCount(6);
});

for (const [width,height] of [[320,812],[375,812],[390,844],[844,390],[1280,800]]) {
  test(`long amounts, labels, statuses and touch controls remain readable at ${width}x${height}`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width,height });
    await open(page);
    await review(page);
    await page.getByLabel('Importes y texto largos').check();
    await expect(page.locator('#wallet-account')).toHaveText('ArepitaConQuesoYGuasacacaDelÁvila ✓');
    await page.getByLabel('Actividad de muestra').selectOption('partial');
    await send(page,'withdrawal','0,01');
    await expect(page.locator('#available-balance')).toHaveText('89.999.999.899,98');
    const layout = await page.evaluate(() => {
      const numeric = [...document.querySelectorAll<HTMLElement>('.amount-number')].filter(el => el.getClientRects().length).map(el => {
        const range = document.createRange(); range.selectNodeContents(el);
        const box=range.getBoundingClientRect();
        return { text:el.textContent, lines:range.getClientRects().length, left:box.left, right:box.right, width:box.width, whiteSpace:getComputedStyle(el).whiteSpace };
      });
      return { page:document.documentElement.scrollWidth, viewport:innerWidth, numeric };
    });
    expect(layout.page).toBeLessThanOrEqual(width);
    for (const item of layout.numeric) { expect(item.lines).toBe(1); expect(item.whiteSpace).toBe('nowrap'); expect(item.left).toBeGreaterThanOrEqual(0); expect(item.right).toBeLessThanOrEqual(width); }
    for (const selector of ['#request-copy', 'label[for=recharge-amount]', '.wallet-help']) {
      expect(await page.locator(selector).first().evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
    }
    const readings: Record<string,number> = {};
    for (const selector of ['#available-balance','#request-status','#request-copy','#activity-feedback','label[for=recharge-amount]','.wallet-help']) {
      readings[selector] = await contrast(page.locator(selector).first());
      expect(readings[selector]).toBeGreaterThanOrEqual(4.5);
    }
    for (const selector of ['#request-reset','#activity-recovery']) {
      const box = await page.locator(selector).boundingBox(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
      await page.locator(selector).scrollIntoViewIfNeeded();
      expect(await page.locator(selector).evaluate(el => { const r=el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)); })).toBe(true);
    }
    await page.locator('#request-reset').focus();
    expect(await contrast(page.locator('#request-reset'),'outline-color')).toBeGreaterThanOrEqual(3);
    await page.locator('#available-balance').scrollIntoViewIfNeeded();
    await snapshot(page, `chapitas-long-${width}x${height}.png`);
    writeFileSync(resolve(evidence,`layout-contrast-${width}x${height}.json`),JSON.stringify({layout,contrast:readings},null,2));
  });
}

test('keyboard form feedback is associated, recovers and retains input across both forms', async ({ page }) => {
  await open(page);
  await page.getByRole('link',{name:'Saltar a mis chapitas',exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await page.locator('#withdrawal-amount').fill('2,22');
  await send(page,'recharge','1,01');
  await expect(page.locator('#recharge-amount')).toHaveAttribute('aria-describedby','recharge-hint recharge-error');
  await expect(page.locator('#recharge-error')).toHaveAttribute('role','alert');
  await page.locator('#recharge-amount').fill('1');
  await expect(page.locator('#recharge-error')).toBeHidden();
  await page.locator('#recharge-amount').press('Enter');
  await expect(page.locator('#request-status')).toContainText('Pendiente');
  await page.getByRole('button',{name:'Preparar otra muestra',exact:true}).click();
  await expect(page.locator('#withdrawal-amount')).toHaveValue('2,22');
  await snapshot(page, 'retained-input-1280.png');
});

test('all request outcomes stay local without storage, cookies, real requests or script injection', async ({ page, context }) => {
  const requests: string[]=[]; const errors: string[]=[];
  page.on('request',r=>requests.push(`${r.method()} ${r.url()}`)); page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(() => { for (const key of ['setItem','removeItem','clear']) Object.defineProperty(Storage.prototype,key,{value(){throw new Error('Storage mutation');}}); });
  await open(page);
  const loaded=requests.length;
  await send(page,'recharge','<script>bad');
  await expect(page.locator('#recharge-error')).toBeVisible();
  await send(page,'recharge','1');
  await review(page);
  for (const outcome of ['completed','failed','pending']) await page.getByLabel('Estado de la solicitud de muestra').selectOption(outcome);
  expect(requests.slice(loaded)).toEqual([]);
  expect(requests.every(r=>r.startsWith(`GET ${new URL(process.env.BASE_URL!).origin}/`))).toBe(true);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length,db:typeof indexedDB}))).toEqual({local:0,session:0,db:'object'});
  expect(errors).toEqual([]);
});

test('connected browser journeys capture raw controller coverage in one navigation', async ({ page }) => {
  await page.coverage.startJSCoverage({resetOnNavigation:false});
  await open(page,'?account=invalid');
  await review(page);
  for (const account of ['signed-out','unverified','signed-in']) await page.getByLabel('Cuenta de muestra').selectOption(account);
  for (const state of ['empty','loading','error','unavailable','partial','stale','success','available']) {
    await page.getByLabel('Actividad de muestra').selectOption(state); if (state !== 'available' && state !== 'success') await page.locator('#activity-recovery').click();
  }
  await page.getByLabel('Importes y texto largos').check(); await page.getByLabel('Importes y texto largos').uncheck();
  for (const value of ['','0','1,001','9999999999999999','90000000001','90000000000','1,01','1.00']) await send(page,'recharge',value);
  for(const outcome of ['failed','completed','pending']) await page.getByLabel('Estado de la solicitud de muestra').selectOption(outcome);
  await page.locator('#request-reset').click();
  for(const value of ['-2','0','383,34','3,33']) await send(page,'withdrawal',value);
  for(const outcome of ['failed','completed','pending']) await page.getByLabel('Estado de la solicitud de muestra').selectOption(outcome);
  await page.locator('#request-reset').click();
  await page.locator('#recharge-amount').fill('1,11'); await page.locator('#recharge-amount').press('Enter'); await page.locator('#recharge-amount').fill('2');
  await page.getByRole('link',{name:'Saltar a mis chapitas',exact:true}).focus(); await page.keyboard.press('Enter');
  const coverage=(await page.coverage.stopJSCoverage()).filter(c=>c.url.endsWith('/chapitas.js'));
  writeFileSync(resolve(evidence,'coverage.json'),JSON.stringify(coverage,null,2));
  expect(coverage).toHaveLength(1);
});
