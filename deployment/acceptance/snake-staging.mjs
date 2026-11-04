// OFF-HOST ONLY. This is preparation for a separately authorized target window;
// setting a variable is not an operational grant. No deploy/restart/promotion.
import {chromium} from '@playwright/test';
import {spawn,execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {StagingClient,privateJSON} from './client.mjs';
import {loginOwner} from './bootstrap.mjs';
import {captureReady,configureSnakeBaseline,runSnakeBaseline} from './snake-workload.mjs';
if(process.version!=='v24.16.0'||process.env.ACCEPTANCE_TARGET_WINDOW!=='1'||process.env.ACCEPTANCE_LOCAL_FIXTURE||process.env.SPEC46_LOCAL_REHEARSAL||process.env.BASE_URL||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw new Error('separate_trusted_staging_window_required');
const [artifactPath,accessPath,ownerStatePath,runId,output,identityFile]=process.argv.slice(2);
if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(runId||'')||!output)throw new Error('fixed_run_and_private_output_required');
const artifact=privateJSON(artifactPath),access=privateJSON(accessPath),state=privateJSON(ownerStatePath),client=new StagingClient({manifest:artifact,identityFile});
let browser,owner,captureResult,sampler,manifest,report={ok:false,run_id:runId,target_acceptance:'NOT PERFORMED'};
try{
 browser=await chromium.launch({headless:true,args:['--no-proxy-server']});
 const before=(await client.operator('metrics',runId)).metrics;
 if(before.run_id!==runId||before.revision!==artifact.source_revision||!before.active||before.matches.length!==0)throw new Error('fresh_identified_collector_required');
 owner=await loginOwner({browser,access,state});
 await configureSnakeBaseline(owner.page);
 await client.operator('snake_prepare',runId);await client.operator('snake_open',runId);manifest=await client.manifest(runId,'source','snake12');
 report=await runSnakeBaseline({browser,manifest,operator:client.operator,expectedPeer:{revision:artifact.source_revision},beginCapture:async()=>{
  const started=Date.now(),args=['deployment/benchmark/sampler.py','--seconds','360','--run-id',runId,'--output',output+'.host.jsonl'];if(identityFile)args.push('--identity-file',identityFile);
  sampler=spawn('python3',args,{stdio:['ignore','ignore','pipe']});sampler.stderr.on('data',()=>{});captureResult=new Promise(resolve=>{sampler.on('error',()=>resolve(false));sampler.on('close',c=>resolve(c===0));});
  for(let i=0;i<200;i++){try{if(captureReady(readFileSync(output+'.host.jsonl','utf8'),runId,artifact.source_revision,artifact.docker_image_id))return {ready:true,remaining_seconds:360-(Date.now()-started)/1000};}catch{}if(sampler.exitCode!==null)break;await delay(100);}throw new Error('host_capture_not_ready');
 },reportProgress:value=>console.log(JSON.stringify(value))});
 report.artifact=Object.fromEntries(['source_revision','docker_image_id','image_config_digest','schema_sha256','archive_sha256'].map(k=>[k,artifact[k]]));
 if(captureResult&&!await captureResult){report.ok=false;report.error='host_capture_failed';}
 // Only ordinary terminal cleanup. On failure retain scoped actors/ownership
 // and all private evidence for normal finite completion/recovery.
 if(report.ok){
  writeFileSync(output+'.driver.json',JSON.stringify(report),{mode:0o600,flag:'wx'});
  execFileSync('python3',['deployment/benchmark/analyze.py',output+'.driver.json',output+'.host.jsonl',output+'.analysis.json'],{stdio:['ignore','pipe','pipe'],timeout:30000,maxBuffer:65536});report.numeric_analysis='VERIFIED';
 }
 if(report.ok)report.cleanup=await client.operator('snake_cleanup',runId);
 report.target_acceptance=report.ok?'VERIFIED':'FAILED';
}catch(error){report.ok=false;report.error=/^[a-z_]+$/.test(error.message||'')?error.message:'scoped_staging_baseline_failed';report.target_acceptance='FAILED';}
finally{
 if(manifest&&!report.ok)writeFileSync(output+'.ownership.json',JSON.stringify(manifest),{mode:0o600,flag:'wx'});
 writeFileSync(ownerStatePath,JSON.stringify(state),{mode:0o600});await owner?.context.close();await browser?.close();
 writeFileSync(output,JSON.stringify(report,null,2)+'\n',{mode:0o600,flag:'wx'});console.log(JSON.stringify({ok:report.ok,report:output,error:report.error}));if(!report.ok)process.exitCode=1;
}
