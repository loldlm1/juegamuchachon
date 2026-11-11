import {build} from 'esbuild'
import {mkdir,rm,copyFile,readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
import {execFileSync} from 'node:child_process'

const source=dirname(fileURLToPath(import.meta.url)),root=resolve(source,'../../..'),output=resolve(source,'dist')
await rm(output,{recursive:true,force:true})
await mkdir(output,{recursive:true})
execFileSync(process.execPath,[resolve(root,'node_modules/@tailwindcss/cli/dist/index.mjs'),'-i',resolve(source,'style.css'),'-o',resolve(output,'style.css'),'--minify'],{cwd:root,stdio:'inherit'})
await build({absWorkingDir:root,entryPoints:{app:resolve(source,'app.ts')},outdir:output,bundle:true,format:'esm',splitting:true,chunkNames:'[name]-[hash]',target:'es2022',sourcemap:true,logLevel:'info'})
const inventory=JSON.parse(await readFile(resolve(source,'../assets.json'),'utf8'))
const candidateResources=inventory.assets.filter(asset=>['spec132-t02','spec132-t03','spec132-t04','spec132-t06'].includes(asset.proposalScope)&&asset.runtime).map(asset=>[asset.path,asset.path])
for(const [from,to] of [
  ['standalone/index.html','index.html'],
  ['exports/spec132/review/capture-proof.json','review-proof.json'],
  ['exports/wordmark.svg','exports/wordmark.svg'],
  ['fonts/montserrat.woff2','fonts/montserrat.woff2'],
  ['fonts/OFL.txt','fonts/OFL.txt'],
  ['../../priv/static/licenses/rebulu.txt','licenses/rebulu.txt'],
  ['../../priv/static/licenses/que-bolas.txt','licenses/que-bolas.txt'],
  ...candidateResources,
]){
  const destination=resolve(output,to);await mkdir(dirname(destination),{recursive:true})
  await copyFile(resolve(source,'..',from),destination)
}
