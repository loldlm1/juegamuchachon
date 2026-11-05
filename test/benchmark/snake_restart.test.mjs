import test from 'node:test';
import assert from 'node:assert/strict';
import {restartSnakeCollector} from '../../deployment/acceptance/snake-workload.mjs';
function owner(){
 const state={competition:true,practice:true,child_competition:true,child_practice:true},pending={...state},profile={};
 const keys={'competition-enabled':'child_competition','practice-enabled':'child_practice','platform-competition-enabled':'competition','platform-practice-enabled':'practice'};
 return {state,profile,goto:async()=>{},locator:selector=>({fill:async value=>{profile[selector]=value;},check:async()=>{pending[keys[selector.slice(1)]]=true;},uncheck:async()=>{pending[keys[selector.slice(1)]]=false;}}),getByRole:(_,{name})=>({click:async()=>{if(name==='Guardar disponibilidad'){state.child_competition=pending.child_competition;state.child_practice=pending.child_practice;}if(name==='Guardar puerta de la plataforma'){state.competition=pending.competition;state.practice=pending.practice;}}})};
}
test('ordinary owner availability is closed through restart, then baseline is restored before opening',async()=>{
 const page=owner();let restarted=false;
 await restartSnakeCollector(page,async()=>{assert.deepEqual(page.state,{competition:false,practice:false,child_competition:false,child_practice:false});restarted=true;});
 assert.equal(restarted,true);assert.deepEqual(page.state,{competition:true,practice:true,child_competition:true,child_practice:true});assert.equal(page.profile['#maximum-players'],'12');assert.equal(page.profile['#future-duration'],'300');
});
test('a failed restart leaves ordinary admission gates closed for recovery',async()=>{
 const page=owner();await assert.rejects(()=>restartSnakeCollector(page,async()=>{throw new Error('restart_failed');}),/restart_failed/);assert.equal(page.state.competition,false);assert.equal(page.state.practice,false);
});
