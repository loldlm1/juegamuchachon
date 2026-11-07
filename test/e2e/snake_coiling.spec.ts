import {writeFileSync, readFileSync, existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.setTimeout(180_000);
test.skip(process.env.E2E_SNAKE_PREVIEW !== '1', 'Requires the owned isolated snake harness.');
let roomId: string | undefined;
const emails: string[] = [];
test.afterEach(() => {
  if (!roomId) return;
  execFileSync('bin/e2e-mix', ['run', '-e', `
    import Ecto.Query
    alias Juegamuchachon.Repo
    id = System.fetch_env!("SNAKE_ROOM_ID")
    {:ok, ^id} = Ecto.UUID.cast(id)
    emails = System.fetch_env!("SNAKE_EMAILS") |> String.split("\\n", trim: true)
    true = Enum.all?(emails, &String.match?(&1, ~r/^snake-(one|two)-[0-9a-f-]{36}@example\\.test$/))
    ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
    {:ok, :clean} = Repo.transact(fn ->
      Juegamuchachon.Rooms.lock_gate!()
      Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^id)
      Repo.delete_all(from o in Juegamuchachon.Wallets.Operation, where: o.user_id in ^ids)
      Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
      Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
      {:ok, :clean}
    end)
  `], {stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, SNAKE_ROOM_ID: roomId, SNAKE_EMAILS: emails.join('\n')}});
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

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function observation(values: any[], direction: number, own: (s: any) => any) {
  let turns = 0, reverse = 0, nearest = 1000, arc = 0, points = 0, firstContact: number | null = null;
  for (let i = 1; i < values.length; i++) {
    const p = own(values[i]), previous = own(values[i-1]);
    expect(p.deaths).toBe(0); expect(p.score).toBeGreaterThanOrEqual(40);
    const delta = direction * wrap(p.angle - previous.angle);
    turns += delta / (2 * Math.PI); if (delta < -.003) reverse++;
    points = Math.max(points, p.body.length);
    arc = Math.max(arc, p.body.slice(1).reduce((sum: number, b: any, j: number) => sum+Math.hypot(b.x-p.body[j].x,b.y-p.body[j].y),0));
    for (let j = 40; j < p.body.length-1; j++) {
      const a=p.body[j], b=p.body[j+1], dx=b.x-a.x,dy=b.y-a.y;
      const t=dx*dx+dy*dy===0?0:Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
      const d=Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);nearest=Math.min(nearest,d);
      if(d<4&&firstContact===null)firstContact=values[i].elapsed_ms;
    }
  }
  expect(turns).toBeGreaterThan(2.5); expect(reverse).toBe(0);
  expect(points).toBeGreaterThanOrEqual(47); expect(arc).toBeGreaterThan(207);
  expect(nearest).toBeLessThan(4);
  expect(firstContact).not.toBeNull();expect(values.at(-1).elapsed_ms-firstContact!).toBeGreaterThan(5000);
  return {samples: values.length, elapsed_ms: values.at(-1).elapsed_ms-values[0].elapsed_ms, direction, turns, reverse_steps: reverse, maximum_body_points: points, maximum_body_arc: arc, minimum_distant_trail_distance: nearest, distant_segment_first_index:40, first_distant_contact_elapsed_ms:firstContact, alive_after_contact_ms:values.at(-1).elapsed_ms-firstContact!};
}
function saveObservation(scene: string, value: unknown) {
  const path='/tmp/jm-spec97-105-browser-observations.json';
  const all=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{};
  all[scene]=value;writeFileSync(path,JSON.stringify(all,null,2)+'\n',{mode:0o600});
}
async function mountTurning(page: Page, href: string, key: string) {
  await page.goto(href,{waitUntil:'commit'});
  for(let i=0;i<200;i++){
    await page.keyboard.down(key);
    const status=await page.evaluate(()=>document.querySelector<HTMLElement>('#authoritative-game')?.dataset.status);
    if(status==='running'){await page.keyboard.down(key);return;}
    await page.waitForTimeout(40);
  }
  throw Error('Owned game did not accept an ordinary mounted control');
}
async function visibleGeometry(page: Page, canvasId: string) {
  await expect(page.locator('#snake-impulso')).toBeVisible();
  expect(await page.locator('#snake-impulso').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})).toBe(true);
  const geometry=await page.locator(canvasId).evaluate((canvas: HTMLCanvasElement)=>{const r=canvas.getBoundingClientRect();return {width:r.width,height:r.height,backing_width:canvas.width,backing_height:canvas.height,css_scale:Number(canvas.dataset.cameraCssScale)}});
  expect(geometry.css_scale).toBeCloseTo(Math.min(geometry.width,geometry.height)/520,4);
  expect(geometry.backing_width*geometry.backing_height).toBeLessThanOrEqual(2_000_000);
  return geometry;
}

test('coiling competitive earned body uses configured keyboard and pointer in both directions', async ({page,browser,baseURL})=>{
  if(process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec97_i105')throw Error('Owned coiling database required');
  const output=execFileSync('bin/e2e-mix',['run','-e',`
    alias Juegamuchachon.{Repo,Rooms}
    {:ok,_}=Repo.transact(fn ->
      gate=Rooms.lock_gate!(); s=Rooms.GameSettings.ensure!("snake-primitive",gate)
      s |> Ecto.Changeset.change(max_players: 3,duration_seconds: 90) |> Repo.update()
    end)
    {:ok,r}=Rooms.open_game_room("snake-primitive"); IO.puts("SNAKE_ROOM:"<>r.id)
  `],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  roomId=output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];if(!roomId)throw Error('Owned room missing');
  const context=await browser.newContext({baseURL});const second=await context.newPage();
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.name));
  const received=states(page),sent=commands(page);
  try {
    await enter(page,'snake-one',roomId);await enter(second,'snake-two',roomId);
    await page.locator('#room-ready').click();await second.locator('#room-ready').click();
    await expect(page.locator('#open-game')).toBeVisible();const href=(await page.locator('#open-game').getAttribute('href'))!;
    await Promise.all([mountTurning(page,href,'KeyD'),mountTurning(second,href,'KeyD')]);
    const root=page.locator('#authoritative-game');await expect(root).toHaveAttribute('data-game-adapter','snake-configured-feedback-v1');
    await expect(root).toHaveAttribute('data-status','running');
    const ownId=Number(await root.getAttribute('data-user-id')),own=(s:any)=>s.players.find((p:any)=>p.user_id===ownId);
    await expect.poll(()=>received.some(s=>own(s).score===40)).toBe(true);
    const geometry=await visibleGeometry(page,'#game-canvas');
    // Inspect the actual playing surface early, before the coverage gate.
    await page.locator('#authoritative-game').screenshot({path:'/tmp/jm-spec97-105-competitive-early.png'});
    let from=received.at(-1).elapsed_ms;
    await expect.poll(()=>received.at(-1).elapsed_ms-from,{timeout:18_000}).toBeGreaterThan(10_000);
    const clockwise=observation(received.filter(s=>s.elapsed_ms>=from+1000),1,own);
    saveObservation('competitive_clockwise',{game_release:'0.5.0',movement_version:'coil-radius-v1',geometry,clockwise,completed:false});
    await page.locator('#authoritative-game').screenshot({path:'/tmp/jm-spec97-105-competitive-coil.png'});
    await page.keyboard.up('KeyD');
    from=received.at(-1).elapsed_ms;
    // The verified viewport is unchanged; observe its drawing rectangle once, outside the control loop.
    const pointerBox=(await page.locator('#game-canvas').boundingBox())!;
    // Real mouse coordinates aim one radian counterclockwise from the received own heading.
    while(received.at(-1).elapsed_ms-from<11_000){
      const p=own(received.at(-1));
      await page.mouse.move(pointerBox.x+pointerBox.width/2+100*Math.cos(p.angle-1),pointerBox.y+pointerBox.height/2+100*Math.sin(p.angle-1));
      await page.waitForTimeout(90);
    }
    const counterclockwise=observation(received.filter(s=>s.elapsed_ms>=from+1500),-1,own);
    // Normal boost uses mass and the larger angular-cap radius; overlap is assessed separately in the N6 runtime scene.
    await page.mouse.move(0,0);await page.keyboard.down('KeyA');await page.keyboard.down('Space');
    await expect.poll(()=>received.at(-1)?.impulso?.boosting).toBe(true);
    await page.keyboard.up('Space');await page.keyboard.up('KeyA');
    expect(sent.some(s=>s.boost)).toBe(true);expect(sent.every(s=>Object.keys(s).sort().join(',')==='angle,boost,seq')).toBe(true);
    expect(received.every(s=>s.impulso?.user_id===ownId&&s.players.every((p:any)=>!('boost_credit_ms'in p)))).toBe(true);
    await expect.poll(()=>received.some(s=>own(s).deaths>0&&own(s).protected_ms>0),{timeout:12_000}).toBe(true);
    const returned=received.find(s=>own(s).deaths>0&&own(s).protected_ms>0),retained=own(returned);
    expect(retained.last_drop).toBe(Math.floor(retained.last_loss/2));expect(returned.impulso.reason).toBe('protected');expect(returned.impulso.available).toBe(false);
    expect(errors).toEqual([]);
    saveObservation('competitive',{game_release:'0.5.0',movement_version:'coil-radius-v1',geometry,clockwise,counterclockwise});
    await expect(root).toHaveAttribute('data-status',/^(pending_settlement|settled)$/,{timeout:95_000});
    await expect(page.locator('#snake-boost')).toBeDisabled();
    await expect(page.locator('#snake-impulso')).toHaveText('Impulso no disponible. La partida no está en curso.');
    if(!(await page.locator('#snake-game-menu').evaluate((el:HTMLDetailsElement)=>el.open)))await page.locator('#snake-game-menu summary').click();
    await page.locator('#view-match-result').click();await expect(page.locator('#match-result')).toHaveAttribute('data-status','settled');
    const financial=execFileSync('bin/e2e-mix',['run','-e',`
      alias Juegamuchachon.{Repo,Rooms,Settlements,Wallets}
      import Ecto.Query
      m=Repo.get_by!(Rooms.Match,room_id: System.fetch_env!("SNAKE_ROOM_ID"))
      {:ok,settled}=Settlements.settle(m.id);{:ok,^settled}=Settlements.settle(m.id)
      receipt=settled.financial_receipt
      true=receipt["gross_minor"]==20000 and receipt["fee_minor"]==3000
      true=Enum.sum(Enum.map(receipt["players"],& &1["prize_minor"]))==17000
      for p <- receipt["players"] do
        id=p["user_id"];w=Repo.get!(Wallets.Wallet,id)
        true=w.available_minor==10000+p["prize_minor"] and w.reserved_minor==0
        1=Repo.aggregate(from(o in Wallets.Operation,where: o.user_id==^id and o.kind=="match_settlement"),:count)
      end
      IO.puts("COILING_FINANCE:PASS")
    `],{encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,SNAKE_ROOM_ID:roomId!}});
    expect(financial).toContain('COILING_FINANCE:PASS');
  } finally {writeFileSync('/tmp/jm-spec97-105-private/competitive-debug.json',JSON.stringify({inputs:sent,frames:received.map(s=>({elapsed_ms:s.elapsed_ms,players:s.players.map((p:any)=>({x:p.x,y:p.y,angle:p.angle,score:p.score,deaths:p.deaths,protected_ms:p.protected_ms}))}))}),{mode:0o600});await context.close();}
});

async function instrument(page:Page){await page.addInitScript(()=>{
 const Original=Worker;(window as any).__localWorkers=[];(window as any).__localStates=[];(window as any).__localInputs=[];
 window.Worker=class extends Original{live=true;constructor(url:string|URL){super(url);(window as any).__localWorkers.push(this);this.addEventListener('message',({data})=>{(window as any).__localStates.push(data);if((window as any).__localStates.length>400)(window as any).__localStates.shift()})}postMessage(data:any){if(data.type==='input')(window as any).__localInputs.push({seq:data.seq,angle:data.angle,boost:data.boost,sent_at:performance.now()});super.postMessage(data)}terminate(){this.live=false;super.terminate()}} as typeof Worker;
})}

test('coiling guarded practice worker earns long body with native touch in both directions and disposes cleanly',async({browser,baseURL})=>{
 if(process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec97_i105')throw Error('Owned coiling database required');
 const context=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true});const page=await context.newPage();
 try{
  await instrument(page);await registerAndConfirm(page,'snake-practice-coiling');await page.goto('/saldo');
  const wallet=await page.locator('section[aria-label="Movimientos de saldo"]').innerText();const traffic:string[]=[];
  page.on('request',r=>{if(/^\/(?:salas(?:\/|$)|saldo\/(?:recargas|retiros)(?:\/|$)|game(?:\/|$)|socket(?:\/|$))/.test(new URL(r.url()).pathname))traffic.push(new URL(r.url()).pathname)});
  // Only owned RNG geometry changes: every earned point still comes from ordinary swept food pickup.
  await page.route('**/practica/serpientes/worker.js',async route=>{const response=await route.fetch();const source=await response.text();await route.fulfill({response,body:`let coilingRandomCall=0;Math.random=()=>{const i=coilingRandomCall++;return i<80?(i%2===0?((140+(i/2)/100)/397)**2:.5):.25};\n${source}`})});
  await page.goto('/practica/serpientes');await expect(page.locator('#snake-practice')).toHaveAttribute('data-game-release','0.5.0');
  await page.locator('#practice-start').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');
  const all=()=>page.evaluate(()=>(window as any).__localStates.filter((m:any)=>m.type==='view_state').map((m:any)=>m.state));
  await expect.poll(async()=>(await all()).at(-1)?.players[0].score).toBe(40);
  const latest=()=>page.evaluate(()=>{const s=(window as any).__localStates.filter((m:any)=>m.type==='view_state').at(-1).state;return {elapsed_ms:s.elapsed_ms,angle:s.players[0].angle,boosting:s.impulso.boosting,score:s.players[0].score,reason:s.impulso.reason}});
  const cdp=await context.newCDPSession(page),box=(await page.locator('#snake-joystick').boundingBox())!;
  const values:any[]=[],touches:{type:string,elapsed_ms:number,angle:number}[]=[];let direction=1;
  async function aim(type:'touchStart'|'touchMove') {const s=await latest(),angle=s.angle+direction;touches.push({type,elapsed_ms:s.elapsed_ms,angle});if(touches.length>1000)throw Error('Bounded native touch observer exceeded');await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[{id:1,x:box.x+box.width/2+25*Math.cos(angle),y:box.y+box.height/2+25*Math.sin(angle)}]});}
  await aim('touchStart');const geometry=await visibleGeometry(page,'#practice-canvas');
  await page.locator('#snake-practice').screenshot({path:'/tmp/jm-spec97-105-practice-early.png'});
  for(direction of [1,-1]){
    const from=(await latest()).elapsed_ms;
    while((await latest()).elapsed_ms-from<11_000){await aim('touchMove');await page.waitForTimeout(90)}
    values.push(observation((await all()).filter(s=>s.elapsed_ms>=from+1500),direction,(s:any)=>s.players[0]));
  }
  saveObservation('practice_maneuvers',{game_release:'0.5.0',movement_version:'coil-radius-v1',geometry,native_touch:values,native_touch_commands:touches.length,completed:false});
  await page.locator('#snake-practice').screenshot({path:'/tmp/jm-spec97-105-practice-coil.png'});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const boost=(await page.locator('#snake-boost').boundingBox())!;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:boost.x+boost.width/2,y:boost.y+boost.height/2}]});
  await expect.poll(async()=>(await latest()).boosting).toBe(true);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
  await page.locator('#snake-practice').screenshot({path:'/tmp/jm-spec97-105-practice-boost.png'});
  await page.locator('#practice-reset').click();await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(1);
  await page.evaluate(()=>{(window as any).__localWorkers.at(-1).dispatchEvent(new ErrorEvent('error',{cancelable:true,message:'owned error cleanup'}))});
  await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','error');
  await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(0);
  await page.locator('#practice-reset').click();await expect(page.locator('#snake-practice')).toHaveAttribute('data-status','running');await page.locator('#practice-exit').click();
  await expect.poll(()=>page.evaluate(()=>(window as any).__localWorkers.filter((w:any)=>w.live).length)).toBe(0);
  expect(traffic).toEqual([]);await page.goto('/saldo');expect(await page.locator('section[aria-label="Movimientos de saldo"]').innerText()).toBe(wallet);
  saveObservation('practice',{game_release:'0.5.0',movement_version:'coil-radius-v1',geometry,native_touch:values,native_touch_commands:touches.length,completed:true});
 }finally{const debug=await page.evaluate(()=>(window as any).__localStates?.filter((m:any)=>m.type==='view_state').map((m:any)=>({elapsed_ms:m.state.elapsed_ms,own:{angle:m.state.players[0].angle,score:m.state.players[0].score,deaths:m.state.players[0].deaths},sequence:m.state.sequences['1']}))).catch(()=>null);writeFileSync('/tmp/jm-spec97-105-private/practice-debug.json',JSON.stringify(debug),{mode:0o600});await context.close()}
});
