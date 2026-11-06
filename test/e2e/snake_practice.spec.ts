import {expect,test,type Page} from './support/private';
import {registerAndConfirm} from './support/player';
test.skip(process.env.E2E_SNAKE_PREVIEW!=='1','Requires the owned isolated snake harness.');
test.setTimeout(100_000);
async function instrument(page:Page){await page.addInitScript(()=>{
 const Original=Worker;(window as any).__localWorkers=[];(window as any).__localStates=[];(window as any).__localInputs=[];
 window.Worker=class extends Original{live=true;run='';constructor(url:string|URL){super(url);(window as any).__localWorkers.push(this);this.addEventListener('message',({data})=>{(window as any).__localStates.push(data)})}postMessage(data:any){if(data.type==='start')this.run=data.run_id;if(data.type==='input')(window as any).__localInputs.push(data);super.postMessage(data)}terminate(){this.live=false;super.terminate()}} as typeof Worker;
 })}
async function running(page:Page){await page.locator('#practice-start').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');await expect.poll(()=>page.evaluate(()=>(window as any).__localStates.some((m:any)=>m.type==='view_state'&&m.state.elapsed_ms>0))).toBe(true)}
test('desktop local practice reuses preferences, steers/boosts, resets/exits/recovers with no game or financial traffic',async({page})=>{
 await instrument(page);await registerAndConfirm(page,'snake-practice');await page.goto('/saldo');
 await page.locator('#recharge-amount').fill('12');await page.getByRole('button',{name:'Recarga simulada gratuita',exact:true}).click();await expect(page.locator('#available-balance')).toHaveText('12 chapitas');
 const wallet=await page.locator('section[aria-label="Movimientos de saldo"]').innerText();
 const requests:string[]=[];page.on('websocket',socket=>{const path=new URL(socket.url()).pathname;if(/^\/(?:game|socket)(?:\/|$)/.test(path))requests.push(path)});page.on('request',r=>{const path=new URL(r.url()).pathname;if(/^\/(?:salas(?:\/|$)|saldo\/(?:recargas|retiros)(?:\/|$)|game(?:\/|$)|socket(?:\/|$))/.test(path))requests.push(path)});
 await page.goto('/');await page.locator('#game-serpientes-preview').getByRole('button',{name:'Iniciar práctica',exact:true}).click();await expect(page).toHaveURL(/\/practica\/serpientes$/);
 await page.locator('#snake-key-right').focus();await page.keyboard.press('KeyD');await page.locator('#snake-key-boost').focus();await page.keyboard.press('KeyW');
 await page.locator('#snake-joystick-hand').selectOption('right');await page.locator('#snake-boost-position').selectOption('upper');
 await running(page);await page.keyboard.down('KeyD');
 await expect.poll(()=>page.evaluate(()=>(window as any).__localInputs.some((m:any)=>m.angle>0.2))).toBe(true);await page.keyboard.up('KeyD');
 await page.keyboard.down('KeyW');await expect.poll(()=>page.evaluate(()=>(window as any).__localInputs.at(-1)?.boost)).toBe(true);await page.keyboard.up('KeyW');await expect.poll(()=>page.evaluate(()=>(window as any).__localInputs.at(-1)?.boost)).toBe(false);
 await page.locator('#practice-reset').click();await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(1);
 await page.evaluate(()=>{const w=(window as any).__localWorkers.at(-1);w.dispatchEvent(new MessageEvent('message',{data:{v:1,run_id:'stale',type:'error',state:null}}))});await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');
 await page.evaluate(()=>{const w=(window as any).__localWorkers.at(-1);w.dispatchEvent(new ErrorEvent('error',{cancelable:true,message:'ordinary local failure'}))});await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','error');
 await page.locator('#practice-reset').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');
 await page.evaluate(()=>{const w=(window as any).__localWorkers.at(-1);w.postMessage({v:1,run_id:w.run,type:'input',seq:999,angle:Infinity,boost:false})});await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','error');
 await page.locator('#practice-reset').click();await page.locator('#practice-exit').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','disposed');await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(0);
 await page.reload();await expect(page.locator('#snake-key-right')).toHaveValue('D');await running(page);await page.locator('#practice-exit').click();
 expect(requests).toEqual([]);expect((await page.request.post('/practica/serpientes/completar',{data:{score:999999,prize:999999}})).status()).toBe(404);
 await page.goto('/saldo');await expect(page.locator('#available-balance')).toHaveText('12 chapitas');await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');expect(await page.locator('section[aria-label="Movimientos de saldo"]').innerText()).toBe(wallet);
});
test('phone practice uses real touch steering, placement and held impulse, then completes locally',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await context.newPage();await instrument(page);
 try{await registerAndConfirm(page,'snake-practice-phone');await page.goto('/practica/serpientes');await page.locator('#snake-joystick-hand').selectOption('right');await page.locator('#snake-boost-position').selectOption('upper');await running(page)
 const root=page.locator('#snake-practice');await expect(root).toHaveAttribute('data-joystick-hand','right');await expect(root).toHaveAttribute('data-boost-position','upper');
 await page.locator('#snake-joystick').scrollIntoViewIfNeeded();const box=(await page.locator('#snake-joystick').boundingBox())!;const cdp=await context.newCDPSession(page)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+10}]});await expect.poll(()=>page.evaluate(()=>(window as any).__localInputs.some((m:any)=>m.angle< -1))).toBe(true);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const boost=(await page.locator('#snake-boost').boundingBox())!;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:boost.x+boost.width/2,y:boost.y+boost.height/2}]});await expect.poll(()=>page.evaluate(()=>(window as any).__localInputs.at(-1)?.boost)).toBe(true);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await expect.poll(()=>page.evaluate(()=>(window as any).__localInputs.at(-1)?.boost)).toBe(false);
 await page.locator('#practice-exit').click();await expect(root).toHaveAttribute('data-status','disposed');
 // Accelerate only the owned worker clock; all movement/food/collisions and completion still execute.
 await page.route('**/practica/serpientes/worker.js',async route=>{const response=await route.fetch();const source=await response.text();await route.fulfill({response,body:`const nativeNow=performance.now.bind(performance);const epoch=nativeNow();performance.now=()=>epoch+(nativeNow()-epoch)*300;\n${source}`})});
 await page.locator('#practice-start').click();await expect(root).toHaveAttribute('data-status','completed',{timeout:15000});await expect(page.locator('#practice-status')).toContainText('sin premios');await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }finally{await context.close()}
});
test('practice keeps usable defaults when browser storage is denied and recovers a failed worker download',async({page})=>{
 await instrument(page);await registerAndConfirm(page,'snake-practice-storage');
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new Error('Owned browser storage denial')}}));
 await page.goto('/practica/serpientes');await expect(page.locator('[data-controls-status]')).toContainText('predeterminados');
 await page.locator('#snake-key-right').focus();await page.keyboard.press('KeyD');await expect(page.locator('[data-controls-status]')).toContainText('No se pudo guardar');await expect(page.locator('#snake-key-right')).toHaveValue('Flecha derecha');
 await page.route('**/practica/serpientes/worker.js',route=>route.fulfill({status:503,contentType:'text/plain',body:'Owned unavailable source'}));
 await page.locator('#practice-start').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','error');await expect(page.locator('#practice-reset')).toBeEnabled();
 await page.unroute('**/practica/serpientes/worker.js');await page.locator('#practice-reset').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');await expect(page.locator('#practice-state')).toContainText('Masa ganada');const count=await page.evaluate(()=>(window as any).__localWorkers.length);await page.locator('#practice-reset').focus();await page.keyboard.press('Space');await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.length)).toBe(count+1);await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');await page.locator('#practice-exit').focus();await page.keyboard.press('Space');await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','disposed');await page.locator('#practice-start').focus();await page.keyboard.press('Enter');await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');await page.locator('#practice-exit').focus();await page.keyboard.press('Enter');await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','disposed');
});
test('candidate worker earns and prepays a whole point, retains unused time at zero mass and resets without finance',async({page})=>{
 if(process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec97_i104')test.skip(true,'Owned candidate seed only');
 await instrument(page);await registerAndConfirm(page,'snake-practice-candidate');
 await page.goto('/saldo');const wallet=await page.locator('section[aria-label="Movimientos de saldo"]').innerText();
 const traffic:string[]=[];page.on('request',r=>{if(/^\/(?:salas(?:\/|$)|saldo\/(?:recargas|retiros)(?:\/|$)|game(?:\/|$)|socket(?:\/|$))/.test(new URL(r.url()).pathname))traffic.push(r.url())});
 // Only the owned worker's random initial layout is selected; simulation, clock and resource code run unchanged.
 await page.route('**/practica/serpientes/worker.js',async route=>{const response=await route.fetch();const source=await response.text();await route.fulfill({response,body:`const originalRandom=Math.random;let randomCall=0;Math.random=()=>{const i=randomCall++;return i<80?(i===0?(140/397)**2:i===1?.5:i%2===0?(300/397)**2:.75):originalRandom()};\n${source}`})});
 await page.goto('/practica/serpientes');await running(page);
 await expect(page.locator('#snake-practice')).toHaveAttribute('data-game-release','0.4.0');
 await expect(page.locator('#snake-impulso')).toBeVisible();
 await expect(page.locator('#practice-state')).toContainText('Masa ganada: 1 puntos');
 await expect(page.locator('#snake-impulso')).toContainText('el primer toque paga 1 punto entero por 500 ms');
 await page.keyboard.down('ArrowRight');await page.keyboard.down('Space');
 await expect.poll(()=>page.evaluate(()=>(window as any).__localStates.some((m:any)=>m.state?.impulso?.boosting&&m.state.impulso.credit_ms>0&&m.state.players[0].score===0))).toBe(true);
 await page.keyboard.up('Space');await expect(page.locator('#snake-impulso')).toContainText(/Impulso detenido · disponible: \d+ ms ya pagados/);
 const paid=await page.evaluate(()=>(window as any).__localStates.filter((m:any)=>m.type==='view_state').at(-1).state.impulso.credit_ms);
 await expect.poll(()=>page.evaluate(()=>(window as any).__localStates.filter((m:any)=>m.type==='view_state').at(-1).state.impulso.credit_ms)).toBe(paid);
 await page.keyboard.down('Space');await expect(page.locator('#snake-impulso')).toContainText('sin masa ni tiempo pagado');await page.keyboard.up('Space');await page.keyboard.up('ArrowRight');
 await page.locator('#practice-reset').click();await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(1);
 const reset=await page.evaluate(()=>(window as any).__localStates.filter((m:any)=>m.type==='view_state'&&m.state.elapsed_ms===0).at(-1).state);
 expect(reset.impulso.credit_ms).toBe(0);expect(reset.players[0].score).toBe(0);
 await page.locator('#practice-exit').click();await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(0);
 expect(traffic).toEqual([]);await page.goto('/saldo');expect(await page.locator('section[aria-label="Movimientos de saldo"]').innerText()).toBe(wallet);
});
