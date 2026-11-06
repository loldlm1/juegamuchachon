import {test} from 'node:test'
import assert from 'node:assert/strict'
import {controls, normalizeAngle} from './controls.ts'
import {createPractice, advance, input, segmentDistance} from './practice_engine.ts'
import {profile} from './coiling_test_profile.ts'

for(const direction of [-1,1])test(`earned coiling body closes through a held keyboard direction ${direction} with delayed snapshots and bounded sends`,()=>{
  class Element extends EventTarget {dataset: Record<string,string>={};closest(){return null}}
  const document=new Element(),window=new Element(),canvas=new Element();
  const originals=['document','window','HTMLElement'].map(key=>Object.getOwnPropertyDescriptor(globalThis,key));
  Object.assign(globalThis,{document,window,HTMLElement:Element});
  let randomCall=0;
  const s=createPractice(profile,()=>{const i=randomCall++;return i<80?(i%2===0?((140+(i/2)/100)/397)**2:.5):.25});
  input(s,0,false);advance(s,50,false);assert.equal(s.players[0].score,40);
  const copy=()=>({x:s.players[0].x,y:s.players[0].y,angle:s.players[0].angle,body:[],score:40,user_id:1});
  let published=copy(),queued=published.angle,lastSend=-1,lastSnapshot=-1,nearest=1000,firstContact:number|null=null,turns=0;
  const sends:{at:number,angle:number}[]=[],snapshots:{at:number,head:ReturnType<typeof copy>}[]=[];
  const control=controls({dataset:{gameRelease:'0.4.0'},querySelectorAll:()=>[]} as any,canvas as any,()=>published,angle=>{queued=angle});
  const key=direction===1?'ArrowRight':'ArrowLeft';
  try{
    document.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{key,code:key}));
    for(let frame=1;frame<=720;frame++){
      const now=50+frame*1000/60;
      while(snapshots[0]?.at<=now)published=snapshots.shift()!.head;
      while(sends[0]?.at<=now)input(s,sends.shift()!.angle,false);
      const before=s.players[0].angle;
      s.players[1].target=normalizeAngle(s.players[1].angle+direction);
      advance(s,Math.floor(now),false);
      const p=s.players[0],delta=direction*normalizeAngle(p.angle-before);
      assert.ok(delta>=-1e-8,'held input must not reverse');turns+=delta/(2*Math.PI);
      control.step(1/60);
      if(Math.floor(now/100)>lastSend){lastSend=Math.floor(now/100);sends.push({at:now+50,angle:queued})}
      if(Math.floor(now/100)>lastSnapshot){lastSnapshot=Math.floor(now/100);snapshots.push({at:now+100,head:copy()})}
      for(let i=40;i<p.body.length-1;i++){
        const d=segmentDistance(p,p.body[i],p.body[i+1]);nearest=Math.min(nearest,d);
        if(d<4&&firstContact===null)firstContact=now;
      }
      assert.equal(p.deaths,0);assert.equal(p.score,40);
    }
    assert.ok(turns>4,'the actual heading must sustain full controlled turns');
    assert.ok(nearest<4,`long body must reach older own trail, nearest=${nearest}`);
    assert.ok(firstContact!==null&&12050-firstContact>5000,'play continues after distant contact');
    document.dispatchEvent(Object.assign(new Event('keyup',{cancelable:true}),{key,code:key}));
    assert.ok(Math.abs(normalizeAngle(queued-published.angle))<1e-8,'release clears queued turn');
  }finally{
    control.dispose();for(const [i,key] of ['document','window','HTMLElement'].entries()){
      if(originals[i])Object.defineProperty(globalThis,key,originals[i]!);else delete (globalThis as any)[key];
    }
  }
})
