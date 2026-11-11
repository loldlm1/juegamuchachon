import {createHash} from 'node:crypto'

// Test-only retention: never infer byte equivalence from URL/cache metadata.
export const createResourceCapture=snapshotDocument=>{
 const entries=[],requestDocuments=new WeakMap()
 return {
  entries,
  onRequest(request){
   const document=snapshotDocument()
   requestDocuments.set(request,Object.freeze(document?{...document}:{unknown:true}))
  },
  onResponse(request,identity,readBody){
   const entry={...identity,document:requestDocuments.get(request)||{unknown:true}}
   entries.push(entry)
   if(identity.status===304){entry.nonByteBinding='not-modified';return}
   if(identity.status<200||identity.status>=300){entry.nonByteBinding='unsuccessful-response';return}
   if(!(identity.kind==='js'?/^(application|text)\/(x-)?(java|ecma)script$/.test(identity.mime):identity.mime==='text/css')){
    entry.nonByteBinding='unexpected-mime';return
   }
   try{
    // Start each actual body read immediately, while its response is available.
    entry.pending=readBody().then(bytes=>{
     if(bytes.length)entry.bytes=bytes
     else entry.nonByteBinding='empty-body'
    },()=>{entry.nonByteBinding='body-unavailable'})
   }catch{entry.nonByteBinding='body-unavailable'}
  }
 }
}

// Called only at the final artifact point, after per-response retention.
export const retainedResourceBodies=entries=>{
 const bodies=new Map()
 const observations=entries.map(entry=>{
  const {pending,bytes,...receipt}=entry
  if(bytes){
   receipt.sha256=createHash('sha256').update(bytes).digest('hex')
   receipt.byteLength=bytes.length
   if(!bodies.has(receipt.sha256))bodies.set(receipt.sha256,{sha256:receipt.sha256,bytes,kind:receipt.kind})
  }else receipt.nonByteBinding||='body-incomplete'
  return receipt
 })
 return {observations,bodies:[...bodies.values()]}
}
