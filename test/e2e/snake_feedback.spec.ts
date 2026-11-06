import {writeFileSync, renameSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.setTimeout(180_000);
test.skip(process.env.E2E_SNAKE_PREVIEW !== '1', 'Requires the owned isolated snake harness.');
let roomId: string | undefined;
const emails: string[] = [];
test.afterEach(() => {
  if (!roomId && !emails.length) return;
  execFileSync('bin/e2e-mix', ['run', '-e', `
    import Ecto.Query
    alias Juegamuchachon.Repo
    id = System.get_env("SNAKE_ROOM_ID", "")
    true = id == "" or match?({:ok, _}, Ecto.UUID.cast(id))
    emails = System.fetch_env!("SNAKE_EMAILS") |> String.split("\\n", trim: true)
    true = Enum.all?(emails, &String.match?(&1, ~r/^snake-(one|two|feedback-practice)-[0-9a-f-]{36}@example\\.test$/))
    ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
    {:ok, :clean} = Repo.transact(fn ->
      Juegamuchachon.Rooms.lock_gate!()
      if id != "", do: Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^id)
      Repo.delete_all(from o in Juegamuchachon.Wallets.Operation, where: o.user_id in ^ids)
      Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
      Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
      {:ok, :clean}
    end)
  `], {stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, SNAKE_ROOM_ID: roomId || "", SNAKE_EMAILS: emails.join('\n')}});
  roomId = undefined; emails.length = 0;
});
async function enter(page: Page, prefix: string, id: string) {
  emails.push(await registerAndConfirm(page, prefix));
  await page.goto('/practica/serpientes');
  await page.locator('#snake-key-right').focus(); await page.keyboard.press('KeyD');
  await page.locator('#snake-key-left').focus(); await page.keyboard.press('KeyA');
  await expect(page.locator('#snake-key-right')).toHaveValue('D');await expect(page.locator('#snake-key-left')).toHaveValue('A');
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('200');
  await page.getByRole('button', {name: 'Recarga simulada gratuita', exact: true}).click();
  await page.goto('/');
  await page.locator('#game-serpientes-preview').getByRole('button', {name: 'Entrar a competición', exact: true}).click();
  await page.locator(`#room-${id}`).getByRole('link', {name: 'Ver condiciones antes de entrar', exact: true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#room-ready')).toBeEnabled();

}
function commands(page: Page) {
  const inputs: {seq: number, angle: number, boost: boolean}[] = [];
  page.on('websocket', ws => ws.on('framesent', event => {
    const frame = JSON.parse(event.payload.toString());
    if (frame[3] === 'input') inputs.push(frame[4]);
  }));
  return inputs;
}

function states(page: Page) {
  const values: any[] = [];
  page.on('websocket', ws => ws.on('framereceived', event => {
    const f = JSON.parse(event.payload.toString());
    const s = f[3] === 'state' ? f[4] : f[3] === 'phx_reply' ? f[4]?.response : null;
    if (s?.status === 'running'){values.push(s);if(values.length>1200)values.shift();}
  }));
  return values;
}


const phaseHistory:Record<string,string[]>={};
function checkpoint(scene:string,phase:string,detail:unknown={}) {
 phaseHistory[scene]=[...(phaseHistory[scene]||[]),phase].slice(-20);
 writeFileSync(`/tmp/jm-spec97-106-private/${scene}-phase.json`,JSON.stringify({phase,history:phaseHistory[scene],detail},null,2)+'\n',{mode:0o600});
}
async function closeContext(context:any,scene:string,primary:unknown) {
 let timer:ReturnType<typeof setTimeout>|undefined;
 try {await Promise.race([context.close(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Owned context teardown exceeded five seconds')),5000)})])}
 catch(error){checkpoint(scene,'teardown',{primary:String(primary||''),teardown:String(error)});if(!primary)throw error}
 finally{if(timer)clearTimeout(timer)}
}
async function gameEnvironment(page:Page){return page.evaluate(()=>({visibility:document.visibilityState,focused:document.hasFocus(),preferences:JSON.parse(localStorage.getItem('juegamuchachon:snake-controls:v1')||'null'),events:(window as any).__controlEvents||[]}))}
async function mountTurning(page:Page,href:string){
 await page.goto(href,{waitUntil:'commit'});
 for(let i=0;i<200;i++){
  await page.keyboard.down('KeyD');
  if(await page.evaluate(()=>document.querySelector<HTMLElement>('#authoritative-game')?.dataset.status)==='running'){await page.keyboard.down('KeyD');return}
  await page.waitForTimeout(40);
 }
 throw Error('Owned game did not mount its ordinary control');
}
function observe(page:Page){
 const received=states(page),sent=commands(page),acks:number[]=[];
 page.on('websocket',ws=>ws.on('framereceived',event=>{const f=JSON.parse(event.payload.toString());if(f[3]==='phx_reply'&&Number.isInteger(f[4]?.response?.seq))acks.push(f[4].response.seq)}));
 return {received,sent,acks};
}
async function walletFacts(page:Page){
 await expect(page.locator('#wallet-history')).toHaveAttribute('data-complete','true');
 await expect(page.locator('#wallet-current-error')).toHaveCount(0);await expect(page.locator('#wallet-history-error')).toHaveCount(0);
 return page.evaluate(()=>({available:document.querySelector('#available-balance')!.textContent!.trim(),reserved:document.querySelector('#reserved-balance')!.textContent!.trim(),incoming:document.querySelector('#incoming-capacity')!.textContent!.trim(),total:document.querySelector<HTMLElement>('#wallet-history')!.dataset.total,operations:[...document.querySelectorAll<HTMLElement>('#wallet-movements [data-operation-id]')].map(el=>({id:el.dataset.operationId,text:el.textContent!.trim()}))}));
}
async function idleActions(page:Page){
 const g=await page.evaluate(()=>{const panel=document.querySelector<HTMLElement>('#snake-game-menu .snake-game-panel')!.getBoundingClientRect(),actions=document.querySelector<HTMLElement>('.snake-practice-actions')!.getBoundingClientRect();return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,panel:{x:panel.x,y:panel.y,right:panel.right,bottom:panel.bottom},actions:{x:actions.x,y:actions.y,right:actions.right,bottom:actions.bottom},gap:actions.top-panel.bottom}});
 checkpoint('practice','idle-geometry',g);
 expect(g.panel.bottom).toBeLessThanOrEqual(g.actions.y);expect(g.actions.bottom).toBeLessThanOrEqual(g.height);expect(g.actions.x).toBeGreaterThanOrEqual(0);expect(g.actions.right).toBeLessThanOrEqual(g.width);
 return g;
}
async function fullView(page:Page,id:string){
 const g=await page.locator(id).evaluate((canvas:HTMLCanvasElement)=>{const r=canvas.getBoundingClientRect();return {width:r.width,height:r.height,backing_width:canvas.width,backing_height:canvas.height,dpr:devicePixelRatio,scale:Number(canvas.dataset.cameraCssScale),span:canvas.dataset.cameraSpan}});
 expect(g.span).toBe('520');expect(g.scale).toBeCloseTo(Math.min(g.width,g.height)/520,6);expect(g.backing_width*g.backing_height).toBeLessThanOrEqual(2000000);
 for(const selector of ['#snake-encounter','#snake-impulso','#snake-performance','#snake-joystick','#snake-boost']){
  await expect(page.locator(selector)).toBeVisible();
  expect(await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1})).toBe(true);
 }
 return g;
}
async function socketCapture(page:Page){await page.addInitScript(()=>{
 (window as any).__controlEvents=[];
 const record=(event:Event)=>{if(!location.pathname.startsWith('/partidas/'))return;const key=event as KeyboardEvent;if(key.code&&!['KeyA','KeyD','Space','ArrowLeft','ArrowRight'].includes(key.code))return;const all=(window as any).__controlEvents;all.push({type:event.type,code:key.code||null,repeat:key.repeat||false,trusted:event.isTrusted,at:performance.now(),visibility:document.visibilityState,focused:document.hasFocus()});if(all.length>120)all.shift()};
 document.addEventListener('keydown',record,true);document.addEventListener('keyup',record,true);document.addEventListener('visibilitychange',record);window.addEventListener('blur',record);window.addEventListener('focus',record);
 const Original=WebSocket;(window as any).__gameSockets=[];window.WebSocket=class extends Original{constructor(url:string|URL,protocols?:string|string[]){super(url,protocols);if(new URL(url,location.href).pathname.startsWith('/game/'))(window as any).__gameSockets.push(this)}}})}
function owned(){if(process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec97_i106')throw Error('Owned feedback database required')}

test('competitive ordinary keyboard, pointer and native touch explain real contact, release Menu holds, resize and reconnect the same finite match',async({page,browser,baseURL})=>{
 owned();
 const output=execFileSync('bin/e2e-mix',['run','-e',`alias Juegamuchachon.{Repo,Rooms}; {:ok,_}=Repo.transact(fn -> gate=Rooms.lock_gate!();s=Rooms.GameSettings.ensure!("snake-primitive",gate);s |> Ecto.Changeset.change(max_players: 3,duration_seconds: 90) |> Repo.update() end);{:ok,r}=Rooms.open_game_room("snake-primitive");IO.puts("SNAKE_ROOM:"<>r.id)`],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
 roomId=output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];if(!roomId)throw Error('Owned room unavailable');
 const mobile=await browser.newContext({baseURL,viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true}),phone=await mobile.newPage();
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.name));phone.on('pageerror',e=>errors.push(e.name));
 await socketCapture(page);await socketCapture(phone);const o=observe(page),m=observe(phone);
 let primary:unknown=null;checkpoint('competitive','admission');
 try{
  await enter(page,'snake-one',roomId);await enter(phone,'snake-two',roomId);await page.locator('#room-ready').click();await phone.locator('#room-ready').click();
  await expect(page.locator('#open-game')).toBeVisible();const href=(await page.locator('#open-game').getAttribute('href'))!;
  checkpoint('competitive','mounting');
  await page.bringToFront();await mountTurning(page,href);
  const mountedOwn=Number(await page.locator('#authoritative-game').getAttribute('data-user-id'));
  await expect.poll(()=>o.received.some(s=>s.players.some((p:any)=>p.user_id===mountedOwn&&p.score>=40&&p.deaths===0&&p.angle>=.7))).toBe(true);
  await mountTurning(phone,href);
  const root=page.locator('#authoritative-game');await expect(root).toHaveAttribute('data-status','running');
  const ownId=Number(await root.getAttribute('data-user-id')),own=(s:any)=>s.players.find((p:any)=>p.user_id===ownId);
  checkpoint('competitive','earned-mass',{desktop:await gameEnvironment(page),phone:await gameEnvironment(phone)});
  await expect.poll(()=>own(o.received.at(-1))?.score).toBeGreaterThanOrEqual(40);
  expect(own(o.received.at(-1)).protected_ms).toBe(0);
  await page.keyboard.down('Space');await expect.poll(()=>o.sent.at(-1)?.boost).toBe(true);
  await expect.poll(()=>own(o.received.at(-1))?.boosting).toBe(true);
  const paid=o.received.at(-1).impulso.credit_ms;expect(paid).toBeGreaterThan(0);
  const heldAt=o.received.at(-1).elapsed_ms;
  await page.locator('#snake-game-menu summary').click();
  await expect.poll(()=>o.sent.at(-1)?.boost).toBe(false);
  await expect.poll(()=>own(o.received.at(-1))?.boosting).toBe(false);
  expect(own(o.received.at(-1)).protected_ms).toBe(0);
  const remainingCredit=o.received.at(-1).impulso.credit_ms;expect(remainingCredit).toBeGreaterThan(0);
  await expect.poll(()=>o.received.at(-1).elapsed_ms-heldAt).toBeGreaterThan(400);
  expect(o.received.at(-1).impulso.credit_ms).toBe(remainingCredit);
  writeFileSync('/tmp/jm-spec97-106-menu-observation.json',JSON.stringify({game_release:await root.getAttribute('data-game-release'),elapsed_before_ms:heldAt,elapsed_after_ms:o.received.at(-1).elapsed_ms,last_sent_boost:o.sent.at(-1)?.boost,ack_count:o.acks.length,own_boosting:o.received.at(-1).players.find((p:any)=>p.user_id===ownId).boosting,cause_projected:Boolean(o.received.at(-1).encounter)},null,2)+'\n',{mode:0o600});
  await expect.poll(()=>o.sent.at(-1)?.boost).toBe(false);
  await expect(root).toHaveAttribute('data-game-release','0.5.0');
  await page.keyboard.up('Space');await page.keyboard.up('KeyD');await phone.keyboard.up('KeyD');await page.locator('#snake-game-menu summary').click();
  await page.locator('#snake-boost').focus();await page.keyboard.down('Space');
  await expect.poll(()=>own(o.received.at(-1))?.boosting).toBe(true);
  await page.keyboard.press('Tab');await expect.poll(()=>o.sent.at(-1)?.boost).toBe(false);
  await expect.poll(()=>own(o.received.at(-1))?.boosting).toBe(false);
  expect(own(o.received.at(-1)).protected_ms).toBe(0);await page.keyboard.up('Space');
  const aBox=(await page.locator('#game-canvas').boundingBox())!,bBox=(await phone.locator('#game-canvas').boundingBox())!;
  const opponentUntil=Date.now()+15000;
  for(let i=0;i<120&&Date.now()<opponentUntil&&!o.received.some(s=>s.encounter?.cause==='opponent');i++){
   const s=o.received.at(-1),p=own(s),q=s.players.find((p:any)=>p.user_id!==ownId),a=Math.atan2(q.y-p.y,q.x-p.x);
   await page.mouse.move(aBox.x+aBox.width/2+100*Math.cos(a),aBox.y+aBox.height/2+100*Math.sin(a));
   await phone.mouse.move(bBox.x+bBox.width/2-100*Math.cos(a),bBox.y+bBox.height/2-100*Math.sin(a));
   await page.waitForTimeout(90);
  }
  expect(o.received.some(s=>s.encounter?.cause==='opponent')).toBe(true);
  await expect(page.locator('#snake-encounter')).toContainText('Otra serpiente');await expect(page.locator('#snake-encounter')).toContainText('conservaste');
  await expect(page.locator('#snake-game-menu')).not.toHaveAttribute('open','');
  const desktop=await fullView(page,'#game-canvas');await expect(page.locator('#snake-performance')).toHaveText(/dibujos\/s · RTT (?:—|\d+) ms/);
  await page.locator('#authoritative-game').screenshot({path:'/tmp/jm-spec97-106-opponent.png'});
  // Native mobile touch reaches real validated input. Cancellation releases held boost.
  const cdp=await mobile.newCDPSession(phone);let stick=(await phone.locator('#snake-joystick').boundingBox())!;
  const touchFrom=m.sent.length;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:stick.x+stick.width/2,y:stick.y+10}]});await expect.poll(()=>m.sent.slice(touchFrom).some(s=>Math.abs(s.angle+Math.PI/2)<.01)).toBe(true);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const boost=(await phone.locator('#snake-boost').boundingBox())!;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:2,x:boost.x+boost.width/2,y:boost.y+boost.height/2}]});await expect.poll(()=>m.sent.at(-1)?.boost).toBe(true);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await expect.poll(()=>m.sent.at(-1)?.boost).toBe(false);
  await phone.setViewportSize({width:844,height:390});await expect.poll(()=>phone.locator('#game-canvas').evaluate((c:HTMLCanvasElement)=>c.width/c.height)).toBeGreaterThan(2);const landscape=await fullView(phone,'#game-canvas');
  await phone.setViewportSize({width:390,height:844});await fullView(phone,'#game-canvas');await cdp.detach();
  // Pointer aim uses actual CSS coordinates; radial intent reaches the boundary through authority.
  const beforeDeaths=own(o.received.at(-1)).deaths;let attempts=0;const boundaryUntil=Date.now()+15000;
  while(attempts++<120&&Date.now()<boundaryUntil&&!o.received.some(s=>s.encounter?.cause==='boundary'&&own(s).deaths>beforeDeaths)){
   const p=own(o.received.at(-1)),b=(await page.locator('#game-canvas').boundingBox())!,a=Math.atan2(p.y,p.x);
   await page.mouse.move(b.x+b.width/2+100*Math.cos(a),b.y+b.height/2+100*Math.sin(a));await page.waitForTimeout(90);
  }
  const boundary=o.received.find(s=>s.encounter?.cause==='boundary'&&own(s).deaths>beforeDeaths);expect(boundary).toBeTruthy();
  await expect(page.locator('#snake-encounter')).toContainText('Borde de la arena');await expect(page.locator('#snake-encounter')).toContainText('Reaparición protegida');
  await page.locator('#authoritative-game').screenshot({path:'/tmp/jm-spec97-106-boundary.png'});
  const protectedAt=own(o.received.at(-1)),match=await root.getAttribute('data-match-id');await page.evaluate(()=>(window as any).__gameSockets.at(-1).close());
  await expect(root).toHaveAttribute('data-status','connecting');await expect(page.locator('#snake-encounter')).toContainText('sin confirmar');
  await expect(root).toHaveAttribute('data-status','running',{timeout:12000});expect(await root.getAttribute('data-match-id')).toBe(match);
  const resumed=o.received.at(-1);expect(own(resumed).protected_ms).toBeLessThanOrEqual(protectedAt.protected_ms);expect(resumed.elapsed_ms).toBeGreaterThanOrEqual(boundary.elapsed_ms);expect(resumed.encounter).toEqual(boundary.encounter);
  expect(o.acks.length).toBeGreaterThan(0);expect(o.sent.every(s=>Object.keys(s).sort().join(',')==='angle,boost,seq')).toBe(true);expect(o.received.every(s=>s.encounter?.user_id===ownId)).toBe(true);
  writeFileSync('/tmp/jm-spec97-106-browser-observations.json',JSON.stringify({competitive:{browser_version:browser.version(),node_version:process.version,desktop,landscape,commands:o.sent.length,acknowledgments:o.acks.length,states:o.received.length,opponent_context:o.received.find(s=>s.encounter?.cause==='opponent').encounter,boundary_context:boundary.encounter,reconnect_elapsed:resumed.elapsed_ms,protected_before_ms:protectedAt.protected_ms,protected_after_ms:own(resumed).protected_ms}},null,2)+'\n',{mode:0o600});
  const clock=`/tmp/${process.env.E2E_DATABASE}_snake_clock`,nextClock=`${clock}.next-${process.pid}`;
  writeFileSync(nextClock,'90000',{mode:0o600,flag:'wx'});renameSync(nextClock,clock);
  await expect(root).toHaveAttribute('data-status',/^(pending_settlement|settled)$/,{timeout:15000});
  await expect(page.locator('#snake-boost')).toBeDisabled();await expect(page.locator('#snake-encounter')).toHaveText('');
  await page.locator('#view-match-result').click();await expect(page.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:15000});
  await expect(page.locator('#match-entry')).toHaveText('100 chapitas');await expect(page.locator('#match-fee')).toHaveText('15,00% · 30 chapitas');
  expect(errors).toEqual([]);
 }catch(error){primary=error;throw error}
 finally{
  const bounded=(o:any)=>({commands:o.sent.slice(-50),acks:o.acks.slice(-50),frames:[...o.received.slice(0,10),...o.received.slice(-30)].map((s:any)=>({elapsed_ms:s.elapsed_ms,encounter:s.encounter,impulso:s.impulso,players:s.players.map((p:any)=>({user_id:p.user_id,x:p.x,y:p.y,angle:p.angle,score:p.score,deaths:p.deaths,last_loss:p.last_loss,last_drop:p.last_drop,last_collision_ms:p.last_collision_ms,protected_ms:p.protected_ms,body_points:p.body.length}))}))});
  writeFileSync('/tmp/jm-spec97-106-private/competitive-bounded.json',JSON.stringify({primary:String(primary||''),desktop:bounded(o),phone:bounded(m)},null,2)+'\n',{mode:0o600});
  await closeContext(mobile,'competitive',primary);
 }
});

async function instrument(page:Page){await page.addInitScript(()=>{const Original=Worker;(window as any).__localWorkers=[];(window as any).__localStates=[];(window as any).__localInputs=[];window.Worker=class extends Original{live=true;constructor(url:string|URL){super(url);(window as any).__localWorkers.push(this);this.addEventListener('message',({data})=>{if(data.type==='view_state'){(window as any).__localStates.push(data.state);if((window as any).__localStates.length>400)(window as any).__localStates.shift()}})}postMessage(data:any){if(data.type==='input')(window as any).__localInputs.push({angle:data.angle,boost:data.boost});super.postMessage(data)}terminate(){this.live=false;super.terminate()}} as typeof Worker})}

test('practice native touch reaches a protected boundary return and cleans up the isolated local worker',async({browser,baseURL})=>{
 owned();const context=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3}),page=await context.newPage();
 context.setDefaultTimeout(15000);let primary:unknown=null;checkpoint('practice','registration');
 try{
  await instrument(page);emails.push(await registerAndConfirm(page,'snake-feedback-practice'));checkpoint('practice','wallet-before');await page.goto('/saldo');await expect(page.locator('#wallet-history-region')).toBeVisible();const before=await walletFacts(page);const traffic:string[]=[];
  page.on('request',r=>{if(/^\/(?:salas(?:\/|$)|saldo\/(?:recargas|retiros)(?:\/|$)|game(?:\/|$)|socket(?:\/|$))/.test(new URL(r.url()).pathname))traffic.push(new URL(r.url()).pathname)});
  checkpoint('practice','mount');await page.goto('/practica/serpientes');await expect(page.locator('#practice-start')).toBeEnabled();const portrait=await idleActions(page);await page.setViewportSize({width:844,height:390});const landscape=await idleActions(page);await page.setViewportSize({width:390,height:844});await idleActions(page);writeFileSync('/tmp/jm-spec97-106-practice-geometry.json',JSON.stringify({portrait,landscape},null,2)+'\n',{mode:0o600});await page.locator('#snake-practice').screenshot({path:'/tmp/jm-spec97-106-practice-idle.png'});await page.locator('#practice-start').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');
  checkpoint('practice','worker-state');const latest=()=>page.evaluate(()=>(window as any).__localStates.at(-1));await expect.poll(async()=>Boolean(await latest())).toBe(true);const cdp=await context.newCDPSession(page),box=(await page.locator('#snake-joystick').boundingBox())!;
  checkpoint('practice','native-boundary');await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:box.x+10,y:box.y+box.height/2}]});
  await expect.poll(async()=>(await latest())?.encounter?.cause,{timeout:15000}).toBe('boundary');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(page.locator('#snake-encounter')).toContainText('Borde de la arena');await expect(page.locator('#snake-encounter')).toContainText('Reaparición protegida');await fullView(page,'#practice-canvas');
  checkpoint('practice','capture');await page.locator('#snake-practice').screenshot({path:'/tmp/jm-spec97-106-practice.png'});
  checkpoint('practice','reset-error');await page.locator('#practice-reset').click();await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(1);
  await page.evaluate(()=>(window as any).__localWorkers.at(-1).dispatchEvent(new ErrorEvent('error',{cancelable:true,message:'owned cleanup'})));await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','error');await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(0);
  await page.locator('#practice-reset').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');await page.locator('#practice-exit').click();await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(0);await expect(page.locator('#snake-encounter')).toHaveText('');
  checkpoint('practice','wallet-after');await cdp.detach();expect(traffic).toEqual([]);await page.goto('/saldo');expect(await walletFacts(page)).toEqual(before);
 }catch(error){primary=error;checkpoint('practice','primary-error',{error:String(error)});throw error}finally{await closeContext(context,'practice',primary)}
});
