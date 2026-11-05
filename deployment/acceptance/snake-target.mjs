// Private target handoff after ordinary owner UI setup. No owner credentials,
// promotion, deployment or alternate policy boundary. Existing platform policy
// remains authoritative before the scoped actor transaction and room admission.
export function ownerUITargetArguments(args){
 const [mode,artifactPath,runId,output,identityFile]=args;
 if(mode!=='--owner-ui'||args.length<4||args.length>5||!artifactPath||!output||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(runId||''))throw new Error('ordinary_owner_ui_setup_required');
 return {artifactPath,runId,output,identityFile};
}
export async function prepareOwnerUIBaseline({client,artifact,runId,onOwnership=()=>{}}){
 const before=(await client.operator('metrics',runId)).metrics;
 if(before.run_id!==runId||before.revision!==artifact.source_revision||!before.active||before.matches.length!==0)throw new Error('fresh_identified_collector_required');
 // snake_prepare checks the existing fixed policy before creating actors.
 // Keep the source manifest immediately, even if ordinary room opening fails.
 await client.operator('snake_prepare',runId);
 onOwnership(await client.manifest(runId,'source','snake12'));
 await client.operator('snake_open',runId);
 const manifest=await client.manifest(runId,'source','snake12');onOwnership(manifest);
 return manifest;
}
