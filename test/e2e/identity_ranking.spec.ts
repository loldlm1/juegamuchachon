import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const enabled=process.env.IDENTITY_REVIEW === '1';
if(enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!enabled,'Standalone identity bundle only; set IDENTITY_REVIEW=1 and BASE_URL.');
const evidence=resolve(process.env.IDENTITY_RANKING_EVIDENCE_DIR || 'tmp/spec83-92-evidence');
if(enabled) mkdirSync(evidence,{recursive:true});
const summary=(page:Page)=>page.locator('[data-ranking="summary"]');
const feedback=(page:Page)=>page.getByRole('status',{name:'Estado de los datos'});
const own=(page:Page)=>page.getByRole('region',{name:'Tu resultado en el ranking'});
const readCount=(page:Page)=>page.evaluate(()=>(window as any).rankingReview.reads);
async function review(page:Page){await page.getByText('Revisar estados',{exact:true}).click();}
async function scenario(page:Page,value:string,account='C') {await page.getByRole('combobox',{name:'Escenario sintético',exact:true}).selectOption(value);await page.getByRole('combobox',{name:'Cuenta propia de ejemplo',exact:true}).selectOption(account);await page.getByRole('button',{name:'Cargar escenario sintético',exact:true}).click();}
async function outcome(page:Page,value:string){await page.getByRole('combobox',{name:'Próxima lectura local',exact:true}).selectOption(value);}
async function release(page:Page,index=0){await page.evaluate(index=>(window as any).rankingReview.release(index),index);}
test('weekly Culebreo default exposes complete population, actual history and exact finish-date meaning',async({page})=>{
 await page.goto('/ranking.html');await expect(summary(page)).toHaveText('12 de 14');
 await page.screenshot({path:resolve(evidence,'ranking-default-1280.png'),fullPage:true});
 await expect(page.getByRole('button',{name:'Esta semana',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#period-copy')).toContainText('02/11/2026 al 08/11/2026');
 await expect(page.locator('.ranking-selection')).toContainText('Culebreo');
 await expect(page.locator('.ranking-selection')).toContainText('America/Caracas');
 await expect(page.locator('.ranking-selection')).toContainText('fecha de finalización');
 await expect(page.locator('#ranking-table tbody tr')).toHaveCount(10);
 await expect(own(page)).toContainText('−10,00');await expect(own(page)).toContainText('Sin puesto');
 await page.getByRole('button',{name:'Histórico',exact:true}).click();
 await expect(page.locator('#period-copy')).toContainText('12/10/2026');await expect(page.locator('#period-copy')).toContainText('hasta el corte');
 await expect(summary(page)).toHaveText('13 de 15');
 await page.getByRole('button',{name:'Hoy',exact:true}).click();await expect(page.locator('#period-copy')).toContainText('05/11/2026');
});
test('constituent gains AND losses produce B then A, 2/4 and truthful own positive zero loss absent signed-out',async({page})=>{
 await page.goto('/ranking.html');await review(page);await scenario(page,'four');
 await expect(summary(page)).toHaveText('2 de 4');await expect(page.locator('#ranking-rows td:first-of-type')).toHaveText(['Bocadito','Arepita']);await expect(page.locator('.ranking-amount')).toHaveText(['+50,00','+10,00']);
 await expect(own(page)).toContainText('−10,00');await expect(own(page)).toContainText('Sin puesto');
 await page.locator('#ranking-component').screenshot({path:resolve(evidence,'ranking-four-own-loss.png')});
 for(const [account,amount,text] of [['D','0,00','Sin beneficio ni pérdida'],['A','+10,00','Puesto 2'],['missing','—','Aún no tienes partidas'],['','—','Sin sesión de ejemplo']]){
  await scenario(page,'four',account);await expect(page.locator('[data-ranking="own-net"]')).toHaveText(amount);await expect(own(page)).toContainText(text);
 }
 await scenario(page,'standard','A');await expect(own(page)).toContainText('Puesto 12');await expect(own(page)).toContainText('Fuera de los diez');await expect(summary(page)).toHaveText('12 de 14');
 await scenario(page,'empty');await expect(summary(page)).toHaveText('0 de 0');await expect(page.locator('[data-ranking="empty"]')).toContainText('Todavía no hay cuentas');
 await scenario(page,'nonpositive','D');await expect(summary(page)).toHaveText('0 de 2');await expect(page.locator('[data-ranking="empty"]')).toContainText('ninguna suma');await expect(own(page)).toContainText('0,00');
});
test('entry selection manual reads only; redundant clicks, presentation and idle time read nothing',async({page})=>{
 await page.clock.install();await page.goto('/ranking.html');await expect(summary(page)).toHaveText('12 de 14');expect(await readCount(page)).toBe(1);
 await page.getByRole('button',{name:'Esta semana',exact:true}).click();await review(page);await page.getByLabel('Nombres largos',{exact:true}).check();expect(await readCount(page)).toBe(1);
 await page.clock.fastForward(120000);expect(await readCount(page)).toBe(1);
 await page.getByRole('button',{name:'Hoy',exact:true}).click();await expect(summary(page)).toHaveText('12 de 14');expect(await readCount(page)).toBe(2);
 await page.getByRole('button',{name:'Actualizar ranking',exact:true}).click();await expect(feedback(page)).toContainText('Lectura completa');expect(await readCount(page)).toBe(3);
 await outcome(page,'deferred');await page.getByRole('button',{name:'Actualizar ranking',exact:true}).click();await expect(page.getByRole('button',{name:'Actualizar ranking',exact:true})).toBeDisabled();await page.getByRole('button',{name:'Hoy',exact:true}).click();expect(await readCount(page)).toBe(4);await release(page);await expect(feedback(page)).toContainText('Lectura completa');
});
test('failed partial unknown mismatched refresh retains only older same-scope complete bundle',async({page})=>{
 await page.goto('/ranking.html');await review(page);await scenario(page,'four');await expect(summary(page)).toHaveText('2 de 4');
 const timestamp=await page.locator('[data-ranking="last"]').textContent();
 for(const value of ['error','partial','unknown','mismatch']){
  await outcome(page,value);await page.getByRole('button',{name:'Actualizar ranking',exact:true}).click();await expect(feedback(page)).toContainText('datos anteriores');await expect(summary(page)).toHaveText('2 de 4');await expect(page.locator('[data-ranking="last"]')).toHaveText(timestamp!);await expect(page.locator('[data-ranking="cutoff"]')).toContainText('Lectura anterior');
  if(value==='partial') await page.locator('#ranking-component').screenshot({path:resolve(evidence,'ranking-stale.png')});
 }
 await page.getByRole('button',{name:'Hoy',exact:true}).click();await expect(page.getByRole('region',{name:'Lectura no disponible'})).toBeVisible();await expect(summary(page)).not.toBeVisible();await expect(feedback(page)).toContainText('No significa cero');await expect(own(page)).not.toBeVisible();
 await page.locator('#ranking-component').screenshot({path:resolve(evidence,'ranking-unavailable.png')});
 await outcome(page,'ready');await page.getByRole('button',{name:'Volver a intentar',exact:true}).click();await expect(summary(page)).toHaveText('2 de 4');await expect(page.getByRole('button',{name:'Hoy',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.locator('[data-ranking="last"]')).not.toHaveText(timestamp!);
});
test('controlled A to B to A ignores the earliest A and later B, committing latest complete bundle atomically',async({page})=>{
 await page.goto('/ranking.html');await review(page);await outcome(page,'deferred');
 await page.getByRole('button',{name:'Hoy',exact:true}).click();await page.getByRole('button',{name:'Histórico',exact:true}).click();await page.getByRole('button',{name:'Hoy',exact:true}).click();
 expect(await page.evaluate(()=>(window as any).rankingReview.pending)).toBe(3);await expect(summary(page)).not.toBeVisible();
 await release(page,0);await expect(summary(page)).not.toBeVisible();await expect(feedback(page)).toContainText('Consultando');
 await release(page,1);await expect(summary(page)).toHaveText('12 de 14');await expect(page.locator('#period-copy')).toContainText('05/11/2026');
 const cutoff=await page.locator('[data-ranking="cutoff"]').textContent();await release(page,0);await expect(summary(page)).toHaveText('12 de 14');await expect(page.locator('[data-ranking="cutoff"]')).toHaveText(cutoff!);
});
test('late settlement/correction changes prior finish period, never advances money through reads',async({page})=>{
 await page.goto('/ranking.html');await review(page);await scenario(page,'four');await expect(summary(page)).toHaveText('2 de 4');
 await page.getByRole('combobox',{name:'Escenario sintético',exact:true}).selectOption('corrected');await page.getByRole('button',{name:'Actualizar ranking',exact:true}).click();await expect(summary(page)).toHaveText('3 de 4');await expect(own(page)).toContainText('+10,00');
 await page.getByRole('button',{name:'Hoy',exact:true}).click();await expect(summary(page)).toHaveText('2 de 4');await expect(own(page)).toContainText('−10,00');await expect(page.locator('#ranking-rules')).toContainText('no liquida');
});
test('ranking keyboard focus, touch, local resources and visible exact large/tie evidence',async({page,browser})=>{
 const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});page.on('requestfailed',r=>errors.push(r.url()));page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});page.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==new URL(process.env.BASE_URL!).origin)requests.push(r.url());});
 await page.goto('/ranking.html');await page.keyboard.press('Tab');await expect(page.getByRole('link',{name:'Saltar al contenido',exact:true})).toBeFocused();await page.keyboard.press('Enter');await expect(page.locator('#main')).toBeFocused();
 await review(page);await scenario(page,'large');await page.getByLabel('Nombres largos',{exact:true}).check();await expect(page.locator('#ranking-rows th')).toHaveText(['1 · empate','1 · empate']);await expect(page.locator('.ranking-amount')).toHaveText(['+1.650.000.000,00','+1.650.000.000,00']);
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));});
 for(const size of [{width:1280,height:800},{width:390,height:844}]){await page.setViewportSize(size);await page.locator('#ranking-component').screenshot({path:resolve(evidence,`ranking-large-${size.width}.png`)});}
 expect(errors).toEqual([]);expect(requests).toEqual([]);
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});const touch=await context.newPage();await touch.goto(`${process.env.BASE_URL}/ranking.html`);await touch.getByRole('button',{name:'Histórico',exact:true}).tap();await expect(touch.getByRole('button',{name:'Histórico',exact:true})).toHaveAttribute('aria-pressed','true');await context.close();
});
test('owned ranking scripts report V8 executable ranges without claiming native branch coverage',async({page})=>{
 await page.coverage.startJSCoverage();await page.goto('/ranking.html');await review(page);
 for(const value of ['four','standard','large','empty','nonpositive','corrected']) await scenario(page,value);
 for(const account of ['A','B','C','D','missing','']) await scenario(page,'four',account);
 await page.getByLabel('Nombres largos',{exact:true}).check();await page.getByLabel('Nombres largos',{exact:true}).uncheck();
 for(const value of ['error','partial','unknown','mismatch','ready']){await outcome(page,value);await page.getByRole('button',{name:'Actualizar ranking',exact:true}).click();await expect(page.locator('#ranking-component')).not.toHaveAttribute('aria-busy','true');}
 for(const period of ['Hoy','Histórico','Esta semana']) await page.getByRole('button',{name:period,exact:true}).click();
 await outcome(page,'error');await page.getByRole('button',{name:'Hoy',exact:true}).click(); // cached own scope remains stale
 await outcome(page,'deferred');await page.getByRole('button',{name:'Actualizar ranking',exact:true}).click();await page.getByRole('button',{name:'Completar lectura retenida',exact:true}).click();await expect(feedback(page)).toContainText('Lectura completa');
 const reads=await readCount(page);await page.getByRole('button',{name:'Actualizar ranking',exact:true}).click();
 expect(await page.evaluate(()=>(window as any).rankingReview.pending)).toBe(1);expect(await readCount(page)).toBe(reads+1);
 await release(page);await expect(feedback(page)).toContainText('Lectura completa');
 await page.keyboard.press('Home');await page.locator('.skip-link').evaluate((node:HTMLElement)=>node.click());
 const scripts=(await page.coverage.stopJSCoverage()).filter(s=>/\/ranking(?:-model|-fixtures|-view|-controller)?\.mjs$/.test(s.url));
 const report=scripts.map(script=>({url:script.url,functions:script.functions.length,executedFunctions:script.functions.filter(f=>f.ranges[0].count>0).length,ranges:script.functions.flatMap(f=>f.ranges).length,executedRanges:script.functions.flatMap(f=>f.ranges).filter(r=>r.count>0).length}));
 writeFileSync(resolve(evidence,'coverage.json'),JSON.stringify({metric:'V8 function/block ranges, not line/branch coverage',browserVersion:page.context().browser()!.version(),report,scripts},null,2));expect(scripts).toHaveLength(5);
 for(const entry of report){expect(entry.executedFunctions/entry.functions,entry.url).toBeGreaterThanOrEqual(.8);expect(entry.executedRanges/entry.ranges,entry.url).toBeGreaterThanOrEqual(.8);}
});
test('the same account keeps one public name across list and own result during long-name review',async({page})=>{
 await page.goto('/ranking.html');await review(page);await scenario(page,'four','A');await page.getByLabel('Nombres largos',{exact:true}).check();
 const listedName=await page.locator('#ranking-rows tr[data-own="true"] td:first-of-type').evaluate(node=>node.firstChild!.textContent);
 await expect(page.locator('[data-ranking="own-name"]')).toHaveText(`${listedName} · Tú`);
});
test('an unapplied own-account choice preserves the loaded identity through rendering and refresh',async({page})=>{
 await page.goto('/ranking.html');await review(page);await scenario(page,'four','C');
 const reads=await readCount(page);
 await page.getByRole('combobox',{name:'Cuenta propia de ejemplo',exact:true}).selectOption('A');
 await page.getByLabel('Nombres largos',{exact:true}).check();
 expect(await readCount(page)).toBe(reads);
 await expect(page.locator('#ranking-rows tr[data-own="true"]')).toHaveCount(0);
 await expect(page.locator('[data-ranking="own-net"]')).toHaveText('−10,00');
 await page.getByRole('button',{name:'Actualizar ranking',exact:true}).click();
 await expect(page.locator('#ranking-rows tr[data-own="true"]')).toHaveCount(0);
 await expect(page.locator('[data-ranking="own-net"]')).toHaveText('−10,00');
 await page.getByRole('button',{name:'Cargar escenario sintético',exact:true}).click();
 await expect(page.locator('[data-ranking="own-net"]')).toHaveText('+10,00');
 await expect(page.locator('#ranking-rows tr[data-own="true"]')).toHaveCount(1);
});
