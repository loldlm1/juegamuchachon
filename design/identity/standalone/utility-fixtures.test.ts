import {test} from 'node:test'
import assert from 'node:assert/strict'
import {formatChapitas,validateAccess,financialExample,createLocalResponseScope,readFinancialFixture} from './utility-fixtures.ts'
test('exact cents and independent coherent financial examples retain loss and zero semantics',()=>{
 assert.equal(formatChapitas(8999999989999n),'89.999.999.899,99')
 assert.equal(formatChapitas(-1667n),'−16,67');assert.equal(formatChapitas(0n),'0,00');assert.equal(formatChapitas(10000n),'100,00')
 for(const fixture of ['confirmed','long'] as const){const v=financialExample(fixture)!;assert.equal(v.initial-v.entry+v.prize-v.reserved,v.available);assert.equal(v.prize-v.entry,v.net)}
 assert.equal(financialExample('unknown'),null);assert.equal(financialExample('zero')!.available,0n)
 assert.equal(readFinancialFixture('untrusted'),'confirmed')
 for(const f of ['confirmed','unknown','zero','long'] as const)assert.equal(readFinancialFixture(f),f)
})
test('login uses UTF-8 identifier byte boundary and only requires legacy login password',()=>{
 assert.deepEqual(validateAccess('','',false),{identifier:true,password:true})
 assert.deepEqual(validateAccess('é'.repeat(80),'x',false),{identifier:false,password:false})
 assert.equal(validateAccess('é'.repeat(81),'x',false).identifier,true)
 assert.equal(validateAccess('   ','',true).identifier,true)
 assert.deepEqual(validateAccess('a'.repeat(160),'',true),{identifier:false,password:false})
 assert.equal(validateAccess('a'.repeat(161),'x',false).identifier,true)
})
test('a disposed local response cannot update a replacement route or candidate',async()=>{
 let resolve!:()=>void,applied=0
 const response=new Promise<void>(r=>{resolve=r}),scope=createLocalResponseScope()
 const pending=scope.run(response,()=>{applied++});scope.dispose();scope.dispose();resolve();await pending
 assert.equal(applied,0)
 const fresh=createLocalResponseScope();await fresh.run(Promise.resolve(),()=>{applied++});assert.equal(applied,1)
})
