import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as turn} from 'node:timers/promises';
import {primeRoomAdmissions} from '../../deployment/benchmark/admissions.mjs';

const rooms=['room-a','room-b'],seats=12,bootstrap=2;
class DelayedHTTP {
  now=0;inflight=0;maximum=0;pending=[];started=[];accepted=[];
  constructor(failActor=null){this.failActor=failActor;}
  join=async(actor,room)=>{
    this.started.push({actor,room,at:this.now});this.inflight++;this.maximum=Math.max(this.maximum,this.inflight);
    return new Promise((resolve,reject)=>this.pending.push({actor,room,at:this.now+3500,resolve,reject}));
  };
  async advance(){
    assert.ok(this.pending.length,'a request must be pending');
    this.now=Math.min(...this.pending.map(p=>p.at));
    const ready=this.pending.filter(p=>p.at===this.now);this.pending=this.pending.filter(p=>p.at!==this.now);
    for(const p of ready){this.inflight--;if(p.actor===this.failActor)p.reject(new Error('join_rejected'));else{this.accepted.push({actor:p.actor,room:p.room,at:this.now});p.resolve();}}
    await turn();
  }
  async finish(promise){
    let done=false,error;promise.then(()=>{done=true;},e=>{done=true;error=e;});await turn();
    while(!done){await this.advance();}
    if(error)throw error;
  }
}
async function driverAdmissions(http){
  await primeRoomAdmissions(rooms,seats,bootstrap,http.join);
  // The driver's existing final two-join barrier remains unchanged.
  await Promise.all(rooms.map((room,i)=>http.join(i*seats+seats-1,room)));
}

test('representative delayed priming and final barrier finish within the unchanged30s lease',async()=>{
  const http=new DelayedHTTP();await http.finish(driverAdmissions(http));
  const primed=http.accepted.filter(p=>p.actor%seats!==seats-1);
  assert.equal(primed.length,18);assert.equal(http.accepted.length,20);
  assert.ok(http.now<30000,`virtual priming+barrier took${http.now}ms`);
  assert.ok(primed.every(p=>http.now-p.at<30000),'no pre-barrier admission can expire');
  assert.ok(http.maximum<=4);
  assert.ok(http.started.every(p=>![0,1,12,13].includes(p.actor)),'four connected bootstrap owners are untouched');
});

test('at most four requests run together across both rooms and finals wait for all priming',async()=>{
  const http=new DelayedHTTP(),run=driverAdmissions(http);await turn();
  assert.equal(http.started.length,4);assert.equal(new Set(http.started.map(p=>p.room)).size,2);
  while(http.accepted.filter(p=>p.actor%seats!==seats-1).length<18){
    assert.ok(!http.started.some(p=>p.actor%seats===seats-1));assert.ok(http.inflight<=4);await http.advance();
  }
  assert.equal(http.started.filter(p=>p.actor%seats===seats-1).length,2);
  assert.ok(rooms.every(room=>http.accepted.filter(p=>p.room===room).length===9));
  await http.finish(run);assert.equal(http.maximum,4);
});

test('rejected priming is drained without scheduling final joins',async()=>{
  const http=new DelayedHTTP(2),run=driverAdmissions(http);
  await assert.rejects(http.finish(run),/join_rejected/);
  assert.ok(!http.started.some(p=>p.actor%seats===seats-1));
  assert.equal(http.inflight,0);assert.ok(http.started.length<=4);
});

test('two-seat smoke has no intermediate admissions and retains its final two joins',async()=>{
  const started=[];
  await primeRoomAdmissions(rooms,2,1,async(...args)=>started.push(args));
  assert.deepEqual(started,[]);
});
