import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountCompetitive} from './competitive.ts'
class Element extends EventTarget {
  textContent='';isConnected=true;dataset:Record<string,string>={gameKey:'rebulu',gameAdapter:'rebulu-authoritative-v1',matchId:'match',userId:'7'}
  attrs:Record<string,string>={};gameCleanup?:()=>void;nodes=new Map<string,Element>()
  ownerDocument={querySelector:()=>({content:'csrf'})}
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
const state=(seq=0)=>({status:'running',board:board(),phase:1,score:0,elapsed_ms:0,duration_ms:180000,sequences:{7:seq}})
function harness(){
  const channel={events:{} as any,joined:new Reply(),pushes:[] as any[],leaves:0,
    on(t:string,f:any){this.events[t]=f},onError(f:any){this.events.error=f},onClose(f:any){this.events.close=f},
    join(){return this.joined},push(event:string,payload:any){const reply=new Reply();this.pushes.push({event,payload,reply});return reply},leave(){this.leaves++}}
  let callbacks:any,destroyed=0,cancelled=0,drawn:any,connected=0,disconnected=0
  const view={draw(s:any){drawn=s},select(){},animate:async()=>{},cancel(){cancelled++},destroy(){destroyed++}}
  const loader=async()=>({createBoardView:async(_:any,c:any)=>{callbacks=c;return view},createTransport:()=>({channel,connect(){connected++},disconnect(){disconnected++}})})
  return {channel,view,loader,get callbacks(){return callbacks},get destroyed(){return destroyed},get connected(){return connected},get disconnected(){return disconnected},get drawn(){return drawn},get cancelled(){return cancelled}}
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
    const next={...state(4),score:7,elapsed_ms:60100,phase:2}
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
    h.channel.events.state({status:'pending_settlement',outcome:{players:[{user_id:7,score:7,rank:1},{user_id:8,score:0,rank:2}]}})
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
    const pending=h.channel.pushes[0].reply.reply('ok',{seq:1,snapshot:{...state(1),elapsed_ms:59900,phase:1,score:7},frames:[]})
    h.channel.events.state({...state(1),elapsed_ms:60500,phase:2,score:7})
    release();await pending
    assert.equal(root.querySelector('#rebulu-phase').textContent,'2 de 3')
    assert.equal(root.querySelector('#rebulu-time').textContent,'2:00')
    assert.equal(h.drawn.phase,2)
    // An already accepted move from another owned tab is also newer than this ACK.
    h.callbacks.choose({row:1,column:0});h.callbacks.choose({row:1,column:1})
    const second=h.channel.pushes[1].reply.reply('ok',{seq:2,snapshot:{...state(2),elapsed_ms:60750,phase:2,score:8},frames:[]})
    const latest={...state(3),elapsed_ms:61000,phase:2,score:19};latest.board[0][0]=5
    h.channel.events.state(latest);release();await second
    assert.equal(root.querySelector('#rebulu-score').textContent,'19')
    assert.equal(h.drawn.grid[0][0],5)
    h.channel.events.state({...state(3),elapsed_ms:60000,phase:1,score:2})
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
      h.channel.events.state({status,outcome:{elapsed_ms:180000,players:[{user_id:7,score:15,rank:1},{user_id:8,score:0,rank:2}]}})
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
