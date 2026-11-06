import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW requires BASE_URL');
test.skip(!enabled, 'Standalone identity review only');
const proof=process.env.IDENTITY_PREVIEW_EVIDENCE_DIR || 'tmp/spec83-86';
if(enabled) mkdirSync(proof,{recursive:true});
const scene=(page:Page)=>page.locator('#catalog-preview');
const transforms=(page:Page)=>scene(page).locator('.arena-participant').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('transform')));
async function running(page:Page){await expect(scene(page)).toHaveAttribute('data-mode','running');}

test('actual catalog uses selected A and one original shared moving scene',async({page})=>{
  await page.goto('/'); await running(page);
  await expect(page.getByText('Vista previa de juego',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Practicar',exact:true})).toBeVisible();
  await expect(scene(page).locator('svg')).toBeVisible();
  expect((await scene(page).locator('.arena-participant image').first().boundingBox())!.width).toBeGreaterThan(30);
  const a=await transforms(page); await expect.poll(()=>transforms(page)).not.toEqual(a);
  await page.getByRole('button',{name:'Ver juego',exact:true}).click();
  await expect(page.locator('#detail-preview-slot #catalog-preview')).toHaveCount(1);
  await expect(page.locator('#catalog-preview')).toHaveCount(1); await running(page);
  await expect(page.locator('#detail-ranking')).toContainText('Ranking de Culebreo');
  await page.getByRole('button',{name:'Volver a juegos',exact:true}).click();
  await expect(page.locator('#catalog-preview-slot #catalog-preview')).toHaveCount(1);
});
test('deliberate keyboard pause survives navigation, offscreen and restored visibility',async({page})=>{
  await page.goto('/'); await running(page);
  const pause=page.getByRole('button',{name:'Pausar vista previa',exact:true}); await pause.focus(); await page.keyboard.press('Enter');
  await expect(scene(page)).toHaveAttribute('data-mode','paused');
  const a=await transforms(page); await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await page.waitForTimeout(150);
  await page.getByRole('button',{name:'Ver juego',exact:true}).click();
  await expect(scene(page)).toHaveAttribute('data-mode','paused'); await page.waitForTimeout(120); expect(await transforms(page)).toEqual(a);
  await page.getByRole('button',{name:'Reanudar vista previa',exact:true}).click(); await running(page);
});
test('offscreen and page hide release drawing and page restore resumes once',async({page})=>{
  await page.goto('/'); await running(page);
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
  await expect(scene(page)).toHaveAttribute('data-mode','suspended');
  const a=await transforms(page); await page.waitForTimeout(120); expect(await transforms(page)).toEqual(a);
  await scene(page).scrollIntoViewIfNeeded(); await running(page);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await expect(scene(page)).toHaveAttribute('data-mode','suspended');
  const b=await transforms(page); await page.waitForTimeout(120); expect(await transforms(page)).toEqual(b);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow'))); await running(page);
  for(let i=0;i<4;i++){await page.getByRole('button',{name:'Ver juego',exact:true}).click();await page.goBack();}
  await expect(page.locator('#catalog-preview')).toHaveCount(1);
  await page.setViewportSize({width:844,height:390}); await scene(page).scrollIntoViewIfNeeded(); await running(page);
  await page.goto('/#corredera'); await expect(scene(page)).toHaveAttribute('data-mode','suspended');
});
test('reduced motion and explicit static choice keep useful artwork and actions',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'}); await page.goto('/');
  await expect(scene(page)).toHaveAttribute('data-mode','static');
  const a=await transforms(page); await page.waitForTimeout(150); expect(await transforms(page)).toEqual(a);
  await expect(page.getByRole('button',{name:'Animación desactivada',exact:true})).toBeDisabled();
  await page.emulateMedia({reducedMotion:'no-preference'}); await running(page);
  await page.getByLabel('Usar imagen fija').check(); await expect(scene(page)).toHaveAttribute('data-mode','static');
  await page.getByRole('button',{name:'Ver juego',exact:true}).click(); await expect(scene(page)).toHaveAttribute('data-mode','static');
  await page.getByLabel('Usar imagen fija').uncheck(); await running(page);
});
test('preparation failure retains static cover and access actions then retries',async({page})=>{
  await page.route('**/exports/culebreo-head-focused-v2.webp',route=>route.abort()); await page.goto('/');
  await expect(scene(page)).toHaveAttribute('data-mode','error');
  await expect(scene(page).getByRole('button',{name:'Vista previa no disponible',exact:true})).toBeDisabled();
  await expect(scene(page).locator('.preview-fallback')).toBeVisible();
  await page.screenshot({path:`${proof}/fallback-1280x800.png`,fullPage:true});
  await page.locator('.featured-game').screenshot({path:`${proof}/feature-fallback.png`});
  await page.getByRole('button',{name:'Practicar',exact:true}).click(); await expect(page.getByRole('dialog')).toContainText('Inicia sesión para practicar'); await page.keyboard.press('Escape');
  await page.unroute('**/exports/culebreo-head-focused-v2.webp'); await page.getByRole('button',{name:'Reintentar vista previa',exact:true}).click(); await running(page);
});
test('draw failure is caught without losing catalog navigation',async({page})=>{
  await page.addInitScript(()=>{
    const set=SVGElement.prototype.setAttribute;
    let draws=0, failed=false;
    SVGElement.prototype.setAttribute=function(name,value){if(this.classList.contains('arena-participant')&&name==='transform'&&++draws>8&&!failed){failed=true;throw new Error('injected running draw failure');} return set.call(this,name,value);};
  });
  await page.goto('/'); await expect(scene(page)).toHaveAttribute('data-mode','error');
  await expect(page.getByRole('button',{name:'Ver salas para jugar',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'Reintentar vista previa',exact:true}).click(); await running(page);
});
for(const trigger of ['resume','page restoration'])test(`animation scheduling failure on ${trigger} keeps fallback and retry usable`,async({page})=>{
  await page.goto('/'); await running(page);
  if(trigger==='resume')await page.getByRole('button',{name:'Pausar vista previa',exact:true}).click();
  else await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await page.evaluate(()=>{
    const request=window.requestAnimationFrame.bind(window);
    let refused=false;
    window.requestAnimationFrame=callback=>{if(!refused){refused=true;throw new Error('injected animation scheduling failure');}return request(callback);};
  });
  if(trigger==='resume')await page.getByRole('button',{name:'Reanudar vista previa',exact:true}).click();
  else await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow')));
  await expect(scene(page)).toHaveAttribute('data-mode','error');
  await expect(scene(page).locator('.preview-fallback')).toBeVisible();
  await expect(scene(page).getByRole('button',{name:'Vista previa no disponible',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Ver salas para jugar',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('Inicia sesión'); await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Reintentar vista previa',exact:true}).click(); await running(page);
});
for(const [width,height] of [[1280,800],[390,844],[844,390],[320,812],[375,812]])test(`selected catalog ${width}x${height} is readable and actions lead`,async({page})=>{
  await page.setViewportSize({width,height}); await page.emulateMedia({reducedMotion:'reduce'}); await page.goto('/');
  await expect(scene(page)).toHaveAttribute('data-mode','static');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(scene(page).locator('svg')).toBeVisible();
  const title=await page.locator('#game-title').boundingBox();expect(title!.height).toBeLessThan(60);
  const rooms=page.getByRole('button',{name:'Ver salas para jugar',exact:true});
  const r=await rooms.boundingBox(); if(height>=800)expect(r!.y+r!.height).toBeLessThan(height);
  for(const control of await page.locator('button:visible:not(:disabled),header a:visible,summary:visible').all()){const b=await control.boundingBox();expect(b!.height).toBeGreaterThanOrEqual(44);expect(b!.width).toBeGreaterThanOrEqual(44);}
  await page.screenshot({path:`${proof}/catalog-${width}x${height}.png`,fullPage:true});
  if([1280,390].includes(width))await page.locator('.featured-game').screenshot({path:`${proof}/feature-${width}.png`});
  await page.getByText('Revisar estados',{exact:true}).click();await page.getByLabel('Texto largo').check(); await page.getByLabel('Cuenta de muestra').selectOption('signed-in');
  await page.getByRole('button',{name:'Ver juego',exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();window.scrollTo({top:0,behavior:'instant'});});
  const previewBox=await scene(page).boundingBox(), prose=await page.locator('.detail-modes').boundingBox();
  if(width<=760)expect(previewBox!.y+previewBox!.height).toBeLessThanOrEqual(prose!.y);
  await page.screenshot({path:`${proof}/detail-long-${width}x${height}.png`,fullPage:true});
});

test('only one animation resource survives replacement and explicit disposal releases all drawing',async({page})=>{
  await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window),pending=new Set<number>();
    (window as any).previewPending=pending;
    window.requestAnimationFrame=callback=>{const id=request(time=>{pending.delete(id);callback(time);});pending.add(id);return id;};
    window.cancelAnimationFrame=id=>{pending.delete(id);cancel(id);};
  });
  await page.goto('/'); await running(page);
  expect(await page.evaluate(()=>(window as any).previewPending.size)).toBe(1);
  await page.getByRole('button',{name:'Pausar vista previa',exact:true}).click();
  expect(await page.evaluate(()=>(window as any).previewPending.size)).toBe(0);
  await page.getByRole('button',{name:'Reanudar vista previa',exact:true}).click();
  await page.evaluate(async()=>{
    const {createCatalogPreview}=await import('/catalog-preview.js');
    (window as any).testPreview=createCatalogPreview(document.querySelector('#catalog-preview'));
  });
  await running(page); expect(await page.evaluate(()=>(window as any).previewPending.size)).toBe(1);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(scene(page)).toHaveAttribute('data-mode','suspended');
  expect(await page.evaluate(()=>(window as any).previewPending.size)).toBe(0);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
  await running(page);
  await page.evaluate(()=>{(window as any).testPreview.dispose();(window as any).testPreview.dispose();window.dispatchEvent(new Event('resize'));window.dispatchEvent(new Event('orientationchange'));});
  await expect(scene(page)).toHaveAttribute('data-mode','disposed');
  expect(await page.evaluate(()=>(window as any).previewPending.size)).toBe(0);
  await expect(scene(page).locator('.arena-participant')).toHaveCount(0);
});


test('loading keeps fallback and actions useful and stale preparation cannot repaint disposal',async({page})=>{
  let release!:()=>void;const held=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/exports/culebreo-head-focused-v2.webp',async route=>{await held;await route.continue();});
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect(scene(page)).toHaveAttribute('data-mode','loading');
  await expect(scene(page).getByRole('button',{name:'Preparando vista previa',exact:true})).toBeDisabled();
  await expect(scene(page).locator('.preview-fallback')).toBeVisible();
  await page.getByRole('button',{name:'Practicar',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('Inicia sesión para practicar');await page.keyboard.press('Escape');
  await page.evaluate(async()=>{const {createCatalogPreview}=await import('/catalog-preview.js');createCatalogPreview(document.querySelector('#catalog-preview')).dispose();});
  release();await page.waitForTimeout(180);
  await expect(scene(page)).toHaveAttribute('data-mode','disposed');
  await expect(scene(page).locator('.arena-participant')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Ver juego',exact:true})).toBeEnabled();
});

test.describe('touch preview controls',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  test('pause, static choice and resume remain usable after orientation change',async({page})=>{
    await page.goto('/');await scene(page).scrollIntoViewIfNeeded();await running(page);
    await page.getByRole('button',{name:'Pausar vista previa',exact:true}).tap();
    await expect(scene(page)).toHaveAttribute('data-mode','paused');
    await page.getByLabel('Usar imagen fija').tap();await expect(scene(page)).toHaveAttribute('data-mode','static');
    await page.getByLabel('Usar imagen fija').tap();await expect(scene(page)).toHaveAttribute('data-mode','paused');
    await page.setViewportSize({width:844,height:390});await scene(page).scrollIntoViewIfNeeded();
    await page.getByRole('button',{name:'Reanudar vista previa',exact:true}).tap();await running(page);
  });
});

test('shared-kit module failure can recover after its route is restored',async({page})=>{
  await page.route('**/practice-art.js',route=>route.abort());await page.goto('/');
  await expect(scene(page)).toHaveAttribute('data-mode','error');
  await expect(scene(page).locator('.preview-fallback')).toBeVisible();
  await expect(page.getByRole('button',{name:'Ver salas para jugar',exact:true})).toBeEnabled();
  await page.unroute('**/practice-art.js');
  await page.getByRole('button',{name:'Reintentar vista previa',exact:true}).click();
  await running(page);
});
