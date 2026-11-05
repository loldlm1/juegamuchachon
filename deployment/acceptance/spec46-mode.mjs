import {createHash} from 'node:crypto';

export function localSnakeRehearsalArguments(args){
 const adminForward=args[0]==='--spec46-admin-forward',steeringForward=args[0]==='--spec46-steering-forward',roomHandoffForward=args[0]==='--spec61-room-handoff-forward',gameTransportForward=args[0]==='--spec63-game-transport-forward';
 const paths=adminForward||steeringForward||roomHandoffForward||gameTransportForward?args.slice(1):args;
 if(paths.length!==2||paths.some(path=>typeof path!=='string'||!path||path.startsWith('--')))throw new Error('explicit_local_rehearsal_arguments_required');
 return {manifestPath:paths[0],output:paths[1],adminForward,steeringForward,roomHandoffForward,gameTransportForward,versions:steeringForward||roomHandoffForward||gameTransportForward?29:adminForward?28:27,
  predecessorRevision:gameTransportForward?'a3c3afc0d47c325880185205b33cde8fa239c73b':roomHandoffForward?'902b5e03727bb0234175dc70b6aa96349161af81':steeringForward?'7a9642fd0caa9e2b5b0253f0f916e2641621b55a':'59023d521c9e7320362565dcd49b3bac8c5878c5',
  schemaSha256:steeringForward||roomHandoffForward||gameTransportForward?'95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e':adminForward?'448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1':'6cf2b755ecbc72655569fbe47be6732c1db2eae6a03510293fbe3412c12a2a0d'};
}

export function assertLocalSnakeSchema(manifest,selection){
 const migrations=manifest?.schema_migrations;
 if(!migrations||typeof migrations!=='object'||Array.isArray(migrations)||Object.keys(migrations).length!==selection.versions||manifest.schema_sha256!==selection.schemaSha256)throw new Error('exact_transition_images');
 const canonical=Object.fromEntries(Object.entries(migrations).sort(([left],[right])=>left.localeCompare(right)));
 if(createHash('sha256').update(JSON.stringify(canonical)).digest('hex')!==selection.schemaSha256)throw new Error('exact_transition_images');
 if(selection.roomHandoffForward||selection.gameTransportForward){
  const current=selection.gameTransportForward?gameTransportPredecessor:roomHandoffPredecessor;
  if(!/^[a-f0-9]{40}$/.test(manifest.source_revision)||manifest.source_revision===current.source_revision||manifest.image_reference!=='juegamuchachon/staging:'+manifest.source_revision||
   !/^sha256:[a-f0-9]{64}$/.test(manifest.docker_image_id)||manifest.docker_image_id===current.docker_image_id||manifest.buildkit_export_digest!==manifest.docker_image_id||
   !/^sha256:[a-f0-9]{64}$/.test(manifest.image_config_digest)||manifest.image_config_digest===current.image_config_digest||
   !/^[a-f0-9]{64}$/.test(manifest.archive_sha256)||!Number.isSafeInteger(manifest.archive_bytes)||manifest.archive_bytes<1||manifest.archive_bytes>128*1024*1024)throw new Error('exact_transition_images');
 }
}

const roomHandoffPredecessor={source_revision:'902b5e03727bb0234175dc70b6aa96349161af81',docker_image_id:'sha256:4f0be6277e4f906f8188ffb09d0eb371fd75911b2ff710995d12f311ad0c7705',image_config_digest:'sha256:2eea6ff7eb6d6169a9858ef436b7f17a44e4da28a527f5f967f70c0f97d87f89',schema_sha256:'95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e',archive_sha256:'dbe238f445071f8d3647e2b3ab43fb6cd7fe967613f378029d8332d87e8ae17a',archive_bytes:47180175};

const gameTransportPredecessor={source_revision:'a3c3afc0d47c325880185205b33cde8fa239c73b',docker_image_id:'sha256:cbea88775163d70e515eede0393be53d678f756ab9f2b39681dbb0f263c8e534',image_config_digest:'sha256:8c4416f4a4605dbe1c38d6fa20129abf4dab5b05e59cde9e900013f629f0b0b3',schema_sha256:'95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e',archive_sha256:'c15730d375b43cedffe7e8f42749e889fb8b1b27592aef6d62e6f433d09bd43b',archive_bytes:47179651};

// Public immutable artifact evidence, never an operator credential source.
export function assertCurrentSnakePredecessor(manifest,selection={}){
 const expected=selection.gameTransportForward?gameTransportPredecessor:selection.roomHandoffForward?roomHandoffPredecessor:{source_revision:'7a9642fd0caa9e2b5b0253f0f916e2641621b55a',docker_image_id:'sha256:c954eb1b860194b36aa81c00194b1f7e4cedf3b23eef15ccca73d46e231c5ec1',image_config_digest:'sha256:1fa5611e0aec404b1557ca246f045761b4b397bac9d398b163479e7a948d0471',schema_sha256:'448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1',archive_sha256:'d828444a6cce43a756db8ca7b5d350d184c411b30d9c61de32e4eb23fae175e4',archive_bytes:47121284};
 if(!manifest||Object.entries(expected).some(([key,value])=>manifest[key]!==value))throw new Error('exact_current_predecessor');
}

export function localSnakePreservationImages(selection,{contact,steering,handoff}){
 assertCurrentSnakePredecessor(contact);
 if(selection.gameTransportForward){
  assertCurrentSnakePredecessor(steering,{roomHandoffForward:true});
  assertCurrentSnakePredecessor(handoff,selection);
  return {contact,preparation:steering,current:handoff};
 }
 if(selection.roomHandoffForward){
  assertCurrentSnakePredecessor(steering,selection);
  return {contact,preparation:steering,current:steering};
 }
 return {contact,current:contact};
}

export function assertLocalSnakeImage(manifest,image){
 const config=image?.Config,labels=config?.Labels,environment=config?.Env;
 if(image?.Id!==manifest.docker_image_id||image?.Descriptor?.digest!==manifest.docker_image_id||config?.User!=='10002:10002'||
  labels?.['org.opencontainers.image.source']!=='https://github.com/loldlm1/juegamuchachon'||labels?.['org.opencontainers.image.revision']!==manifest.source_revision||labels?.['io.juegamuchachon.release-scope']!=='staging'||
  !Array.isArray(environment)||environment.filter(value=>value==='SOURCE_REVISION='+manifest.source_revision).length!==1||environment.filter(value=>value==='RELEASE_DISTRIBUTION=none').length!==1)throw new Error('exact_loaded_transition_image');
}

export function assertLocalRoomHandoff(participation,wallet,{roomId,userId,joinOperationId,entryMinor}){
 if(!participation||typeof participation.id!=='string'||!participation.id||participation.room_id!==roomId||participation.user_id!==userId||
  participation.status!=='waiting'||participation.ready!==true||participation.connected_once!==true||participation.join_operation_id!==joinOperationId||participation.leave_operation_id!==null||
  !wallet||wallet.user_id!==userId||wallet.reserved_minor!==entryMinor)throw new Error('ordinary_handoff_not_preserved');
}

export function localRoomHandoffRequired(selection,currentRevision,targetRevision,index){
 return Boolean((selection.roomHandoffForward||selection.gameTransportForward)&&currentRevision===targetRevision&&index===0);
}

export async function completeLocalRoomHandoff(page,readback,expected){
 await page.locator('#room-ready').click();
 const {participation,wallet}=await readback();
 assertLocalRoomHandoff(participation,wallet,expected);
}
