import { execFileSync } from 'node:child_process';
import { createConnection } from 'node:net';
import { randomBytes } from 'node:crypto';
import { constants, deflateRawSync, inflateRawSync } from 'node:zlib';
import { expect, test, type Page } from './support/private';
import { registerAndConfirm } from './support/player';
import {startSourceCoverage,saveSourceCoverage} from './support/source-coverage';

test.use({trace: 'off', screenshot: 'off', video: 'off'});
test.setTimeout(120_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Requires guarded isolated game fixture.');
let ownedRoom: string | undefined;
const emails: string[] = [];
test.afterEach(async ({}, info) => {
  for (const error of info.errors) for (const key of ['message','stack'] as const) {
    if(error[key]) error[key] = error[key]!.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g,'$1[redacted]').replace(/(_csrf_token=)[^&\s]+/g,'$1[redacted]').replace(/(data-(?:csrf|phx-session|phx-static)=\")[^\"]+/g,'$1[redacted]');
  }
  if(ownedRoom) execFileSync('bin/e2e-mix',['run','-e', `
    import Ecto.Query
    alias Juegamuchachon.Repo
    id = System.fetch_env!("GAME_ROOM_ID")
    {:ok, ^id} = Ecto.UUID.cast(id)
    emails = System.fetch_env!("GAME_EMAILS") |> String.split("\\n", trim: true)
    true = Enum.all?(emails, &String.match?(&1, ~r/^game-(one|two)-[0-9a-f-]{36}@example\\.test$/))
    ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
    {:ok, :clean} = Repo.transact(fn ->
      Repo.one!(from s in Juegamuchachon.Rooms.Settings, where: s.id == 1, lock: "FOR UPDATE")
      Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^id)
      Repo.delete_all(from o in Juegamuchachon.Wallets.Operation, where: o.user_id in ^ids)
      Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
      Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
      {:ok, :clean}
    end)
  `], {stdio:['ignore','pipe','pipe'], env:{...process.env,GAME_ROOM_ID:ownedRoom,GAME_EMAILS:emails.join('\n')}});
  ownedRoom=undefined; emails.length=0;
});
function fixture(short: boolean) {
  const output=execFileSync('bin/e2e-mix',['run','-e',`{:ok,_}=Juegamuchachon.Rooms.configure_fixture(%{"max_players"=>2,"rules_version"=>"${short?'fixture-rules-short-v1':'fixture-rules-v1'}"}); {:ok,r}=Juegamuchachon.Rooms.open_fixture_room(); IO.puts("GAME_ROOM:"<>r.id)`],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  const id=output.match(/GAME_ROOM:([a-f0-9-]{36})/)?.[1];
  if(!id) throw new Error('Isolated game room unavailable');
  ownedRoom=id; return id;
}
async function player(page:Page,prefix:string) {
  emails.push(await registerAndConfirm(page,prefix));
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('100,00');
  await page.getByRole('button',{name:'Recarga simulada gratuita',exact:true}).click();
  await expect(page.locator('#available-balance')).toHaveText('100 chapitas');
}
async function enter(page:Page,room:string) {
  await page.goto(`/salas/${room}`);
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();
  await expect(page.locator('#room-ready')).toBeVisible();
}
async function nativeProbe(page:Page,id:string) {
  return page.evaluate(async (match) => {
    const csrf=document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')!.content;
    const url=new URL('/game/websocket',location.href);url.protocol=location.protocol==='https:'?'wss:':'ws:';
    url.searchParams.set('vsn','2.0.0');url.searchParams.set('_csrf_token',csrf);
    return await new Promise<string[]>((resolve,reject)=>{
      const ws=new WebSocket(url);const results:string[]=[];
      const timer=setTimeout(()=>{ws.close();reject(new Error('Native game transport timed out'));},7000);
      const topic=`game:${match}`;
      ws.onopen=()=>ws.send(JSON.stringify(['1','1',topic,'phx_join',{}]));
      ws.onerror=()=>{clearTimeout(timer);reject(new Error('Native game transport failed'));};
      ws.onmessage=event=>{
        const frame=JSON.parse(event.data);if(frame[3]!=='phx_reply')return;
        const ref=frame[1],reply=frame[4];
        if(ref==='1') {results.push(reply.status);ws.send(JSON.stringify(['1','2',topic,'input',{seq:1,action:'right'}]));}
        if(ref==='2') {results.push(reply.response.reason);ws.send(JSON.stringify(['1','3',topic,'winner',{user_id:1}]));}
        if(ref==='3') {results.push(reply.response.reason);clearTimeout(timer);ws.close();resolve(results);}
      };
    });
  },id);
}

async function deniedOrOversized(page:Page,id:string,oversized=false) {
  return page.evaluate(async ({match,oversized})=>{
    const csrf=document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')!.content;
    const url=new URL('/game/websocket',location.href);url.protocol='ws:';
    url.searchParams.set('vsn','2.0.0');url.searchParams.set('_csrf_token',csrf);
    return await new Promise<string>((resolve,reject)=>{
      const ws=new WebSocket(url);const timeout=setTimeout(()=>{ws.close();reject(new Error('Transport guard timed out'));},5000);
      const done=(result:string)=>{clearTimeout(timeout);ws.close();resolve(result);};
      ws.onerror=()=>done('handshake_denied');
      ws.onopen=()=>ws.send(JSON.stringify(['1','1',`game:${match}`,'phx_join',{}]));
      ws.onmessage=event=>{
        const frame=JSON.parse(event.data);
        if(frame[3]!=='phx_reply' || frame[1]!=='1') return;
        if(frame[4].status==='error') done(frame[4].response.reason);
        else if(oversized) ws.send('x'.repeat(5000));
        else done('unexpected_allowed');
      };
      ws.onclose=event=>{if(oversized)done(`closed_${event.code}`);};
    });
  },{match:id,oversized});
}

async function fragmentedProbe(page:Page) {
  const address=new URL(page.url());
  if(address.protocol!=='http:' || !['127.0.0.1','localhost'].includes(address.hostname)) throw new Error('Raw fragment probe requires the isolated loopback harness.');
  const csrf=await page.locator('meta[name="csrf-token"]').getAttribute('content');
  const cookies=(await page.context().cookies()).map(cookie=>`${cookie.name}=${cookie.value}`).join('; ');
  const payload=Buffer.from(JSON.stringify(['1','1',`game:${crypto.randomUUID()}`,'phx_join',{padding:'x'.repeat(6000)}]));
  const frames:Buffer[]=[];
  for(let offset=0;offset<payload.length;offset+=3000) {
    const part=payload.subarray(offset,offset+3000),mask=randomBytes(4),frame=Buffer.alloc(part.length+8);
    frame[0]=(offset+3000>=payload.length?0x80:0)|(offset===0?1:0);
    frame[1]=0x80|126;frame.writeUInt16BE(part.length,2);mask.copy(frame,4);
    for(let n=0;n<part.length;n++) frame[n+8]=part[n]^mask[n%4];
    frames.push(frame);
  }
  return new Promise<string>((resolve,reject)=>{
    let received=Buffer.alloc(0),upgraded=false;
    const client=createConnection({host:address.hostname,port:Number(address.port)||80});
    const timer=setTimeout(()=>{client.destroy();reject(new Error('Fragment transport probe timed out'));},5000);
    const done=(value:string)=>{clearTimeout(timer);client.destroy();resolve(value);};
    client.on('error',()=>{clearTimeout(timer);reject(new Error('Fragment transport probe failed'));});
    client.on('connect',()=>client.write(`GET /game/websocket?vsn=2.0.0&_csrf_token=${encodeURIComponent(csrf!)} HTTP/1.1\r\nHost: ${address.host}\r\nOrigin: ${address.origin}\r\nCookie: ${cookies}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${randomBytes(16).toString('base64')}\r\n\r\n`));
    client.on('data',chunk=>{
      received=Buffer.concat([received,chunk]);
      if(!upgraded) {
        const end=received.indexOf('\r\n\r\n');if(end<0)return;
        if(!received.subarray(0,end).toString().startsWith('HTTP/1.1 101')) {done('handshake_denied');return;}
        received=received.subarray(end+4);upgraded=true;client.write(Buffer.concat(frames));
      }
      if(received.length<2)return;
      const opcode=received[0]&15,size=received[1]&127;
      const header=size===126?4:size===127?10:2;
      if(received.length<header)return;
      const length=size===126?received.readUInt16BE(2):size;
      if(received.length<header+length)return;
      if(opcode===8)done(`closed_${length>=2?received.readUInt16BE(header):0}`);
      else if(opcode===1)done('message_reached_channel');
    });
  });
}

// Raw bytes, cookies and CSRF stay inside this owned loopback-only fixture.
// Only bounded decoded states and numeric/boolean transport metadata return.
async function gameWireProbe(page:Page,{compress=false,payload,fragmented=false,match}:{compress?:boolean,payload?:Buffer,fragmented?:boolean,match?:string}={}) {
  const address=new URL(page.url());
  if(address.protocol!=='http:'||!['127.0.0.1','localhost'].includes(address.hostname))throw new Error('Game wire probe requires owned loopback.');
  const csrf=await page.locator('meta[name="csrf-token"]').getAttribute('content');
  const cookies=(await page.context().cookies()).map(cookie=>`${cookie.name}=${cookie.value}`).join('; ');
  return new Promise<{negotiated:boolean,close:number|null,data_frames:number,states:Record<string,string>,wire_bytes:number,decoded_bytes:number}>((resolve,reject)=>{
    let received=Buffer.alloc(0),upgraded=false;
    const result={negotiated:false,close:null as number|null,data_frames:0,states:{} as Record<string,string>,wire_bytes:0,decoded_bytes:0};
    const client=createConnection({host:address.hostname,port:Number(address.port)||80});
    const timer=setTimeout(()=>{client.destroy();reject(new Error('Game wire probe timed out'));},5000);
    const done=()=>{clearTimeout(timer);client.destroy();resolve(result);};
    const send=(data:Buffer,compressed=false,fragment=false)=>{
      const bytes=compressed?deflateRawSync(data,{finishFlush:constants.Z_SYNC_FLUSH}).subarray(0,-4):data;
      const width=fragment?Math.max(1,Math.ceil(bytes.length/2)):bytes.length;
      for(let offset=0;offset<bytes.length;offset+=width){
        const part=bytes.subarray(offset,offset+width),mask=randomBytes(4),header=part.length<126?6:8,frame=Buffer.alloc(header+part.length);
        frame[0]=(offset+width>=bytes.length?0x80:0)|(offset===0?1:0)|(compressed&&offset===0?0x40:0);
        frame[1]=0x80|(header===8?126:part.length);if(header===8)frame.writeUInt16BE(part.length,2);mask.copy(frame,header-4);
        for(let n=0;n<part.length;n++)frame[header+n]=part[n]^mask[n%4];client.write(frame);
      }
    };
    client.on('error',()=>{clearTimeout(timer);reject(new Error('Game wire fixture failed'));});
    client.on('connect',()=>client.write(`GET /game/websocket?vsn=2.0.0&_csrf_token=${encodeURIComponent(csrf!)} HTTP/1.1\r\nHost: ${address.host}\r\nOrigin: ${address.origin}\r\nCookie: ${cookies}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${randomBytes(16).toString('base64')}\r\n${compress?'Sec-WebSocket-Extensions: permessage-deflate; server_no_context_takeover; client_no_context_takeover\r\n':''}\r\n`));
    client.on('data',chunk=>{
      try{
        received=Buffer.concat([received,chunk]);if(received.length>131072)throw new Error('Game wire fixture bound');
        if(!upgraded){
          const end=received.indexOf('\r\n\r\n');if(end<0)return;
          const headers=received.subarray(0,end).toString();if(!headers.startsWith('HTTP/1.1 101'))throw new Error('Game wire handshake rejected');
          result.negotiated=/\r\nsec-websocket-extensions:\s*permessage-deflate(?:;|\r|$)/i.test(headers);
          received=received.subarray(end+4);upgraded=true;
          if(payload)send(payload,compress,fragmented);
          else if(match)send(Buffer.from(JSON.stringify(['1','1',`game:${match}`,'phx_join',{}])),compress);
          else{done();return;}
        }
        while(received.length>=2){
          const opcode=received[0]&15,compressed=Boolean(received[0]&0x40),size=received[1]&127,header=size===126?4:size===127?10:2;
          if(received.length<header)return;const length=size===126?received.readUInt16BE(2):size===127?Number(received.readBigUInt64BE(2)):size;
          if(length>65536)throw new Error('Game wire frame bound');if(received.length<header+length)return;
          let data=received.subarray(header,header+length);received=received.subarray(header+length);
          if(opcode===8){result.close=data.length>=2?data.readUInt16BE():0;done();return;}
          if(opcode!==1)continue;result.data_frames++;result.wire_bytes+=data.length;
          if(compressed)data=inflateRawSync(Buffer.concat([data,Buffer.from([0,0,255,255])]),{finishFlush:constants.Z_SYNC_FLUSH,maxOutputLength:65536});
          result.decoded_bytes+=data.length;const frame=JSON.parse(data.toString());
          if(payload){done();return;}
          if(frame[3]==='state'&&frame[4]?.status==='running')result.states[String(frame[4].elapsed_ms)]=JSON.stringify(frame[4]);
          if(Object.keys(result.states).length>=5){done();return;}
        }
      }catch{clearTimeout(timer);client.destroy();reject(new Error('Game wire fixture decoding failed'));}
    });
  });
}

test('game transport negotiates compression and accepts an uncompressed authenticated peer',async({page})=>{
  fixture(false);emails.push(await registerAndConfirm(page,'game-one'));
  expect((await gameWireProbe(page,{compress:true})).negotiated).toBe(true);
  expect((await gameWireProbe(page)).negotiated).toBe(false);
});

test('compressed and plain authenticated game broadcasts decode to the same state',async({page,browser,baseURL})=>{
  const room=fixture(false),context=await browser.newContext({baseURL,locale:'es-VE'});
  try{
    const second=await context.newPage();await player(page,'game-one');await player(second,'game-two');
    await enter(page,room);await enter(second,room);await expect(page.locator('#open-game')).toBeVisible();
    await page.locator('#open-game').click();await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status','running');
    const match=(await page.locator('#authoritative-game').getAttribute('data-match-id'))!;
    const [compressed,plain]=await Promise.all([gameWireProbe(page,{compress:true,match}),gameWireProbe(page,{match})]);
    expect(compressed.negotiated).toBe(true);expect(plain.negotiated).toBe(false);
    const common=Object.keys(compressed.states).filter(at=>Object.hasOwn(plain.states,at));
    expect(common.length).toBeGreaterThan(0);
    expect(common.every(at=>compressed.states[at]===plain.states[at])).toBe(true);
    expect(compressed.wire_bytes).toBeLessThan(compressed.decoded_bytes);
  }finally{await context.close();}
});

test('authoritative WS rejects replay and reconnects without seat or charge',async({page,browser,baseURL})=>{
  const room=fixture(false);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.name));
  const context=await browser.newContext({baseURL,locale:'es-VE'});
  try {
    const second=await context.newPage();await player(page,'game-one');await player(second,'game-two');
    await enter(page,room);await enter(second,room);
    await expect(page.locator('#open-game')).toBeVisible();
    await page.locator('#open-game').click();await second.locator('#open-game').click();
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status','running');
    await expect(second.locator('#authoritative-game')).toHaveAttribute('data-status','running');
    await page.locator('#game-right').click();
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');
    const id=await page.locator('#authoritative-game').getAttribute('data-match-id');
    expect(await nativeProbe(page,id!)).toEqual(['ok','sequence','invalid_input']);
    expect(await deniedOrOversized(page,crypto.randomUUID())).toBe('unauthorized');
    expect(await deniedOrOversized(page,id!,true)).toBe('closed_1009');
    await expect(page.locator('#game-state')).toContainText('Puntos:');
    let previous=Number(await page.locator('#authoritative-game').getAttribute('data-elapsed'));
    for(let attempt=0;attempt<3;attempt++) {
      await page.reload();
      await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status','running');
      await expect(page.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');
      await expect.poll(async()=>Number(await page.locator('#authoritative-game').getAttribute('data-elapsed'))).toBeGreaterThanOrEqual(previous);
      previous=Number(await page.locator('#authoritative-game').getAttribute('data-elapsed'));
    }
    const balance=await page.context().newPage();await balance.goto('/saldo');
    await expect(balance.locator('#available-balance')).toHaveText('90 chapitas');
    await expect(balance.locator('#reserved-balance')).toHaveText('0 chapitas');await balance.close();
    const denied=await page.request.get(`/partidas/${crypto.randomUUID()}`);expect(denied.status()).toBe(404);
    const validCsrf=await page.locator('meta[name="csrf-token"]').getAttribute('content');
    const wrongOrigin=await page.request.get(`/game/websocket?vsn=2.0.0&_csrf_token=${encodeURIComponent(validCsrf!)}`,{headers:{origin:'https://attacker.example',connection:'upgrade',upgrade:'websocket','sec-websocket-version':'13','sec-websocket-key':'dGhlIHNhbXBsZSBub25jZQ=='}});
    expect(wrongOrigin.status()).toBe(403);
    const badCsrf=await page.evaluate(()=>new Promise<boolean>(resolve=>{
      const url=new URL('/game/websocket?vsn=2.0.0&_csrf_token=invalid',location.href);url.protocol='ws:';
      const ws=new WebSocket(url);ws.onerror=()=>resolve(true);ws.onopen=()=>{ws.close();resolve(false);};
    }));expect(badCsrf).toBe(true);
    const anonymous=await browser.newContext({baseURL});
    try {const visitor=await anonymous.newPage();await visitor.goto('/');expect(await deniedOrOversized(visitor,id!)).toBe('handshake_denied');} finally {await anonymous.close();}
    expect(errors).toEqual([]);
  } finally {await context.close();}
});

test('finite fixture freezes a durable pending-settlement result and reads it after reload',async({page,browser,baseURL})=>{
  const room=fixture(true);const context=await browser.newContext({baseURL,locale:'es-VE'});
  try {
    const second=await context.newPage();await player(page,'game-one');await player(second,'game-two');
    await enter(page,room);await enter(second,room);await expect(page.locator('#open-game')).toBeVisible();
    await startSourceCoverage(page);
    await page.locator('#open-game').click();
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status','running');
    await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowLeft');
    await expect.poll(async()=>Number(await page.locator('#authoritative-game').getAttribute('data-sequence'))).toBeGreaterThan(0);
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status',/^(pending_settlement|settled)$/,{timeout:20000});
    await expect(page.locator('#game-status')).toHaveText(/^(Resultado guardado\. Liquidación pendiente\.|Partida liquidada una vez\. Consulta tu Premio y beneficio neto\.)$/);
    await expect(page.locator('#game-right')).toBeDisabled();
    const outcome=await page.locator('#game-state').textContent();
    expect(outcome).not.toContain('Participante ');
    expect(outcome).not.toContain('@');
    expect(outcome).toMatch(/player_[a-f0-9]+: puesto/);
    await saveSourceCoverage(page,'fixture-phoenix');
    await page.reload();
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status',/^(pending_settlement|settled)$/);
    await expect(page.locator('#game-state')).toHaveText(outcome!);
  } finally {await context.close();}
});

test('fragmented gameplay messages are bounded before channel dispatch',async({page})=>{
  fixture(false);
  emails.push(await registerAndConfirm(page,'game-one'));
  expect(await fragmentedProbe(page)).toBe('closed_1009');
  const payload=Buffer.from(JSON.stringify(['1','1',`game:${crypto.randomUUID()}`,'phx_join',{padding:randomBytes(2800).toString('base64')+'x'.repeat(1800)}]));
  const compressed=deflateRawSync(payload,{finishFlush:constants.Z_SYNC_FLUSH}).subarray(0,-4);
  expect(payload.length).toBeGreaterThan(4096);expect(compressed.length).toBeLessThan(4096);expect(payload.length/compressed.length).toBeLessThan(25);
  for(const fragmented of [false,true]){
    const result=await gameWireProbe(page,{compress:true,payload,fragmented});
    expect(result.negotiated).toBe(true);expect(result.close).toBe(1009);expect(result.data_frames).toBe(0);
  }
});
