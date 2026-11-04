import test from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync,lstatSync,mkdtempSync,mkdirSync,readFileSync,readlinkSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {writePrivateDiagnostic} from '../../deployment/acceptance/private-diagnostic.mjs';
import {runSnakeAttachments} from '../../deployment/acceptance/snake-workload.mjs';

function fixture(t){
 const directory=mkdtempSync(join(tmpdir(),'jm-private-diagnostic-'));chmodSync(directory,0o700);
 t.after(()=>rmSync(directory,{recursive:true,force:true}));return directory;
}
const detail={index:3,stage:'wallet_navigation',error_name:'Error',message:'synthetic private failure',stack:'synthetic stack'};

test('new diagnostic evidence has exact 0600 permissions, even under a restrictive umask',t=>{
 const directory=fixture(t),path=join(directory,'failure.json'),previous=process.umask(0o777);
 try{writePrivateDiagnostic(path,detail);}finally{process.umask(previous);}
 assert.equal(lstatSync(path).mode&0o777,0o600);assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),detail);
});

test('occupied regular evidence is refused without changing its bytes, mode or inode',t=>{
 const directory=fixture(t),path=join(directory,'failure.json');writeFileSync(path,'original evidence',{mode:0o644});
 const before=lstatSync(path);
 assert.throws(()=>writePrivateDiagnostic(path,detail),{code:'EEXIST'});
 const after=lstatSync(path);assert.equal(readFileSync(path,'utf8'),'original evidence');
 assert.equal(after.mode,before.mode);assert.equal(after.ino,before.ino);
});

test('an occupied symlink and its target are unchanged when diagnostic storage is refused',t=>{
 const directory=fixture(t),target=join(directory,'original.json'),path=join(directory,'failure.json');
 writeFileSync(target,'original target',{mode:0o644});symlinkSync(target,path);const before=lstatSync(target);
 assert.throws(()=>writePrivateDiagnostic(path,detail),{code:'EEXIST'});
 assert.ok(lstatSync(path).isSymbolicLink());assert.equal(readlinkSync(path),target);assert.equal(readFileSync(target,'utf8'),'original target');
 const after=lstatSync(target);assert.equal(after.mode,before.mode);assert.equal(after.ino,before.ino);
});

for(const mode of [0o755,0o750,0o770])test(`parent permissions ${mode.toString(8)} are refused without writing diagnostic evidence`,t=>{
 const directory=fixture(t),parent=join(directory,'shared');mkdirSync(parent);chmodSync(parent,mode);const path=join(parent,'failure.json');
 assert.throws(()=>writePrivateDiagnostic(path,detail),/private_diagnostic_directory_required/);
 assert.throws(()=>lstatSync(path),{code:'ENOENT'});assert.equal(lstatSync(parent).mode&0o777,mode);
});

test('a symlink parent is refused even when its target is a private directory',t=>{
 const directory=fixture(t),parent=join(directory,'linked');symlinkSync(directory,parent);const path=join(parent,'failure.json');
 assert.throws(()=>writePrivateDiagnostic(path,detail),/private_diagnostic_directory_required/);
 assert.throws(()=>lstatSync(join(directory,'failure.json')),{code:'ENOENT'});assert.equal(readlinkSync(parent),directory);
});

test('a missing parent is refused without creating a directory',t=>{
 const directory=fixture(t),parent=join(directory,'missing');
 assert.throws(()=>writePrivateDiagnostic(join(parent,'failure.json'),detail),{code:'ENOENT'});
 assert.throws(()=>lstatSync(parent),{code:'ENOENT'});
});

test('real diagnostic storage refusal preserves the original attachment rejection',async t=>{
 const directory=fixture(t),path=join(directory,'failure.json'),original=new Error('original attachment failure');
 writeFileSync(path,'earlier evidence',{mode:0o644});chmodSync(path,0o644);
 await assert.rejects(runSnakeAttachments([0],async(page,index,stage)=>{stage('csrf_read');throw original;},failure=>writePrivateDiagnostic(path,failure.private)),error=>error===original);
 assert.equal(readFileSync(path,'utf8'),'earlier evidence');assert.equal(lstatSync(path).mode&0o777,0o644);
});
