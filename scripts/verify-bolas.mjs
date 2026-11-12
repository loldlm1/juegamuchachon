import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
const root=resolve(import.meta.dirname,'..'),vendor=join(root,'vendor/juegamuchachon_games')
const manifest=JSON.parse(await readFile(join(vendor,'ADOPTION.json'),'utf8')).bolas
const source=join(vendor,manifest.source_root)
const sha=async file=>createHash('sha256').update(await readFile(file)).digest('hex')
async function verify(base,entries){for(const [file,hash] of Object.entries(entries))assert.equal(await sha(join(base,file)),hash,`Pinned input/output changed: ${file}`)}
async function inventory(base,prefix=''){
 const result={}
 for(const entry of await readdir(join(base,prefix),{withFileTypes:true})){
  const file=join(prefix,entry.name)
  if(entry.isDirectory())Object.assign(result,await inventory(base,file))
  else if(entry.isFile())result[file]=await sha(join(base,file))
  else throw Error(`Unexpected link in runtime: ${file}`)
 }
 return result
}
await verify(source,manifest.source_inputs)
const installed=join(root,'priv/static/games/que-bolas/0.2.0')
assert.deepEqual(await inventory(installed),manifest.runtime_outputs,'Installed complete runtime inventory differs')
if(process.argv.includes('--rebuild')){
 // Install the preserved lock first: npm ci --ignore-scripts --prefix vendor/.../bolas/bubbo-bubbo
 execFileSync('npm',['run','build:bolas:runtime'],{cwd:source,stdio:'inherit'})
 const dist=join(source,'bubbo-bubbo/dist')
 const rebuilt={'NOTICES.txt':await sha(join(dist,'NOTICES.txt'))}
 for(const subtree of ['runtime','assets'])for(const [file,hash] of Object.entries(await inventory(join(dist,subtree))))rebuilt[`${subtree}/${file}`]=hash
 assert.deepEqual(rebuilt,manifest.runtime_outputs,'Rebuild differs from the exact installed release')
}
console.log(`¡Qué Bolas! ${manifest.bolas_client_version} from ${manifest.revision}: ${Object.keys(manifest.source_inputs).length} exact inputs, ${Object.keys(manifest.raw_resources).length} original resources, ${Object.keys(manifest.runtime_outputs).length} runtime outputs verified${process.argv.includes('--rebuild')?' and independently rebuilt':''}.`)
