import {execFile} from 'node:child_process';
import {readFileSync,lstatSync} from 'node:fs';
const code=readFileSync(new URL('./remote.py',import.meta.url)).toString('base64');
const remote=`python3 -c 'import base64;exec(base64.b64decode("${code}"))'`;
export function privateJSON(path){const s=lstatSync(path);if(!s.isFile()||(s.mode&0o077)!==0||s.size>65536)throw new Error('private_input_required');return JSON.parse(readFileSync(path,'utf8'));}
export class StagingClient {
  constructor({manifest,identityFile}={}){this.identity=[];if(identityFile){const s=lstatSync(identityFile);if(!s.isFile()||(s.mode&0o077)!==0)throw new Error('private_identity_required');this.identity=['-i',identityFile,'-o','IdentitiesOnly=yes'];}this.expected=manifest?Object.fromEntries(['docker_image_id','source_revision','image_config_digest','schema_sha256'].map(k=>[k,manifest[k]])):null;}
  async request(value){
    if(process.env.ACCEPTANCE_TARGET_WINDOW!=='1')throw new Error('serialized_target_handoff_required');
    if(!this.expected)throw new Error('explicit_expected_artifact_required');
    value={...value,expected:this.expected};
    if(Buffer.byteLength(JSON.stringify(value))>65536)throw new Error('private_input_bound');
    try{
      // Input is sent separately from argv by a short-lived SSH child. execFile
      // has no stdin option, so write only the bounded private JSON to its pipe.
      const child=execFile('ssh',[...this.identity,'-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ForwardAgent=no','root@82.39.186.45',remote],{encoding:'utf8',timeout:950000,maxBuffer:262144});
      const result=new Promise((resolve,reject)=>{let out='';child.stdout.on('data',b=>{out+=b;if(out.length>262144)child.kill();});child.on('error',reject);child.on('close',code=>code===0?resolve(out):reject(new Error('remote_action_failed')));});
      child.stdin.on('error',()=>{});
      child.stdin.end(JSON.stringify(value));const parsed=JSON.parse(await result);if(parsed.ok!==true&&value.action!=='manifest')throw new Error('remote_action_failed');return parsed;
    }catch{throw new Error('scoped_staging_action_failed');}
  }
  operator=(command,run_id,scope='source')=>this.request({action:'operator',command,run_id,scope});
  manifest=(run_id,scope='source',cohort='verification')=>this.request({action:'manifest',run_id,scope,cohort});
  ownership=(run_id,value,scope='source')=>this.request({action:'ownership',run_id,value,scope});
  crash=(run_id,match_id,allowed_runs)=>this.request({action:'crash',run_id,match_id,allowed_runs});
  release=command=>this.request({action:'release',command});
  backup=()=>this.request({action:'backup'});
  backupEvidence=()=>this.request({action:'backup_evidence'});
  restore=command=>this.request({action:'restore',command});
  removeCloneStorage=()=>this.request({action:'clone_cleanup_storage'});
  http=(path,cookie='',body)=>this.request({action:'private_http',path,cookie,...body?{body}:{}});
}
export function parseHTTP(raw,previous=''){
  const split=raw.indexOf('\r\n\r\n');if(split<0)throw new Error('private_http_shape');
  const lines=raw.slice(0,split).split('\r\n'),status=Number(lines[0].split(' ')[1]),cookies=new Map(previous.split('; ').filter(Boolean).map(s=>s.split(/=(.*)/s).slice(0,2)));
  let location=null;
  for(const line of lines.slice(1)){if(/^set-cookie:/i.test(line)){const first=line.slice(line.indexOf(':')+1).trim().split(';')[0];const at=first.indexOf('=');cookies.set(first.slice(0,at),first.slice(at+1));}if(/^location:/i.test(line))location=line.slice(line.indexOf(':')+1).trim();}
  return {status,location,cookie:[...cookies].map(([k,v])=>`${k}=${v}`).join('; '),body:raw.slice(split+4)};
}
