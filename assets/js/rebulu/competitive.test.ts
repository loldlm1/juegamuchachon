import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountCompetitive} from './competitive.ts'
const standings=(points=0)=>({entry_minor:10000,rows:[{username:'other_player',score:7,rank:1,prize_minor:12000,net_minor:2000,own:false},{username:'my_player',score:points,rank:points===7?1:2,prize_minor:5000,net_minor:-5000,own:true}]})
class Element extends EventTarget {
  textContent='';hidden=false;className='';children:Element[]=[];isConnected=true;dataset:Record<string,string>={gameKey:'rebulu',gameAdapter:'rebulu-authoritative-v1',matchId:'match',userId:'7'}
  attrs:Record<string,string>={};gameCleanup?:()=>void;nodes=new Map<string,Element>()
  ownerDocument={querySelector:()=>({content:'csrf'}),createElement:()=>new Element()}
  replaceChildren(...nodes:Element[]){this.children=nodes}
  append(...nodes:Element[]){this.children.push(...nodes)}
  setAttribute(k:string,v:string){this.attrs[k]=v}
  focus(){}
  querySelector(key:string){if(!this.nodes.has(key))this.nodes.set(key,new Element());return this.nodes.get(key)!}
}
class Reply {
  callbacks:Record<string,(x:any)=>any>={}
  receive(type:string,callback:(x:any)=>any){this.callbacks[type]=callback;return this}
  reply(type:string,value:any){return this.callbacks[type]?.(value)}
}
const board=()=>Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>(r+c)%4+1))
const state=(seq=0,points=0)=>({status:'running',board:board(),phase:1,score:points,elapsed_ms:0,duration_ms:180000,sequences:{7:seq},revision:seq,standings:points>=7?{entry_minor:10000,rows:[{username:'my_player',score:points,rank:1,prize_minor:12000,net_minor:2000,own:true},{username:'other_player',score:0,rank:2,prize_minor:5000,net_minor:-5000,own:false}]}:standings(points)})
function harness(){
  const channel={events:{} as any,joined:new Reply(),pushes:[] as any[],leaves:0,
    on(t:string,f:any){this.events[t]=f},onError(f:any){this.events.error=f},onClose(f:any){this.events.close=f},
    join(){return this.joined},push(event:string,payload:any){const reply=new Reply();this.pushes.push({event,payload,reply});return reply},leave(){this.leaves++}}
  let callbacks:any,destroyed=0,cancelled=0,drawn:any,connected=0,disconnected=0,loss:any,probe:(signal:AbortSignal)=>Promise<boolean|undefined>=async()=>undefined
  const view={draw(s:any){drawn=s},select(){},animate:async()=>{},cancel(){cancelled++},destroy(){destroyed++}}
  const loader=async()=>({createBoardView:async(_:any,c:any)=>{callbacks=c;return view},createTransport:()=>({channel,onDisconnect(f:any){loss=f},authorize(signal:AbortSignal){return probe(signal)},connect(){connected++},disconnect(){disconnected++}})})
  return {channel,view,loader,lose:(code?:number)=>loss?.(code),probe:(f:typeof probe)=>{probe=f},get callbacks(){return callbacks},get destroyed(){return destroyed},get connected(){return connected},get disconnected(){return disconnected},get drawn(){return drawn},get cancelled(){return cancelled}}
}
test('only authoritative own snapshots enable one outstanding source action; no local time/score authority',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element(),h=harness()
  try{
    await mountCompetitive(root as any,h.loader as any)
    await mountCompetitive(root as any,h.loader as any)
    assert.equal(h.connected,1)
    h.channel.joined.reply('ok',state(3))
    assert.equal(root.dataset.status,'running');assert.equal(root.dataset.sequence,'3')
    assert.equal(root.querySelector('#rebulu-time').textContent,'3:00')
    h.callbacks.tick();assert.equal(root.querySelector('#rebulu-time').textContent,'3:00')
    h.callbacks.choose({row:0,column:0});h.callbacks.choose({row:0,column:1})
    assert.deepEqual(h.channel.pushes[0].payload,{seq:4,action:{kind:'swap',from:{row:0,column:0},to:{row:0,column:1}}})
    h.callbacks.choose({row:1,column:0});h.callbacks.choose({row:1,column:1})
    assert.equal(h.channel.pushes.length,1)
    const next={...state(4,7),elapsed_ms:60100,phase:2}
    await h.channel.pushes[0].reply.reply('ok',{seq:4,snapshot:next,frames:[]})
    assert.equal(root.querySelector('#rebulu-score').textContent,'7')
    assert.equal(root.querySelector('#rebulu-phase').textContent,'2 de 3')
    const key=(key:string)=>{const event=new Event('keydown',{cancelable:true});Object.assign(event,{key,repeat:false});root.querySelector('#rebulu-board').dispatchEvent(event)}
    key('ArrowRight');key('Enter');key('Escape');key('ArrowDown');key('Enter');key('ArrowRight');key('Enter')
    assert.equal(h.channel.pushes.length,2)
    h.channel.pushes[1].reply.reply('error',{reason:'illegal_action'})
    assert.equal(h.channel.pushes.at(-1).event,'snapshot')
    h.channel.pushes.at(-1).reply.reply('ok',next)
    h.channel.events.error();assert.equal(root.dataset.status,'connecting')
    const count=h.channel.pushes.length
    h.callbacks.choose({row:0,column:0});h.callbacks.choose({row:0,column:1});assert.equal(h.channel.pushes.length,count)
    h.channel.joined.reply('ok',next)
    h.channel.events.state({status:'pending_settlement',completed:true,elapsed_ms:180000,duration_ms:180000,standings:state(1,7).standings})
    assert.equal(root.dataset.status,'pending_settlement');assert.match(root.querySelector('#rebulu-status').textContent,/pendiente/)
    assert.ok(h.disconnected>0)
    root.gameCleanup!();assert.equal(h.destroyed,1);assert.equal(root.gameCleanup,undefined)
    h.channel.events.state(state());assert.equal(root.dataset.status,'disposed')
  }finally{(globalThis as any).window=prior}
})
test('invalid/foreign projections fail closed; late asynchronous scene cannot remount after exit',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  try{
    const root=new Element(),h=harness();await mountCompetitive(root as any,h.loader as any)
    for(const s of [{...state(),board:[[1]]},{...state(),sequences:{8:0}},{...state(),score:-1},{...state(),elapsed_ms:180001}])h.channel.joined.reply('ok',s)
    assert.notEqual(root.dataset.status,'running');assert.equal(h.drawn,undefined)
    h.channel.joined.reply('error',{});assert.equal(root.dataset.status,'denied')
    root.gameCleanup!()
    let resolve:(x:any)=>void=()=>{},destroyed=0
    const late=new Element(),pending=mountCompetitive(late as any,async()=>({createBoardView:()=>new Promise(r=>{resolve=r}),createTransport:h.loader} as any))
    await Promise.resolve();late.gameCleanup!();resolve({destroy(){destroyed++}});await pending
    assert.equal(destroyed,1)
    const failed=new Element();await mountCompetitive(failed as any,async()=>{throw Error('unavailable')})
    assert.equal(failed.dataset.status,'error');failed.gameCleanup!()
  }finally{(globalThis as any).window=prior}
})

test('animation completion preserves the newest own server clock, phase and board from live snapshots',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element(),h=harness();let release=()=>{}
  h.view.animate=()=>new Promise<void>(r=>{release=r})
  try{
    await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
    h.callbacks.choose({row:0,column:0});h.callbacks.choose({row:0,column:1})
    const pending=h.channel.pushes[0].reply.reply('ok',{seq:1,snapshot:{...state(1,7),elapsed_ms:59900,phase:1},frames:[]})
    h.channel.events.state({...state(1,7),elapsed_ms:60500,phase:2})
    release();await pending
    assert.equal(root.querySelector('#rebulu-phase').textContent,'2 de 3')
    assert.equal(root.querySelector('#rebulu-time').textContent,'2:00')
    assert.equal(h.drawn.phase,2)
    // An already accepted move from another owned tab is also newer than this ACK.
    h.callbacks.choose({row:1,column:0});h.callbacks.choose({row:1,column:1})
    const second=h.channel.pushes[1].reply.reply('ok',{seq:2,snapshot:{...state(2,8),elapsed_ms:60750,phase:2},frames:[]})
    const latest={...state(3,19),elapsed_ms:61000,phase:2};latest.board[0][0]=5
    h.channel.events.state(latest);release();await second
    assert.equal(root.querySelector('#rebulu-score').textContent,'19')
    assert.equal(h.drawn.grid[0][0],5)
    h.channel.events.state({...state(3,2),elapsed_ms:60000,phase:1})
    assert.equal(root.querySelector('#rebulu-score').textContent,'19')
    root.gameCleanup!()
  }finally{(globalThis as any).window=prior}
})

test('malformed nested presentation data cannot reach Pixi sprite allocation',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element(),h=harness();let animated=0
  h.view.animate=async()=>{animated++}
  try{
    await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
    h.callbacks.choose({row:0,column:0});h.callbacks.choose({row:0,column:1})
    await h.channel.pushes[0].reply.reply('ok',{seq:1,snapshot:state(1),frames:[{kind:'fall',grid:[[999]],score:0,combo:1,phase:1,ordinaryTypes:[1,2,3,4],popped:[],spawned:Array(100000).fill({row:0,column:0})}]})
    assert.equal(animated,0)
    assert.equal(h.channel.pushes.at(-1).event,'snapshot')
    root.gameCleanup!()
  }finally{(globalThis as any).window=prior}
})
test('old resync responses after connection loss cannot enable controls before a fresh join',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element(),h=harness()
  try{
    await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
    h.callbacks.choose({row:0,column:0});h.callbacks.choose({row:0,column:1})
    h.channel.pushes[0].reply.reply('error',{reason:'illegal_action'})
    const resync=h.channel.pushes.at(-1)
    h.channel.events.error();resync.reply.reply('ok',state())
    assert.equal(root.dataset.status,'connecting')
    const count=h.channel.pushes.length
    h.callbacks.choose({row:1,column:0});h.callbacks.choose({row:1,column:1})
    assert.equal(h.channel.pushes.length,count)
    h.channel.joined.reply('ok',state());assert.equal(root.dataset.status,'running')
    root.gameCleanup!()
  }finally{(globalThis as any).window=prior}
})

test('a durable normal finish displays the authoritative third phase after a clock jump',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  try{
    for(const status of ['pending_settlement','settled']){
      const root=new Element(),h=harness();await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
      h.channel.events.state({status,completed:true,elapsed_ms:180000,duration_ms:180000,standings:state(1,15).standings})
      assert.equal(root.querySelector('#rebulu-phase').textContent,'3 de 3')
      assert.equal(root.querySelector('#rebulu-time').textContent,'0:00')
      assert.equal(root.querySelector('#rebulu-score').textContent,'15')
      root.gameCleanup!()
    }
  }finally{(globalThis as any).window=prior}
})
test('interruption and refund without a durable outcome keep elapsed time and final phase unknown',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  try{
    for(const status of ['interrupted','refunded']){
      const root=new Element(),h=harness();await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
      h.channel.events.state({status})
      assert.equal(root.querySelector('#rebulu-phase').textContent,'Sin confirmar')
      assert.equal(root.querySelector('#rebulu-time').textContent,'Sin confirmar')
      root.gameCleanup!()
    }
  }finally{(globalThis as any).window=prior}
})


test('same-own-sequence and elapsed rival revision beats an older ACK and resync; denial clears retained disclosure',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element(),h=harness();let release=()=>{}
  h.view.animate=()=>new Promise<void>(r=>{release=r})
  try{
    await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
    h.callbacks.choose({row:0,column:0});h.callbacks.choose({row:0,column:1})
    const ack={...state(1),revision:2}
    const pending=h.channel.pushes[0].reply.reply('ok',{seq:1,snapshot:ack,frames:[]})
    const latest={...state(1),revision:3,standings:standings()};latest.standings.rows[0].score=20
    h.channel.events.state(latest);release();await pending
    assert.equal(root.dataset.revision,'3')
    assert.equal(root.querySelector('#rebulu-standings-body').children[0].children[2].children[1].textContent,'20')
    h.callbacks.choose({row:1,column:0});h.callbacks.choose({row:1,column:1})
    h.channel.pushes.at(-1).reply.reply('error',{reason:'illegal_action'})
    const resync=h.channel.pushes.at(-1)
    h.channel.events.state({...latest,revision:4})
    resync.reply.reply('ok',ack)
    assert.equal(root.dataset.revision,'4')
    h.channel.events.error();assert.match(root.querySelector('#rebulu-standings-status').textContent,/Reconectando/)
    h.channel.joined.reply('error',{reason:'unauthorized'})
    assert.equal(root.querySelector('#rebulu-standings-body').children.length,0)
    assert.equal(root.querySelector('#rebulu-own-summary').hidden,true)
    h.channel.joined.reply('ok',latest);h.channel.events.state(latest)
    assert.equal(root.dataset.status,'denied')
    root.gameCleanup!()
    assert.equal(root.querySelector('#rebulu-standings-body').children.length,0)
  }finally{(globalThis as any).window=prior}
})

test('known access denial, input denial and snapshot denial clear rows and reject all late callbacks',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  try{
    for(const route of ['access','terminal','input','snapshot']){
      const root=new Element(),h=harness();await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
      if(route==='terminal')h.channel.events.state({status:'settled',completed:true,elapsed_ms:180000,duration_ms:180000,standings:state().standings})
      if(route==='access'||route==='terminal')h.channel.events.access({status:'denied'})
      else{
        h.callbacks.choose({row:0,column:0});h.callbacks.choose({row:0,column:1})
        if(route==='input')h.channel.pushes.at(-1).reply.reply('error',{reason:'unauthorized'})
        else{
          h.channel.pushes.at(-1).reply.reply('error',{reason:'illegal_action'})
          h.channel.pushes.at(-1).reply.reply('error',{reason:'unauthorized'})
        }
      }
      assert.equal(root.dataset.status,'denied')
      assert.equal(root.querySelector('#rebulu-standings-body').children.length,0)
      h.channel.events.state(state(99));h.channel.joined.reply('ok',state(99));h.channel.events.close()
      assert.equal(root.dataset.status,'denied')
      root.gameCleanup!()
    }
  }finally{(globalThis as any).window=prior}
})
test('malformed partial/private snapshots and old raw terminal results cannot replace the last coherent table',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element(),h=harness()
  try{
    await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
    for(const invalid of [{...state(),revision:-1},{...state(),revision:Number.MAX_SAFE_INTEGER+1},
      {...state(),standings:{entry_minor:10000,rows:[]}}, {...state(),outcome:{players:[]}},
      {...state(),score:99},{status:'settled',outcome:{elapsed_ms:180000,players:[]}},
      {status:'pending_settlement',completed:true,elapsed_ms:180000,duration_ms:180000,standings:state().standings,receipt:{}}]){
      h.channel.events.state(invalid)
      assert.equal(root.dataset.status,'running')
      assert.equal(root.querySelector('#rebulu-standings-body').children.length,2)
      assert.match(root.querySelector('#rebulu-standings-status').textContent,/Última clasificación confirmada/)
    }
    h.channel.events.state({status:'pending_settlement',completed:false})
    assert.equal(root.querySelector('#rebulu-time').textContent,'Sin confirmar')
    assert.equal(root.querySelector('#rebulu-standings-body').children.length,0)
    root.gameCleanup!()
  }finally{(globalThis as any).window=prior}
})

// Socket failures continue after a revoked handshake without any Channel join reply.
test('session disconnect and failed socket reauthentication clear without a Channel join error',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  try{
    for(const code of [1000,1006]){
      const root=new Element(),h=harness();let resolve:(value:boolean)=>void=()=>{},requests=0
      h.probe(async()=>{requests++;return new Promise(r=>{resolve=r})})
      await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
      h.callbacks.choose({row:0,column:0});h.callbacks.choose({row:0,column:1})
      const ack=h.channel.pushes.at(-1)
      h.channel.events.error();h.lose(code)
      {
        h.lose();assert.equal(requests,1);assert.equal(root.dataset.status,'connecting')
        assert.equal(root.querySelector('#rebulu-standings-body').children.length,2)
        resolve(false);await new Promise(r=>setImmediate(r))
      }
      assert.equal(root.dataset.status,'denied')
      assert.equal(root.querySelector('#rebulu-standings-body').children.length,0)
      assert.equal(root.querySelector('#rebulu-own-summary').hidden,true)
      await ack.reply.reply('ok',{seq:1,snapshot:state(1),frames:[]})
      h.channel.events.state(state());h.channel.joined.reply('ok',state());h.lose()
      assert.equal(root.dataset.status,'denied');root.gameCleanup!()
    }
  }finally{(globalThis as any).window=prior}
})
test('temporary transport loss retains last complete rows; obsolete access probes cannot deny a new join, changed room or disposed view',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  try{
    for(const boundary of ['authorized','unavailable','throw','rejoined','room','disposed']){
      const root=new Element(),h=harness();let resolve:(value:boolean|undefined)=>void=()=>{},signal:AbortSignal|undefined
      h.probe(async s=>{signal=s;if(boundary==='throw')throw Error('offline');return new Promise(r=>{resolve=r})})
      await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
      h.lose(1000)
      assert.equal(root.querySelector('#rebulu-standings-body').children.length,2)
      if(boundary==='rejoined')h.channel.joined.reply('ok',state())
      if(boundary==='room')root.dataset.matchId='another-room'
      if(boundary==='disposed')root.gameCleanup!()
      resolve(boundary==='authorized'?true:boundary==='unavailable'?undefined:false)
      await new Promise(r=>setImmediate(r))
      assert.notEqual(root.dataset.status,'denied')
      if(boundary==='rejoined'||boundary==='disposed')assert.equal(signal?.aborted,true)
      if(boundary!=='disposed'){assert.equal(root.querySelector('#rebulu-standings-body').children.length,2);root.gameCleanup!()}
    }
  }finally{(globalThis as any).window=prior}
})

test('an initial allowed logout-race probe is rechecked on the next refused socket handshake',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element(),h=harness();let requests=0
  h.probe(async()=>++requests===1?true:false)
  try{
    await mountCompetitive(root as any,h.loader as any);h.channel.joined.reply('ok',state())
    h.lose();await new Promise(r=>setImmediate(r))
    assert.equal(requests,1);assert.equal(root.dataset.status,'connecting')
    h.lose();assert.equal(requests,1) // duplicate close/error is bounded
    await new Promise(r=>setTimeout(r,1050))
    h.lose();await new Promise(r=>setImmediate(r)) // failed handshake, no channel callback
    assert.equal(requests,2);assert.equal(root.dataset.status,'denied')
    assert.equal(root.querySelector('#rebulu-standings-body').children.length,0)
    root.gameCleanup!()
  }finally{(globalThis as any).window=prior}
})

test('source renderer receives an owned startup abort and denial destroys private presentation once',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element(),h=harness();let options:any
  const original=h.loader
  try{
    await mountCompetitive(root as any,(async()=>{const modules=await original();return {...modules,createBoardView:async(host:any,callbacks:any,opts:any)=>{options=opts;return modules.createBoardView(host,callbacks)}}}) as any)
    assert.equal(options.signal.aborted,false)
    assert.match(options.assetBase,/\/games\/rebulu\/0\.2\.0\/assets\/$/)
    h.channel.joined.reply('ok',state());h.channel.events.access({status:'denied'})
    assert.equal(h.destroyed,1);assert.equal(options.signal.aborted,true)
    for(const key of ['sequence','revision','elapsed'])assert.equal(root.dataset[key],undefined)
    root.gameCleanup!();assert.equal(h.destroyed,1)
  }finally{(globalThis as any).window=prior}
})
