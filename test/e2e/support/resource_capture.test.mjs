import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createResourceCapture} from './resource_capture.mjs'

const identity={url:'http://127.0.0.1:4128/assets/js/app.js',kind:'js',status:200,mime:'text/javascript',cacheIdentity:{etag:null,lastModified:null}}
const complete=async capture=>{await Promise.all(capture.entries.map(entry=>entry.pending))}

test('same response metadata retains each actual body, including different bytes',async()=>{
 const capture=createResourceCapture(()=>({id:1})),first={},second={}
 let reads=0
 for(const [request,bytes] of [[first,'first bundle'],[second,'changed bundle']]){
  capture.onRequest(request)
  capture.onResponse(request,identity,async()=>{reads++;return Buffer.from(bytes)})
 }
 await complete(capture)
 assert.equal(reads,2)
 assert.deepEqual(capture.entries.map(entry=>entry.bytes.toString()),['first bundle','changed bundle'])
})

test('late response and asynchronous body keep the immutable request-start document',async()=>{
 let document={id:1,url:'/practica/rebulu'}
 const capture=createResourceCapture(()=>document),request={}
 capture.onRequest(request)
 document.id=99
 document={id:2,url:'/practica/que-bolas'}
 let release
 capture.onResponse(request,identity,()=>new Promise(resolve=>{release=resolve}))
 document={id:3,url:'/'}
 release(Buffer.from('old document body'))
 await complete(capture)
 assert.deepEqual(capture.entries[0].document,{id:1,url:'/practica/rebulu'})
})

test('missing request-start observation records an unknown document',async()=>{
 const capture=createResourceCapture(()=>({id:2}))
 capture.onResponse({},identity,async()=>Buffer.from('body'))
 await complete(capture)
 assert.deepEqual(capture.entries[0].document,{unknown:true})
})

test('304, empty and unavailable responses are explicit non-byte bindings',async()=>{
 const capture=createResourceCapture(()=>({id:1}))
 let notModifiedReads=0
 capture.onResponse({},{...identity,status:304},async()=>{notModifiedReads++;return Buffer.from('unproven cached body')})
 capture.onResponse({},identity,async()=>Buffer.alloc(0))
 capture.onResponse({},{...identity,url:identity.url+'?failed'},async()=>{throw Error('private error must not escape')})
 await complete(capture)
 assert.equal(notModifiedReads,0)
 assert.deepEqual(capture.entries.map(entry=>entry.nonByteBinding),['not-modified','empty-body','body-unavailable'])
 assert.ok(capture.entries.every(entry=>!entry.bytes))
})

test('byte-hash storage dedupes equal bytes while preserving every response observation',async()=>{
 const capture=createResourceCapture(()=>({id:1}))
 for(const body of ['same','changed','same'])capture.onResponse({},identity,async()=>Buffer.from(body))
 await complete(capture)
 const {retainedResourceBodies}=await import('./resource_capture.mjs')
 const retained=retainedResourceBodies(capture.entries)
 assert.equal(retained.observations.length,3)
 assert.equal(retained.bodies.length,2)
 assert.equal(retained.observations[0].sha256,retained.observations[2].sha256)
 assert.notEqual(retained.observations[0].sha256,retained.observations[1].sha256)
 assert.deepEqual(retained.bodies.map(body=>body.bytes.toString()),['same','changed'])
 assert.ok(retained.observations.every(entry=>!('bytes' in entry)&&!('pending' in entry)))
})

test('unknown start document, non-resource MIME, failed status and unfinished bodies stay explicit',async()=>{
 const capture=createResourceCapture(()=>null),request={}
 capture.onRequest(request)
 capture.onResponse(request,{...identity,mime:'text/html'},()=>{throw Error('HTML must not be retained')})
 capture.onResponse({},{...identity,status:500},()=>{throw Error('error body must not be retained')})
 capture.onResponse({},identity,()=>{throw Error('synchronous body failure')})
 capture.onResponse({},{...identity,kind:'css',mime:'text/css'},()=>new Promise(()=>{}))
 const {retainedResourceBodies}=await import('./resource_capture.mjs')
 const retained=retainedResourceBodies(capture.entries)
 assert.deepEqual(retained.observations.map(entry=>entry.nonByteBinding),['unexpected-mime','unsuccessful-response','body-unavailable','body-incomplete'])
 assert.deepEqual(retained.observations[0].document,{unknown:true})
 assert.equal(retained.bodies.length,0)
})

test('version-selected source game resources and player brand/fonts are captured with MIME guards',async()=>{
 const {runtimeResourceKind}=await import('./resource_capture.mjs')
 assert.equal(runtimeResourceKind('/games/rebulu/0.2.0/runtime/rebulu.js','script'),'js')
 assert.equal(runtimeResourceKind('/games/que-bolas/0.2.0/runtime/bolas.css','stylesheet'),'css')
 assert.equal(runtimeResourceKind('/games/que-bolas/0.2.0/assets/atlas.webp','image'),'asset')
 assert.equal(runtimeResourceKind('/fonts/montserrat.woff2','font'),'asset')
 assert.equal(runtimeResourceKind('/brand/wordmark.svg','image'),'asset')
 for(const path of ['/users/private','/games/que-bolas/latest/runtime/bolas.js','/games/foreign/0.2.0/file.js','/assets/../private'])assert.equal(runtimeResourceKind(path,'script'),null)
 const capture=createResourceCapture(()=>({id:1}))
 capture.onResponse({},{...identity,kind:'asset',mime:'image/webp'},async()=>Buffer.from('image bytes'))
 capture.onResponse({},{...identity,kind:'asset',mime:'text/html'},()=>{throw Error('private HTML must not be retained')})
 await complete(capture)
 assert.equal(capture.entries[0].bytes.toString(),'image bytes')
 assert.equal(capture.entries[1].nonByteBinding,'unexpected-mime')
})
