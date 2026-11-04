import {createHash} from 'node:crypto';

export function localSnakeRehearsalArguments(args){
 const adminForward=args[0]==='--spec46-admin-forward',steeringForward=args[0]==='--spec46-steering-forward';
 const paths=adminForward||steeringForward?args.slice(1):args;
 if(paths.length!==2||paths.some(path=>typeof path!=='string'||!path||path.startsWith('--')))throw new Error('explicit_local_rehearsal_arguments_required');
 return {manifestPath:paths[0],output:paths[1],adminForward,steeringForward,versions:steeringForward?29:adminForward?28:27,
  predecessorRevision:steeringForward?'7a9642fd0caa9e2b5b0253f0f916e2641621b55a':'59023d521c9e7320362565dcd49b3bac8c5878c5',
  schemaSha256:steeringForward?'95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e':adminForward?'448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1':'6cf2b755ecbc72655569fbe47be6732c1db2eae6a03510293fbe3412c12a2a0d'};
}

export function assertLocalSnakeSchema(manifest,selection){
 const migrations=manifest?.schema_migrations;
 if(!migrations||typeof migrations!=='object'||Array.isArray(migrations)||Object.keys(migrations).length!==selection.versions||manifest.schema_sha256!==selection.schemaSha256)throw new Error('exact_transition_images');
 const canonical=Object.fromEntries(Object.entries(migrations).sort(([left],[right])=>left.localeCompare(right)));
 if(createHash('sha256').update(JSON.stringify(canonical)).digest('hex')!==selection.schemaSha256)throw new Error('exact_transition_images');
}

// Public immutable artifact evidence, never an operator credential source.
export function assertCurrentSnakePredecessor(manifest){
 const expected={source_revision:'7a9642fd0caa9e2b5b0253f0f916e2641621b55a',docker_image_id:'sha256:c954eb1b860194b36aa81c00194b1f7e4cedf3b23eef15ccca73d46e231c5ec1',image_config_digest:'sha256:1fa5611e0aec404b1557ca246f045761b4b397bac9d398b163479e7a948d0471',schema_sha256:'448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1',archive_sha256:'d828444a6cce43a756db8ca7b5d350d184c411b30d9c61de32e4eb23fae175e4',archive_bytes:47121284};
 if(!manifest||Object.entries(expected).some(([key,value])=>manifest[key]!==value))throw new Error('exact_current_predecessor');
}
