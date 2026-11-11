import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createEffects,cueRecipe} from './audio.ts'

class Param {value=0;setValueAtTime(value:number){this.value=value} exponentialRampToValueAtTime(value:number){this.value=value}}
class Gain {gain=new Param();disconnected=false;connect(){}disconnect(){this.disconnected=true}}
class Osc {frequency=new Param();type='';onended:(()=>void)|null=null;stops=0;disconnected=false;connect(){}start(){}stop(at?:number){this.stops++;if(at===undefined)this.onended?.()}disconnect(){this.disconnected=true}}
class Context {state='running';currentTime=0;sampleRate=48000;destination={};oscillators:Osc[]=[];gains:Gain[]=[];closed=0;suspended=0;resumes=0
  createBufferSource(){return this.createOscillator()}
  createBuffer(_:number,length:number){return {length,copyToChannel(){}}}
  createBiquadFilter(){return Object.assign(new Gain(),{frequency:new Param(),Q:new Param(),type:''})}
  createOscillator(){const o=new Osc();this.oscillators.push(o);return o}
  createGain(){const g=new Gain();this.gains.push(g);return g}
  async resume(){this.resumes++;this.state='running'}async suspend(){this.suspended++;this.state='suspended'}async close(){this.closed++;this.state='closed'}
}
test('effects require a gesture, bound overlapping voices and cancel every owned voice on all lifetime exits',()=>{
  const context=new Context();let created=0
  const effects=createEffects('patio',()=>{created++;return context as any})
  effects.emit({type:'round-start'});assert.equal(created,0)
  effects.unlock();assert.equal(created,1)
  for(let i=0;i<30;i++)effects.emit({type:'special',kind:'blast'})
  assert.ok(context.oscillators.length>0)
  assert.equal(context.oscillators.filter(o=>!o.disconnected).length,6)
  assert.ok(context.oscillators.filter(o=>!o.disconnected).length<=6)
  effects.setMuted(true);assert.ok(context.oscillators.every(o=>o.disconnected))
  const count=context.oscillators.length;effects.emit({type:'select'});assert.equal(context.oscillators.length,count)
  effects.setMuted(false);effects.setVolume(.25);effects.emit({type:'select'});assert.ok(context.oscillators.length>count)
  effects.stop();assert.ok(context.oscillators.every(o=>o.disconnected))
  effects.setVolume(0);effects.emit({type:'select'});const silent=context.oscillators.length
  effects.setVolume(Number.NaN);effects.emit({type:'select'});assert.equal(context.oscillators.length,silent)
  effects.setVolume(1);effects.emit({type:'select'});effects.setHidden(true)
  assert.equal(context.suspended,1);assert.ok(context.oscillators.every(o=>o.disconnected))
  const hidden=context.oscillators.length;effects.emit({type:'select'});assert.equal(context.oscillators.length,hidden)
  effects.setHidden(false);effects.unlock();effects.emit({type:'select'})
  effects.dispose();effects.dispose();effects.unlock();effects.emit({type:'select'})
  assert.equal(context.closed,1);assert.ok(context.oscillators.every(o=>o.disconnected))
})
test('unavailable audio and late resume never affect play; every recipe is finite and distinct by candidate',async()=>{
  const unavailable=createEffects('umbral',()=>{throw Error('unavailable')});unavailable.unlock();unavailable.emit({type:'select'});unavailable.dispose()
  const events:any[]=[{type:'select'},{type:'swap-accepted'},{type:'swap-rejected'},{type:'shot'},{type:'round-start'},{type:'round-end'},{type:'match',count:3},{type:'cascade',depth:3},{type:'special',kind:'colour'},{type:'fall',count:5},{type:'phase',phase:2}]
  for(const event of events){
    const a=cueRecipe('patio',event),b=cueRecipe('umbral',event)
    if(a.length)assert.notDeepEqual(a,b)
    for(const recipe of [a,b])for(const note of recipe){assert.ok(note.duration>0&&note.duration<.7);assert.ok(note.frequency>30&&note.frequency<=3000);assert.ok(note.gain>0&&note.gain<=.2)}
  }
  const context=new Context();let release=()=>{}
  context.state='suspended';context.resume=()=>new Promise<void>(resolve=>{release=resolve})
  const effects=createEffects('patio',()=>context as any);effects.unlock();effects.dispose();release();await Promise.resolve()
  assert.equal(context.closed,1);assert.equal(context.oscillators.length,0)
})
