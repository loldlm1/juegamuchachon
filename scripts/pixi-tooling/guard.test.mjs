import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, chmod, rm, copyFile, symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {validateTarget, validateLease, ownedProcess, ownedListener, privateDirectory, reviewedSource, bounded, READ_TOOLS, source} from './guard.mjs';

test('only exact local practice or isolated tooling targets are permitted', () => {
  for (const url of ['http://127.0.0.1:4130/practica/rebulu','http://127.0.0.1:4130/practica/que-bolas','http://127.0.0.1:4130/__pixi_tooling__/']) assert.equal(validateTarget(url),url);
  for (const url of ['https://example.com/practica/rebulu','http://localhost:4130/practica/rebulu','http://127.0.0.1.evil:4130/practica/rebulu','http://user@127.0.0.1:4130/practica/rebulu','http://127.0.0.1:4130/juegos/rebulu','http://127.0.0.1:4130/practica/rebulu?x=1','http://127.0.0.1:4130/practica/rebulu#x']) assert.throws(()=>validateTarget(url));
});

test('lease binds a fresh private owned process/profile and exact single target', async () => {
 const dir=await mkdtemp(join(tmpdir(),'pixi-guard-')); await chmod(dir,0o700);
 const profile=join(dir,'profile');await mkdir(profile,{mode:0o700});
 const now=Date.now();const lease={pid:123,profile,url:'http://127.0.0.1:4130/practica/rebulu',port:9418,start:'321',expires:now+10000};
 const processInfo={uid:process.getuid(),start:'321',args:['chrome',`--user-data-dir=${profile}`,'--remote-debugging-address=127.0.0.1','--remote-debugging-port=9418']};
 const targets=[{id:'owned',type:'page',url:lease.url,webSocketDebuggerUrl:'ws://127.0.0.1:9418/devtools/page/owned'}];
 const options={now,processInfo,targets,listenerOwned:true};
 try {
  assert.equal((await validateLease(lease,options)).id,'owned');
  for(const patch of [{expires:now-1},{expires:now+600001},{port:9222},{pid:0},{start:'wrong'},{url:'https://evil.invalid/'}]) await assert.rejects(validateLease({...lease,...patch},options));
  for(const processPatch of [{uid:process.getuid()+1},{start:'different'},{args:['chrome']},{args:[...processInfo.args,'--remote-debugging-address=0.0.0.0']}]) await assert.rejects(validateLease(lease,{...options,processInfo:{...processInfo,...processPatch}}));
  for(const pages of [[],[...targets,{...targets[0],id:'other'}],[{...targets[0],url:lease.url+'/extra'}],[{...targets[0],webSocketDebuggerUrl:'ws://evil.invalid/devtools/page/owned'}]]) await assert.rejects(validateLease(lease,{...options,targets:pages}));
  await assert.rejects(validateLease(lease,{...options,listenerOwned:false}));
  await chmod(profile,0o755);await assert.rejects(validateLease(lease,options));
 } finally {await rm(dir,{recursive:true,force:true});}
});

test('private state refuses symlinks, public directories and Git checkouts', async () => {
 const dir=await mkdtemp(join(tmpdir(),'pixi-private-'));await chmod(dir,0o700);
 try {await privateDirectory(dir);await mkdir(join(dir,'.git'));await assert.rejects(privateDirectory(dir));await rm(join(dir,'.git'),{recursive:true});await chmod(dir,0o755);await assert.rejects(privateDirectory(dir));}finally{await rm(dir,{recursive:true,force:true});}
});

test('process identity is read from the actual owned Linux process', async () => {
 const info=await ownedProcess(process.pid);assert.equal(info.uid,process.getuid());assert.ok(info.args.includes(process.execPath));assert.ok(info.start);await assert.rejects(ownedProcess(999999999));
});

test('MCP proxy surface has no evaluator, input, ticker or scene mutation', () => {
 for(const name of ['eval','send_key','control_ticker','set_ticker_speed','set_node_property','get_screenshot']) assert.equal(READ_TOOLS.includes(name),false);
 assert.ok(READ_TOOLS.includes('get_node'));
});

test('diagnostics complete or fail within their bound', async () => {
 assert.equal(await bounded(Promise.resolve(4),50),4);
 await assert.rejects(bounded(new Promise(()=>{}),5),/timed out/);
});

test('unreviewed source or lock changes cannot launch',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pixi-source-'));try{await assert.rejects(reviewedSource(dir));}finally{await rm(dir,{recursive:true,force:true});}
});

test('the reviewed pin builds reproducibly and altered generated bridge code is rejected',async()=>{
 await reviewedSource();
 const dir=await mkdtemp(join(tmpdir(),'pixi-pin-'));
 try {
  execFileSync('git',['clone','--quiet','--no-hardlinks',source,dir]);
  await mkdir(join(dir,'dist'));
  for(const file of ['index.js','agent.js','bridge.js'])await copyFile(join(source,'dist',file),join(dir,'dist',file));
  await reviewedSource(dir);
  await writeFile(join(dir,'dist/bridge.js'),'malicious or stale generated code');
  await assert.rejects(reviewedSource(dir));
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('private directories reject symlinks',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pixi-link-'));await chmod(dir,0o700);const alias=dir+'-alias';
 try{await symlink(dir,alias);await assert.rejects(privateDirectory(alias));}finally{await rm(alias,{force:true});await rm(dir,{recursive:true,force:true});}
});

test('loopback listeners must belong to the recorded process, wildcard binds fail',async()=>{
 for(const host of ['127.0.0.1','0.0.0.0']){
  const server=createServer();await new Promise(r=>server.listen(0,host,r));
  try{
   const result=ownedListener(process.pid,server.address().port);
   if(host==='127.0.0.1')assert.equal(await result,true);else await assert.rejects(result);
  }finally{await new Promise(r=>server.close(r));}
 }
});
