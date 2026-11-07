import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPractice, advance, input, snapshot, validProfile} from './practice_engine.ts'
import {parseRunning, parseTerminal} from './protocol.ts'
import {profile as coiling} from './coiling_test_profile.ts'
import {encounterText} from './feedback.ts'
import {createPerformanceHud} from './performance.ts'

const profile = {...coiling, game_release:'0.5.0', rules_version:'snake-configured-feedback-rules-v1', feedback_version:'encounter-v1'}
test('feedback profile preserves saved coiling and requires the exact immutable new feedback identity',()=>{
 assert.ok(validProfile(profile))
 assert.ok(validProfile({...profile,game_release:'0.5.1'}))
 assert.ok(validProfile({...profile,game_release:'0.5.2'}))
 assert.equal(validProfile({...profile,game_release:'0.5.3'}),false)
 assert.ok(validProfile(coiling))
 for(const key of ['game_release','rules_version','feedback_version','camera','movement_version','boost_quantum_ms'])assert.equal(validProfile({...profile,[key]:null}),false)
})
test('local opponent return is own-only and malformed or foreign collision context is rejected',()=>{
 const s=createPractice(profile)
 s.food=[{id:1,x:-140,y:0,kind:'natural',value:1}]
 input(s,0,false);advance(s,1600,false)
 const state=snapshot(s) as any
 assert.equal(state.players[0].deaths,1)
 assert.deepEqual(state.encounter,{user_id:1,cause:'opponent',retained_mass:0})
 assert.ok(parseRunning(state,['1','2'],'1'))
 assert.equal(parseRunning(state,['1','2'],'2'),null)
 for(const encounter of [undefined,[],{...state.encounter,user_id:2},{...state.encounter,cause:'wall_guess'},{...state.encounter,retained_mass:-1},{...state.encounter,retained_mass:100000},{...state.encounter,other_user:2}])assert.equal(parseRunning({...state,encounter},['1','2'],'1'),null)
 assert.equal(parseRunning({...state,players:state.players.map((p:any)=>({...p,last_cause:'opponent'}))},['1','2'],'1'),null)
 const saved={...state,rules_version:coiling.rules_version};delete saved.encounter
 assert.ok(parseRunning(saved,['1','2'],'1'))
})
test('boundary context records retained-at-contact mass even when later score changes',()=>{
 const s=createPractice({...profile,duration_ms:30000})
 // Isolated late retention edge; real input/time encounters are covered by the Channel/browser journeys.
 s.tick=200;s.elapsed_ms=10000;s.players[0].score=40;s.players[0].x=-391;s.players[0].angle=Math.PI;s.players[0].target=Math.PI
 s.players[0].body=[{x:-391,y:0},{x:-380,y:0}]
 input(s,Math.PI,false);advance(s,10050,false)
 const returned=snapshot(s) as any
 assert.equal(returned.encounter.cause,'boundary')
 assert.equal(returned.encounter.retained_mass,5)
 assert.equal(returned.players[0].last_loss,35)
 s.players[0].score=4
 assert.equal((snapshot(s) as any).encounter.retained_mass,5)
})
test('candidate HUD describes submitted drawing cadence and heartbeat RTT without FPS or one-way claims',()=>{
 let now=0;const output={textContent:''};let reply=()=>{}
 const hud=createPerformanceHud(output,{isConnected:()=>true,ping:callback=>{reply=callback;return true}},()=>now,true)
 hud.frame(0,false);now=85;reply()
 for(let i=1;i<=60;i++){now=i*1000/60;hud.frame(now,true)}
 assert.equal(output.textContent,'60 dibujos/s · RTT 85 ms')
 hud.dispose()
})
for(const release of ['0.5.0','0.5.1','0.5.2']) test(`${release} opening candidate Menu cancels a held Impulso and blocks new keyboard holds until closed`, async()=>{
 const {controls}=await import('./controls.ts')
 class Element extends EventTarget {open=false;closest(){return null}setPointerCapture(){}setAttribute(){}}
 const document=new Element(),window=new Element(),canvas=new Element(),menu=new Element()
 const root={dataset:{gameRelease:release},querySelectorAll:()=>[],querySelector:(s:string)=>s==='#snake-game-menu'?menu:null}
 const saved=['document','window','HTMLElement'].map(k=>Object.getOwnPropertyDescriptor(globalThis,k))
 Object.assign(globalThis,{document,window,HTMLElement:Element})
 const sent:boolean[]=[]
 const control=controls(root as any,canvas as any,()=>({x:0,y:0,angle:0}) as any,(_a,b)=>sent.push(!!b))
 const key=()=>document.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'Space',key:' ',repeat:false}))
 try{
  key();assert.equal(sent.at(-1),true)
  menu.open=true;menu.dispatchEvent(new Event('toggle'))
  assert.equal(sent.at(-1),false)
  key();control.step(.1);assert.equal(sent.at(-1),false)
  menu.open=false;menu.dispatchEvent(new Event('toggle'));key();assert.equal(sent.at(-1),true)
 }finally{control.dispose();for(const [i,k]of ['document','window','HTMLElement'].entries()){if(saved[i])Object.defineProperty(globalThis,k,saved[i]!);else delete (globalThis as any)[k]}}
})

test('visible feedback uses saved collision mass, both causes and current authoritative protection only',()=>{
 const s=createPractice(profile),own=snapshot(s).players[0]
 assert.equal(encounterText(snapshot(s),own),'')
 for(const [cause,label] of [['boundary','Borde de la arena'],['opponent','Otra serpiente'],['boundary_and_opponent','Borde y otra serpiente']] as const){
  const state={...snapshot(s),encounter:{user_id:1,cause,retained_mass:6}}
  const p={...own,score:2,deaths:1,last_loss:34,last_drop:17,protected_ms:1500}
  assert.match(encounterText(state,p),new RegExp(label))
  assert.match(encounterText(state,p),/conservaste 6 al reaparecer/)
  assert.match(encounterText(state,p),/Reaparición protegida/)
  assert.match(encounterText(state,{...p,protected_ms:0}),/Protección terminada/)
  assert.equal(encounterText(state,{...p,user_id:2}),'')
 }
})

test('new terminal reader preserves finite saved points and rejects an unfinished outcome',()=>{
 const outcome={version:1,rules_version:profile.rules_version,payout_version:'snake-adaptive-v1',elapsed_ms:300000,players:[{user_id:1,score:4,rank:1},{user_id:2,score:0,rank:2}]}
 assert.ok(parseTerminal({status:'pending_settlement',outcome},['1','2']))
 assert.equal(parseTerminal({status:'settled',outcome:{...outcome,elapsed_ms:299999}},['1','2']),null)
})
