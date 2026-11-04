// OFF-HOST ONLY. This is preparation for a separately authorized target window;
// setting a variable is not an operational grant. No deploy/restart/promotion.
import {chromium} from '@playwright/test';
import {spawn,execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {StagingClient,privateJSON} from './client.mjs';
import {captureReady,runSnakeBaseline} from './snake-workload.mjs';
import {ownerUITargetArguments,prepareOwnerUIBaseline} from './snake-target.mjs';
if(process.version!=='v24.16.0'||process.env.ACCEPTANCE_TARGET_WINDOW!=='1'||process.env.ACCEPTANCE_LOCAL_FIXTURE||process.env.SPEC46_LOCAL_REHEARSAL||process.env.BASE_URL||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw new Error('separate_trusted_staging_window_required');
const {artifactPath,runId,output,identityFile}=ownerUITargetArguments(process.argv.slice(2));
const artifact=privateJSON(artifactPath),client=new StagingClient({manifest:artifact,identityFile});
let browser,captureResult,sampler,manifest,report={ok:false,run_id:runId,target_acceptance:'NOT PERFORMED'};
try{
 browser=await chromium.launch({headless:true,args:['--no-proxy-server']});
 // The existing owner configures/opens the selected policy through their own
 // ordinary browser before this command. No owner password/MFA file is read.
 manifest=await prepareOwnerUIBaseline({client,artifact,runId,onOwnership:value=>{manifest=value;}});
 report=await runSnakeBaseline({browser,manifest,operator:client.operator,expectedPeer:{revision:artifact.source_revision},onPrivateFailure:value=>writeFileSync(output+'.failure.json',JSON.stringify(value,null,2)+'\n',{mode:0o600,flag:'wx'}),beginCapture:async()=>{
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
 await browser?.close();
 writeFileSync(output,JSON.stringify(report,null,2)+'\n',{mode:0o600,flag:'wx'});console.log(JSON.stringify({ok:report.ok,report:output,error:report.error}));if(!report.ok)process.exitCode=1;
}
