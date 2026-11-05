// Synthetic selector/candidate fixtures only, never actual image receipts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as mode from '../../deployment/acceptance/spec46-mode.mjs';

const current=JSON.parse(readFileSync(new URL('../../docs/work/spec46/issue-61-room-handoff-compatibility.json',import.meta.url))).artifacts.at(-1);
function syntheticCandidate(){
 const value=structuredClone(current);
 value.source_revision='d'.repeat(40);value.image_reference='juegamuchachon/staging:'+value.source_revision;
 value.docker_image_id=value.buildkit_export_digest='sha256:'+'f'.repeat(64);value.image_config_digest='sha256:'+'b'.repeat(64);value.archive_sha256='c'.repeat(64);
 return value;
}

test('transport preservation chain requires genuine contact,902 preparation and actuala3 baseline',()=>{
 const selection=mode.localSnakeRehearsalArguments(['--spec63-game-transport-forward','new.json','out.json']);
 const contact=JSON.parse(readFileSync(new URL('../../docs/work/spec46/admin-combined-artifact.json',import.meta.url)));
 const steering=JSON.parse(readFileSync(new URL('../../docs/work/spec46/stabilization-compatibility.json',import.meta.url))).artifacts.at(-1);
 assert.equal(typeof mode.localSnakePreservationImages,'function');
 const images=mode.localSnakePreservationImages(selection,{contact,steering,handoff:current});
 assert.deepEqual(images,{contact,preparation:steering,current});
 assert.deepEqual(mode.localSnakePreservationImages({roomHandoffForward:true},{contact,steering}),{contact,preparation:steering,current:steering});
 assert.deepEqual(mode.localSnakePreservationImages({steeringForward:true},{contact}),{contact,current:contact});
 for(const bad of [{contact:steering,steering,handoff:current},{contact,steering:current,handoff:current},{contact,steering,handoff:steering}])assert.throws(()=>mode.localSnakePreservationImages(selection,bad),/exact_current_predecessor/);
});

test('transport candidate checks its first ordinary HTTP handoff before the second player',()=>{
 const selection=mode.localSnakeRehearsalArguments(['--spec63-game-transport-forward','new.json','out.json']);
 assert.equal(typeof mode.localRoomHandoffRequired,'function');
 assert.equal(mode.localRoomHandoffRequired(selection,'new','new',0),true);
 assert.equal(mode.localRoomHandoffRequired(selection,'old','new',0),false);
 assert.equal(mode.localRoomHandoffRequired(selection,'new','new',1),false);
 assert.equal(mode.localRoomHandoffRequired({roomHandoffForward:true},'new','new',0),true);
 assert.equal(mode.localRoomHandoffRequired({steeringForward:true},'new','new',0),false);
});

test('explicit game transport mode selects same29 with the exact actuala3 predecessor',()=>{
 const selection=mode.localSnakeRehearsalArguments(['--spec63-game-transport-forward','new.json','out.json']);
 assert.equal(selection.gameTransportForward,true);assert.equal(selection.steeringForward,false);assert.equal(selection.adminForward,false);
 assert.equal(selection.versions,29);assert.equal(selection.schemaSha256,current.schema_sha256);assert.equal(selection.predecessorRevision,current.source_revision);
 assert.doesNotThrow(()=>mode.assertLocalSnakeSchema(syntheticCandidate(),selection));
 assert.doesNotThrow(()=>mode.assertCurrentSnakePredecessor(current,selection));
 for(const key of ['source_revision','docker_image_id','image_config_digest','schema_sha256','archive_sha256','archive_bytes']){
  const bad=structuredClone(current);bad[key]=key==='archive_bytes'?1:'unreviewed';
  assert.throws(()=>mode.assertCurrentSnakePredecessor(bad,selection),/exact_current_predecessor/);
 }
});

test('same-schema preparation refuses olda3 as target and malformed candidate identities before resources',()=>{
 const selection=mode.localSnakeRehearsalArguments(['--spec63-game-transport-forward','new.json','out.json']);
 assert.throws(()=>mode.assertLocalSnakeSchema(current,selection),/exact_transition_images/);
 for(const [key,value]of [['source_revision','bad'],['source_revision',current.source_revision],['docker_image_id',current.docker_image_id],['image_config_digest',current.image_config_digest],['archive_sha256','bad'],['archive_bytes',0],['archive_bytes',128*1024*1024+1]]){
  const bad=syntheticCandidate();bad[key]=value;assert.throws(()=>mode.assertLocalSnakeSchema(bad,selection),/exact_transition_images/);
 }
 for(const args of [['--spec63-game-transport-forward','--spec46-steering-forward','i','o'],['--spec63-game-transport-forward','i','o','extra'],['--spec63-game-transport-forward','','o']])assert.throws(()=>mode.localSnakeRehearsalArguments(args),/explicit_local_rehearsal_arguments_required/);
});

test('loaded local candidate preflight preserves source/scope/UID/distribution before migration',()=>{
 const manifest=syntheticCandidate(),image={Id:manifest.docker_image_id,Descriptor:{digest:manifest.docker_image_id},Config:{User:'10002:10002',Labels:{'org.opencontainers.image.source':'https://github.com/loldlm1/juegamuchachon','org.opencontainers.image.revision':manifest.source_revision,'io.juegamuchachon.release-scope':'staging'},Env:['SOURCE_REVISION='+manifest.source_revision,'RELEASE_DISTRIBUTION=none']}};
 assert.equal(typeof mode.assertLocalSnakeImage,'function');
 assert.doesNotThrow(()=>mode.assertLocalSnakeImage(manifest,image));
 for(const change of ['id','descriptor','uid','revision','source','scope','distribution','env_revision']){
  const bad=structuredClone(image);
  if(change==='id')bad.Id=current.docker_image_id;
  if(change==='descriptor')bad.Descriptor.digest=current.docker_image_id;
  if(change==='uid')bad.Config.User='0:0';
  if(change==='revision')bad.Config.Labels['org.opencontainers.image.revision']=current.source_revision;
  if(change==='source')bad.Config.Labels['org.opencontainers.image.source']='foreign';
  if(change==='scope')bad.Config.Labels['io.juegamuchachon.release-scope']='production';
  if(change==='distribution')bad.Config.Env[1]='RELEASE_DISTRIBUTION=name';
  if(change==='env_revision')bad.Config.Env[0]='SOURCE_REVISION='+current.source_revision;
  assert.throws(()=>mode.assertLocalSnakeImage(manifest,bad),/exact_loaded_transition_image/);
 }
});

test('ordinary replacement view must retain its exact waiting reservation and financial hold',()=>{
 assert.equal(typeof mode.assertLocalRoomHandoff,'function');
 const expected={roomId:'owned-room',userId:7,joinOperationId:'owned-join',entryMinor:1000};
 const participation={id:'owned-participation',room_id:expected.roomId,user_id:7,status:'waiting',ready:true,connected_once:true,join_operation_id:expected.joinOperationId,leave_operation_id:null};
 const wallet={user_id:7,reserved_minor:1000};
 assert.doesNotThrow(()=>mode.assertLocalRoomHandoff(participation,wallet,expected));
 for(const change of ['left','unready','never_connected','other_room','other_user','replaced_join','released','missing']){
  const p=structuredClone(participation);
  if(change==='left')p.status='left';
  if(change==='unready')p.ready=false;
  if(change==='never_connected')p.connected_once=false;
  if(change==='other_room')p.room_id='other';
  if(change==='other_user')p.user_id=8;
  if(change==='replaced_join')p.join_operation_id='other';
  if(change==='released')p.leave_operation_id='released';
  assert.throws(()=>mode.assertLocalRoomHandoff(change==='missing'?null:p,wallet,expected),/ordinary_handoff_not_preserved/);
 }
 assert.throws(()=>mode.assertLocalRoomHandoff(participation,{...wallet,reserved_minor:0},expected),/ordinary_handoff_not_preserved/);
 assert.throws(()=>mode.assertLocalRoomHandoff(participation,{...wallet,user_id:8},expected),/ordinary_handoff_not_preserved/);
});

test('replacement handoff uses the public Ready action before bounded reservation readback',async()=>{
 const expected={roomId:'owned-room',userId:7,joinOperationId:'owned-join',entryMinor:1000},events=[];
 const participation={id:'owned-participation',room_id:expected.roomId,user_id:7,status:'waiting',ready:true,connected_once:true,join_operation_id:expected.joinOperationId,leave_operation_id:null};
 const page={locator(selector){assert.equal(selector,'#room-ready');return {async click(){events.push('ready');}};}};
 await mode.completeLocalRoomHandoff(page,async()=>{events.push('readback');assert.deepEqual(events,['ready','readback']);return {participation,wallet:{user_id:7,reserved_minor:1000}};},expected);
 assert.deepEqual(events,['ready','readback']);
 await assert.rejects(()=>mode.completeLocalRoomHandoff(page,async()=>({participation:{...participation,status:'left'},wallet:{user_id:7,reserved_minor:0}}),expected),/ordinary_handoff_not_preserved/);
 const failure=new Error('ordinary_ready_failed');let read=false;
 await assert.rejects(()=>mode.completeLocalRoomHandoff({locator(){return {async click(){throw failure;}};}},async()=>{read=true;},expected),error=>error===failure);
 assert.equal(read,false);
});
