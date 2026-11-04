// Persistent operator material stays off-host in a current-user private file.
// Use withStagingAgent for the whole browser operation so TOTP periods serialize.
import {existsSync,lstatSync,readFileSync,openSync,closeSync,unlinkSync,realpathSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {expect} from '@playwright/test';
import {loginAdmin,savePrivate,waitConnected} from './bootstrap.mjs';

const origin='https://juegamuchachon-staging.duckdns.org';
export function credentialPath(environment=process.env){
  return join(environment.CODEX_HOME||join(homedir(),'.codex'),'credentials/juegamuchachon/staging-agent.json');
}
function privateDirectory(path){
  const parent=dirname(resolve(path)),stat=lstatSync(parent);
  if(!stat.isDirectory()||stat.isSymbolicLink()||stat.uid!==process.getuid()||(stat.mode&0o777)!==0o700||realpathSync(parent)!==parent)throw new Error('private_staging_agent_directory_required');
  for(let directory=parent;;directory=dirname(directory)){
    if(existsSync(join(directory,'.git')))throw new Error('private_staging_agent_directory_required');
    if(directory===dirname(directory))break;
  }
}
function validate(state){
  if(!state||state.schema!=='jm-staging-agent-v1'||state.environment!=='staging'||state.origin!==origin||state.email!=='staging-agent@juegamuchachon.invalid'||state.username!=='staging_agent'||state.emailVerificationSource!=='staging_agent'||!Number.isSafeInteger(state.id)||state.id<1||typeof state.password!=='string'||Buffer.byteLength(state.password)<12||Buffer.byteLength(state.password)>72||state.password.includes('\0')||!/^[A-Z2-7]{32}$/.test(state.secret)||!Number.isSafeInteger(state.lastStep)||state.lastStep<0||state.lastStep>Math.floor(Date.now()/30000)+1||!Array.isArray(state.recoveryCodes)||state.recoveryCodes.length>8||state.recoveryCodes.some(code=>typeof code!=='string'||!/^[A-Z2-7]{26}$/.test(code)))throw new Error('invalid_staging_agent_state');
  return state;
}
export function readStagingAgentState(path=credentialPath()){
  privateDirectory(path);
  const stat=lstatSync(path);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.uid!==process.getuid()||(stat.mode&0o777)!==0o600||stat.size<1||stat.size>32768)throw new Error('private_staging_agent_state_required');
  let state;try{state=JSON.parse(readFileSync(path,'utf8'));}catch{throw new Error('invalid_staging_agent_state');}
  return validate(state);
}
export function writeStagingAgentState(path,state){
  privateDirectory(path);validate(state);
  // Existing file, if any, must retain its ownership, provenance and permissions.
  try{readStagingAgentState(path);}catch(error){if(error.code!=='ENOENT')throw error;}
  savePrivate(path,state);
}
export async function withStagingAgentLock(path,operation){
  privateDirectory(path);let descriptor;
  try{descriptor=openSync(path+'.lock','wx',0o600);}catch{throw new Error('staging_agent_busy');}
  try{return await operation();}finally{closeSync(descriptor);unlinkSync(path+'.lock');}
}
export async function withStagingAgent({browser,statePath=credentialPath(),operation}){
  if(typeof operation!=='function')throw new Error('staging_agent_operation_required');
  return withStagingAgentLock(statePath,async()=>{
    const state=readStagingAgentState(statePath);let session;
    try{
      session=await loginAdmin({browser,access:{url:origin},admin:state});
      writeStagingAgentState(statePath,state);
      await session.page.goto('/admin/usuarios/'+state.id);await waitConnected(session.page);
      const detail=session.page.locator('#admin-user-detail');
      await expect(detail.locator('#user-verification')).toHaveText('Acceso técnico de staging');
      for(const [label,value] of [['Nombre de usuario',state.username],['ID de cuenta',String(state.id)],['Correo electrónico privado',state.email],['Rol','Administrador']]){
        await expect(detail.locator('dl').first().locator('div').filter({has:session.page.locator('dt',{hasText:label})}).locator('dd')).toHaveText(value);
      }
      return await operation(session);
    }finally{if(session)await session.context.close();}
  });
}
