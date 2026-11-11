import assert from 'node:assert/strict';
import {readFile, lstat, realpath, readdir, readlink} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {homedir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const exec=promisify(execFile);
export const REVISION='b85340fd652788a9d4b98e6b10e3e5a9f7e228ec';
export const LOCK='3d6d6fdb7bfe2181be395017124ea25e4d91540dd9daa0da4bfdd277b507eee6';
export const READ_TOOLS=['check_connection','get_app_info','get_ticker','count_nodes','get_scene_tree','get_node','find_nodes'];
export const state=join(process.env.XDG_STATE_HOME || join(homedir(),'.local/state'),'juegamuchachon/pixi');
export const source=join(process.env.XDG_DATA_HOME || join(homedir(),'.local/share'),'juegamuchachon/pixi-mcp',REVISION);

export function validateTarget(value) {
 const u=new URL(value);
 assert.equal(u.protocol,'http:');assert.equal(u.hostname,'127.0.0.1');assert.ok(u.port);
 assert.equal(u.username+u.password+u.search+u.hash,'');
 assert.ok(['/practica/rebulu','/practica/que-bolas','/__pixi_tooling__/'].includes(u.pathname),'only local practice/tooling fixtures may be inspected');
 assert.equal(u.href,value,'use the exact canonical URL');return value;
}

export async function privateDirectory(path) {
 assert.equal(await realpath(path),resolve(path),'private directory must not contain symlinks');
 const s=await lstat(path);assert.ok(s.isDirectory());assert.equal(s.uid,process.getuid());assert.equal(s.mode&0o777,0o700);
 for(let p=resolve(path);;p=dirname(p)) {
  const git=await lstat(join(p,'.git')).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  assert.equal(git,null,'private state must be outside Git');if(p===dirname(p))break;
 }
}

export async function ownedProcess(pid) {
 assert.ok(Number.isInteger(pid)&&pid>0);
 const dir=`/proc/${pid}`;const s=await lstat(dir);
 const stat=await readFile(join(dir,'stat'),'utf8');
 return {uid:s.uid,start:stat.slice(stat.lastIndexOf(')')+2).split(' ')[19],args:(await readFile(join(dir,'cmdline'),'utf8')).split('\0').filter(Boolean)};
}

export async function ownedListener(pid,port) {
 const entries=(await readFile(`/proc/${pid}/net/tcp`,'utf8')).trim().split('\n').slice(1).map(line=>line.trim().split(/\s+/));
 const listening=entries.filter(fields=>fields[3]==='0A'&&parseInt(fields[1].split(':')[1],16)===port);
 assert.equal(listening.length,1,'expected one IPv4 debugging listener');
 assert.equal(listening[0][1].split(':')[0],'0100007F','debugging listener must bind literal loopback');
 const sockets=await Promise.all((await readdir(`/proc/${pid}/fd`)).map(fd=>readlink(`/proc/${pid}/fd/${fd}`).catch(()=>'')));
 return sockets.includes(`socket:[${listening[0][9]}]`);
}

export async function validateLease(lease,{now=Date.now(),processInfo,targets,listenerOwned}={}) {
 validateTarget(lease.url);assert.equal(lease.port,9418);assert.ok(Number.isInteger(lease.pid)&&lease.pid>0);
 assert.ok(lease.expires>now&&lease.expires<=now+600000,'inspection lease expired or exceeds ten minutes');
 await privateDirectory(lease.profile);
 const info=processInfo || await ownedProcess(lease.pid);
 assert.equal(info.uid,process.getuid());assert.equal(info.start,lease.start,'browser PID was reused');
 for(const prefix of ['--user-data-dir=','--remote-debugging-address=','--remote-debugging-port=']) assert.equal(info.args.filter(a=>a.startsWith(prefix)).length,1);
 for(const flag of [`--user-data-dir=${lease.profile}`,'--remote-debugging-address=127.0.0.1','--remote-debugging-port=9418']) assert.ok(info.args.includes(flag),'browser does not match the owned loopback profile');
 assert.ok(listenerOwned ?? await ownedListener(lease.pid,lease.port),'debugging listener is not owned by this browser');
 const pages=targets || await fetch('http://127.0.0.1:9418/json/list',{signal:AbortSignal.timeout(1000),redirect:'error'}).then(r=>{assert.ok(r.ok);return r.json();});
 const tabs=pages.filter(t=>t.type==='page');assert.equal(tabs.length,1,'exactly one owned page is required');
 const tab=tabs[0];assert.equal(tab.url,lease.url,'owned page navigated away');
 const ws=new URL(tab.webSocketDebuggerUrl);assert.equal(ws.protocol,'ws:');assert.equal(ws.host,'127.0.0.1:9418');
 return tab;
}

export async function readLease() {
 await privateDirectory(state);
 const file=join(state,'lease.json');const s=await lstat(file);
 assert.ok(s.isFile()&&!s.isSymbolicLink());assert.equal(s.uid,process.getuid());assert.equal(s.mode&0o777,0o600);
 const lease=JSON.parse(await readFile(file,'utf8'));await validateLease(lease);return lease;
}

export async function reviewedSource(path=source) {
 const run=async(...args)=>(await exec('git',['-C',path,...args],{timeout:5000,maxBuffer:100000})).stdout.trim();
 assert.equal(await run('rev-parse','HEAD'),REVISION);
 assert.equal(await run('status','--porcelain','--untracked-files=no'),'','reviewed source changed');
 assert.equal(createHash('sha256').update(await readFile(join(path,'package-lock.json'))).digest('hex'),LOCK);
 for(const [file,hash] of Object.entries({
  'agent.js':'ae0126241683f10acfab310e7eaf8e504258a4bc10a812874446f0f0600b7a73',
  'bridge.js':'1cd09f5ef7796f7badc60ed22d4b1547672e07ee4829dee206906622d3bfea5c',
  'index.js':'2ac41758765faa9c438b46846a2e05a1e5af491e50364e496bb5241c0d5fb092'
 })) assert.equal(createHash('sha256').update(await readFile(join(path,'dist',file))).digest('hex'),hash,'generated MCP code does not match the reviewed build');
 return path;
}

export async function bounded(work,ms=5000) {
 let timer;try{return await Promise.race([work,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Pixi diagnostic timed out; stop this inspection')),ms);})]);}finally{clearTimeout(timer);}
}
