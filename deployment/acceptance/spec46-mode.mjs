import {createHash} from 'node:crypto';

export function localSnakeRehearsalArguments(args){
 const adminForward=args[0]==='--spec46-admin-forward';
 const paths=adminForward?args.slice(1):args;
 if(paths.length!==2||paths.some(path=>typeof path!=='string'||!path||path.startsWith('--')))throw new Error('explicit_local_rehearsal_arguments_required');
 return {manifestPath:paths[0],output:paths[1],adminForward,versions:adminForward?28:27,
  schemaSha256:adminForward?'448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1':'6cf2b755ecbc72655569fbe47be6732c1db2eae6a03510293fbe3412c12a2a0d'};
}

export function assertLocalSnakeSchema(manifest,selection){
 const migrations=manifest?.schema_migrations;
 if(!migrations||typeof migrations!=='object'||Array.isArray(migrations)||Object.keys(migrations).length!==selection.versions||manifest.schema_sha256!==selection.schemaSha256)throw new Error('exact_transition_images');
 const canonical=Object.fromEntries(Object.entries(migrations).sort(([left],[right])=>left.localeCompare(right)));
 if(createHash('sha256').update(JSON.stringify(canonical)).digest('hex')!==selection.schemaSha256)throw new Error('exact_transition_images');
}
