import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {mountBolasCompetition,validOwnState,validShotAction} from './competitive.ts'
class Element extends EventTarget{
 textContent='';hidden=false;disabled=false;open=false;className='';children:Element[]=[];isConnected=true;dataset:Record<string,string>={gameKey:'que-bolas',gameAdapter:'bolas-authoritative-v1',matchId:'match',userId:'7'}
 attrs:Record<string,string>={};gameCleanup?:()=>void;nodes=new Map<string,Element>();ownerDocument={querySelector:()=>({content:'csrf'}),createElement:()=>new Element()}
 replaceChildren(...n:Element[]){this.children=n}append(...n:Element[]){this.children.push(...n)}setAttribute(k:string,v:string){this.attrs[k]=v}getAttribute(k:string){return this.attrs[k]??null}focus(){}
 querySelector(k:string){if(!this.nodes.has(k))this.nodes.set(k,new Element());return this.nodes.get(k)!}
}
class Reply{callbacks:Record<string,(x:any)=>any>={};receive(t:string,f:any){this.callbacks[t]=f;return this}reply(t:string,v:any){return this.callbacks[t]?.(v)}}
const ball={id:1,i:12,j:0,x:0,y:-925,key:'red'}
const standings=(points=0)=>({entry_minor:10000,rows:[{username:'my_player',score:points,rank:1,prize_minor:points?12000:8500,net_minor:points?2000:-1500,own:true},{username:'other_player',score:0,rank:points?2:1,prize_minor:points?5000:8500,net_minor:points?-5000:-1500,own:false}]})
const action=()=>({key:'red',path:[{x:0,y:-150},{x:0,y:-900}],attached:{...ball,id:2,i:11,j:1},matched:[ball],detached:[],destroyed:[],powers:[],scoreDelta:10,group:1,phase:1,acceptedAt:0})
const state=(seq=0,score=0,revision=seq)=>({status:'running',duration_ms:180000,elapsed_ms:0,revision,sequences:{7:seq},standings:standings(score),balls:[ball],queue:['red','green','blue'],score,phase:1,elapsedMs:0,remainingMs:180000,runStatus:'playing',freezeMs:0,rowPhase:1,rowDurationMs:3000,rowElapsedMs:0,rowUrgent:false,lostAt:null,angle:-Math.PI/2,pendingShot:null,lastAction:null})
function harness(){
 const channel={events:{} as any,joined:new Reply(),pushes:[] as any[],leaves:0,on(t:string,f:any){this.events[t]=f},onError(f:any){this.events.error=f},onClose(f:any){this.events.close=f},join(){return this.joined},push(event:string,payload:any){const reply=new Reply();this.pushes.push({event,payload,reply});return reply},leave(){this.leaves++}}
 let callbacks:any,drawn:any,destroyed=0,cancelled=0,connected=0,disconnected=0,loss:any,probe:(s:AbortSignal)=>Promise<boolean|undefined>=async()=>undefined
 const view={draw(s:any){drawn=s},aim(){},animate:async()=>{},cancel(){cancelled++},destroy(){destroyed++}}
 const loader=async()=>({createBoardView:async(_:any,c:any)=>{callbacks=c;return view},createTransport:()=>({channel,connect(){connected++},disconnect(){disconnected++},onDisconnect(f:any){loss=f},authorize(signal:AbortSignal){return probe(signal)}})})
 return {loader,channel,view,lose:()=>loss(),probe:(f:typeof probe)=>probe=f,get callbacks(){return callbacks},get drawn(){return drawn},get destroyed(){return destroyed},get cancelled(){return cancelled},get connected(){return connected},get disconnected(){return disconnected}}
}
const windowFor=async(fn:()=>Promise<void>)=>{const old=(globalThis as any).window;(globalThis as any).window=new EventTarget();try{await fn()}finally{(globalThis as any).window=old}}
test('actual authoritative snapshot alone enables one bounded shot; ticker and menu grant no time or points',()=>windowFor(async()=>{
 const root=new Element(),h=harness();await mountBolasCompetition(root as any,h.loader as any);await mountBolasCompetition(root as any,h.loader as any)
 h.channel.joined.reply('ok',state());assert.equal(h.connected,1);assert.equal(root.dataset.status,'running')
 h.callbacks.tick();assert.equal(root.querySelector('#bolas-time').textContent,'3:00')
 h.callbacks.aim(-1.3);h.callbacks.fire();h.callbacks.fire();assert.equal(h.channel.pushes.length,1)
 assert.deepEqual(h.channel.pushes[0].payload,{seq:1,action:{kind:'shoot',angle:-1.3}})
 const accepted={...state(1),pendingShot:{id:1,angle:-1.3,key:'red',phase:1,accepted_at:0,due_at:260}}
 h.channel.pushes[0].reply.reply('ok',{seq:1,snapshot:accepted});h.callbacks.fire();assert.equal(h.channel.pushes.length,1)
 const resolved={...state(1,10,2),elapsed_ms:260,elapsedMs:260,remainingMs:179740,lastAction:action()}
 h.channel.events.state(resolved);await Promise.resolve();await Promise.resolve()
 assert.equal(root.querySelector('#bolas-score').textContent,'10');assert.equal(root.dataset.sequence,'1')
 root.querySelector('#bolas-menu').open=true;h.callbacks.fire();assert.equal(h.channel.pushes.length,1)
 root.gameCleanup!();assert.equal(h.destroyed,1);root.gameCleanup?.();h.channel.events.state(state());assert.equal(root.dataset.status,'disposed')
}))
test('bounded board/action validation rejects malformed allocations, private fields and foreign authority',()=>{
 assert.equal(validOwnState(state(),'7'),true);assert.equal(validShotAction(action()),true)
 for(const s of [{...state(),rng:{}},{...state(),balls:Array(401).fill(ball)},{...state(),queue:['red']},{...state(),sequences:{8:0}},{...state(),remainingMs:0},{...state(),balls:[{...ball,x:Infinity}]},{...state(),lastAction:{...action(),path:Array(515).fill({x:0,y:0})}}])assert.equal(validOwnState(s,'7'),false)
 for(const a of [null,{...action(),powers:['fake']},{...action(),scoreDelta:-1},{...action(),matched:Array(401).fill(ball)},{...action(),seed:1}])assert.equal(validShotAction(a),false)
})
test('early loss keeps fixed server clock and standings; terminal authority alone ends, no restart',()=>windowFor(async()=>{
 const root=new Element(),h=harness();await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 h.channel.events.state({...state(0,150,1),runStatus:'lost',lostAt:100,elapsed_ms:60000,elapsedMs:60000,remainingMs:120000,phase:2})
 assert.match(root.querySelector('#bolas-status').textContent,/puntuación está fijada/);assert.equal(root.querySelector('#bolas-time').textContent,'2:00');h.callbacks.fire();assert.equal(h.channel.pushes.length,0)
 h.channel.events.state({status:'pending_settlement',completed:true,duration_ms:180000,elapsed_ms:180000,revision:2,standings:standings(150)})
 assert.equal(root.dataset.status,'pending_settlement');assert.equal(root.querySelector('#bolas-time').textContent,'0:00');assert.equal(root.querySelector('#bolas-score').textContent,'150');assert.match(root.querySelector('#bolas-status').textContent,/pendiente/)
 h.channel.events.access({status:'denied'});assert.equal(root.dataset.status,'denied');assert.equal(root.querySelector('#rebulu-standings-body').children.length,0);root.gameCleanup!()
}))
test('animation completion cannot replace a newer server board, clock, points or revision',()=>windowFor(async()=>{
 const root=new Element(),h=harness();let release=()=>{};h.view.animate=()=>new Promise<void>(r=>release=r)
 await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 h.channel.events.state({...state(1,10,1),lastAction:action()})
 h.channel.events.state({...state(1,20,2),elapsed_ms:60100,elapsedMs:60100,remainingMs:119900,phase:2})
 release();await Promise.resolve();await Promise.resolve();assert.equal(root.querySelector('#bolas-score').textContent,'20');assert.equal(root.querySelector('#bolas-time').textContent,'2:00');assert.equal(root.dataset.revision,'2')
 h.channel.events.state(state());assert.equal(root.querySelector('#bolas-score').textContent,'20');root.gameCleanup!()
}))
test('rejected ACK and disconnect resync never restore authority from an old response; explicit denial clears rows',()=>windowFor(async()=>{
 const root=new Element(),h=harness();await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 h.callbacks.fire();h.channel.pushes[0].reply.reply('ok',{seq:9,snapshot:state()});const old=h.channel.pushes.at(-1);assert.equal(old.event,'snapshot')
 h.channel.events.error();old.reply.reply('ok',state());assert.equal(root.dataset.status,'connecting')
 h.probe(async()=>false);h.lose();await Promise.resolve();await Promise.resolve();assert.equal(root.dataset.status,'denied');root.gameCleanup!()
}))
test('invalid, interrupted and refunded states preserve unknown money; failed/late scene cleanup stays bounded',()=>windowFor(async()=>{
 for(const status of ['interrupted','refunded']){const root=new Element(),h=harness();await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state());h.channel.events.state({status});assert.equal(root.querySelector('#bolas-time').textContent,'Sin confirmar');root.gameCleanup!()}
 const invalid=new Element(),h=harness();await mountBolasCompetition(invalid as any,h.loader as any);h.channel.joined.reply('ok',{...state(),seed:1});assert.notEqual(invalid.dataset.status,'running');h.channel.joined.reply('error',{});assert.equal(invalid.dataset.status,'denied');invalid.gameCleanup!()
 const failed=new Element();await mountBolasCompetition(failed as any,async()=>{throw Error('scene')});assert.equal(failed.dataset.status,'error');failed.gameCleanup!()
 let resolve:any,destroyed=0;const late=new Element();const pending=mountBolasCompetition(late as any,async()=>({createBoardView:()=>new Promise(r=>resolve=r),createTransport:()=>({})}) as any);await Promise.resolve();late.gameCleanup!();resolve({destroy(){destroyed++}});await pending;assert.equal(destroyed,1)
}))

test('partial snapshots suspend input until a new coherent snapshot and denial erases the private scene',()=>windowFor(async()=>{
 const root=new Element(),h=harness();await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 h.channel.events.state({...state(),standings:{entry_minor:10000,rows:[]}})
 assert.equal(root.dataset.status,'connecting');h.callbacks.fire();assert.equal(h.channel.pushes.length,0)
 h.channel.events.state(state());assert.equal(root.dataset.status,'running')
 h.channel.events.access({status:'denied'});assert.equal(h.destroyed,1);assert.equal(root.querySelector('#bolas-preview').textContent,'Sin confirmar')
 h.channel.events.state(state(1));assert.equal(h.destroyed,1);root.gameCleanup!();assert.equal(h.destroyed,1)
}))
test('synchronous competitive ownership prevents generic fixture dispatch during asynchronous scene loading',()=>windowFor(async()=>{
 const root=new Element(),h=harness();let resolve:any
 const pending=mountBolasCompetition(root as any,()=>new Promise(r=>resolve=r))
 const source=readFileSync(new URL('../game.js',import.meta.url),'utf8').replace(/^import .*\n/gm,'').replace('export function initGame','function initGame')
 runInNewContext(`${source}\ninitGame()`,{document:{getElementById:()=>root},window:{addEventListener(){}},Socket:class{constructor(){throw Error('wrong fixture dispatch')}}})
 assert.notEqual(root.dataset.status,'unavailable');root.gameCleanup!();resolve(await h.loader());await pending
}))
test('known denial removes private scene and previews before stale callbacks can redraw',()=>windowFor(async()=>{
 const root=new Element(),h=harness();await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 h.channel.events.access({status:'denied'});assert.equal(h.destroyed,1);assert.equal(root.querySelector('#bolas-preview').textContent,'Sin confirmar');h.channel.events.state(state(1));root.gameCleanup!();assert.equal(h.destroyed,1)
}))
test('ordinary authoritative ticks preserve the causal animation while its completion draws the newest board',()=>windowFor(async()=>{
 const root=new Element(),h=harness();let release=()=>{};h.view.animate=()=>new Promise<void>(r=>release=r)
 await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 h.channel.events.state({...state(1,10,1),lastAction:action()});const cancelled=h.cancelled
 h.channel.events.state({...state(1,10,2),lastAction:action(),balls:[{...ball,y:-800}],elapsed_ms:500,elapsedMs:500,remainingMs:179500})
 assert.equal(h.cancelled,cancelled);release();await Promise.resolve();await Promise.resolve();assert.equal(h.drawn.balls[0].y,-800);root.gameCleanup!()
}))
test('reconnection cancels presentation and immediately redraws its fresh confirmed own board',()=>windowFor(async()=>{
 const root=new Element(),h=harness();h.view.animate=()=>new Promise<void>(()=>{})
 await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state());h.channel.events.state({...state(1,10,1),lastAction:action()})
 h.channel.events.error();h.channel.joined.reply('ok',{...state(1,10,2),lastAction:action(),balls:[{...ball,y:-700}],elapsed_ms:60000,elapsedMs:60000,remainingMs:120000,phase:2})
 assert.equal(h.drawn.balls[0].y,-700);root.gameCleanup!()
}))

test('temporary transport loss retains last complete rows; obsolete access probes cannot deny a new join, changed room or disposed view',async()=>{
  const prior=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  try{
    for(const boundary of ['authorized','unavailable','throw','rejoined','room','user','disposed']){
      const root=new Element(),h=harness();let resolve:(value:boolean|undefined)=>void=()=>{},signal:AbortSignal|undefined
      h.probe(async s=>{signal=s;if(boundary==='throw')throw Error('offline');return new Promise(r=>{resolve=r})})
      await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
      h.lose()
      assert.equal(root.querySelector('#rebulu-standings-body').children.length,2)
      if(boundary==='rejoined')h.channel.joined.reply('ok',state())
      if(boundary==='room')root.dataset.matchId='another-room'
      if(boundary==='user')root.dataset.userId='another-user'
      if(boundary==='disposed')root.gameCleanup!()
      resolve(boundary==='authorized'?true:boundary==='unavailable'?undefined:false)
      await new Promise(r=>setImmediate(r))
      assert.notEqual(root.dataset.status,'denied')
      if(boundary==='rejoined'||boundary==='disposed')assert.equal(signal?.aborted,true)
      if(boundary!=='disposed'){assert.equal(root.querySelector('#rebulu-standings-body').children.length,2);root.gameCleanup!()}
    }
  }finally{(globalThis as any).window=prior}
})


test('learned input and snapshot denial erase private state and reject delayed acknowledgements',()=>windowFor(async()=>{
 for(const route of ['input','snapshot']){
  const root=new Element(),h=harness();await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
  h.callbacks.fire();const ack=h.channel.pushes.at(-1)
  if(route==='input')ack.reply.reply('error',{reason:'unauthorized'})
  else{ack.reply.reply('error',{reason:'illegal_action'});h.channel.pushes.at(-1).reply.reply('error',{reason:'revoked'})}
  assert.equal(root.dataset.status,'denied');assert.equal(h.destroyed,1);assert.equal(root.querySelector('#rebulu-standings-body').children.length,0)
  ack.reply.reply('ok',{seq:1,snapshot:state(1)});h.channel.events.state(state(1));h.channel.joined.reply('ok',state(1))
  assert.equal(root.dataset.status,'denied');root.gameCleanup!()
 }
}))
test('intentional terminal disconnect never probes, rejoins or changes the saved clock',()=>windowFor(async()=>{
 const root=new Element(),h=harness();let probes=0;h.probe(async()=>{probes++;return false})
 await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 h.channel.events.state({status:'settled',completed:true,duration_ms:180000,elapsed_ms:180000,revision:1,standings:standings()})
 const connections=h.connected;h.lose();h.channel.events.error();h.channel.events.close();h.channel.joined.reply('ok',state(10))
 await new Promise(r=>setImmediate(r));assert.equal(probes,0);assert.equal(h.connected,connections);assert.equal(root.dataset.status,'settled');assert.equal(root.querySelector('#bolas-time').textContent,'0:00');root.gameCleanup!()
}))


test('owned source startup receives the pinned assets and aborts on exit before a late view resolves',()=>windowFor(async()=>{
 const root=new Element(),h=harness();let resolve:any,options:any
 const pending=mountBolasCompetition(root as any,async()=>({...await h.loader(),createBoardView:(_:any,_callbacks:any,opts:any)=>{options=opts;return new Promise(r=>resolve=r)}}) as any)
 await new Promise(r=>setImmediate(r))
 assert.equal(options?.assetBase,'/games/que-bolas/0.2.0/assets/')
 assert.equal(options.signal.aborted,false);root.gameCleanup!();assert.equal(options.signal.aborted,true)
 resolve(h.view);await pending;assert.equal(h.destroyed,1);assert.equal(h.connected,0)
}))
test('source renderer receives only revealed board fields and optional sound belongs to its live view',()=>windowFor(async()=>{
 const root=new Element(),h=harness();let enabled:any[]=[];(h.view as any).setAudioEnabled=(value:boolean)=>enabled.push(value)
 await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 assert.deepEqual(Object.keys(h.drawn).sort(),['balls','pendingShot','queue'])
 root.querySelector('#bolas-audio').dispatchEvent(new Event('click'));assert.deepEqual(enabled,[true])
 h.channel.events.access({status:'denied'});assert.equal(root.querySelector('#bolas-audio').disabled,true)
 assert.equal(root.dataset.sequence,undefined);assert.equal(root.dataset.revision,undefined);root.gameCleanup!()
}))

test('obsolete timeout and rejected animation cannot cancel a newer authorized presentation',()=>windowFor(async()=>{
 const root=new Element(),h=harness();let reject:(error:Error)=>void=()=>{}
 h.view.animate=()=>new Promise<void>((_resolve,r)=>reject=r)
 await mountBolasCompetition(root as any,h.loader as any);h.channel.joined.reply('ok',state())
 h.callbacks.fire();const old=h.channel.pushes[0]
 old.reply.reply('ok',{seq:1,snapshot:state(1)})
 h.channel.events.state({...state(1,10,2),lastAction:action()})
 h.channel.events.error();h.channel.joined.reply('ok',state(1,10,3));const cancelled=h.cancelled
 reject(Error('obsolete effect'));await new Promise(r=>setImmediate(r))
 assert.equal(h.cancelled,cancelled)
 old.reply.reply('timeout',{});assert.equal(root.dataset.status,'running');root.gameCleanup!()
}))
