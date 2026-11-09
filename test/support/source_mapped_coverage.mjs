// Evidence conversion only. The pinned converter is installed outside the app.
// Usage: COVERAGE_TOOL_ROOT=/private/pinned/tool/tree node this-file evidence-dir
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {resolve,join,relative} from 'node:path'
import {createHash} from 'node:crypto'

const root=resolve('.'),dir=resolve(process.argv[2]),toolRoot=process.env.COVERAGE_TOOL_ROOT
assert.ok(toolRoot,'COVERAGE_TOOL_ROOT must select the separate pinned installation')
const requireTool=createRequire(join(toolRoot,'package.json'))
const convert=requireTool('v8-to-istanbul'),{createCoverageMap}=requireTool('istanbul-lib-coverage')
assert.equal(requireTool('v8-to-istanbul/package.json').version,'9.3.0')
assert.equal(requireTool('istanbul-lib-coverage/package.json').version,'3.2.2')
const digest=value=>createHash('sha256').update(value).digest('hex')
const combined=createCoverageMap({}),sources=new Map(),captures=[]
let sanity=false
for(const filename of (await readdir(dir)).filter(name=>/-(?:native|phoenix)\.json$/.test(name)).sort()){
  const capture=JSON.parse(await readFile(join(dir,filename),'utf8'))
  if(!capture.entries)continue
  const scoped=createCoverageMap({})
  for(const entry of capture.entries){
    assert.ok(entry.source&&entry.functions.length,'empty coverage cannot establish a module')
    const encoded=entry.source.match(/\/\/# sourceMappingURL=data:application\/json[^,]*;base64,([^\s]+)/)?.[1]
    assert.ok(encoded,`${filename}: exact captured source must contain its map`)
    const rawMap=Buffer.from(encoded,'base64').toString('utf8'),map=JSON.parse(rawMap)
    const scriptPath=capture.scriptPath||join(root,'priv/static/assets/js/app.js')
    if(capture.kind==='actual Phoenix browser journey')assert.equal(entry.source,await readFile(scriptPath,'utf8'),'served/captured bundle must match the exact local build')
    const converter=convert(scriptPath,0,{source:entry.source})
    await converter.load();converter.applyCoverage(entry.functions)
    const data=converter.toIstanbul(),selected={},unmeasured=[]
    for(const [path,file] of Object.entries(data)){
      if(!/\/assets\/js\/(?:rebulu\/scene\.ts|app\.js|game\.js)$/.test(path)&&!path.endsWith('/coverage_sanity.ts'))continue
      const index=map.sources.findIndex(source=>resolve(resolve(scriptPath,'..'),map.sourceRoot||'',source)===path)
      assert.ok(index>=0,`${path}: exact source-map ownership missing`)
      const original=map.sourcesContent[index]
      const hash=digest(original)
      if(path.endsWith('/coverage_sanity.ts')){
        const missed=Object.keys(file.s).filter(key=>file.s[key]===0).map(key=>file.statementMap[key].start.line)
        assert.ok(missed.includes(3)&&missed.includes(6),'nested uncalled function and false branch must stay uncovered after mapping')
        assert.ok(Object.values(file.f).includes(0),'uncalled nested function must stay uncovered')
        sanity=true
        continue
      }
      assert.equal(original,await readFile(path,'utf8'),`${path}: captured source differs from current disk`)
      assert.ok(!sources.has(path)||sources.get(path)===hash,`${path}: captures contain different source revisions`)
      sources.set(path,hash)
      if(!Object.keys(file.fnMap).length||!Object.keys(file.branchMap).length){
        unmeasured.push({path,reason:'no mapped function/branch denominator in this capture; excluded rather than default-covered'})
        continue
      }
      selected[path]=file
    }
    scoped.merge(selected);combined.merge(selected)
    captures.push({filename,kind:capture.kind,url:entry.url,bundleSha256:digest(entry.source),mapSha256:digest(rawMap),sourceSha256:Object.fromEntries(sources),unmeasured})
  }
  await writeFile(join(dir,`${filename}.istanbul.json`),JSON.stringify(scoped.toJSON()))
}
assert.ok(sanity,'a source-mapped nested-zero sanity capture is required')
assert.ok(combined.files().some(path=>path.endsWith('/rebulu/scene.ts')),'native scene must be measured')
if(captures.some(capture=>capture.kind==='actual Phoenix browser journey'))for(const module of ['app.js','game.js'])assert.ok(combined.files().some(path=>path.endsWith(`/assets/js/${module}`)),`${module} must be measured`)
const modules=combined.files().map(path=>{
  const file=combined.fileCoverageFor(path)
  return {path:relative(root,path),sourceSha256:sources.get(path),...file.toSummary().toJSON(),uncoveredLines:file.getUncoveredLines(),
    uncoveredBranches:Object.entries(file.data.b).filter(([,hits])=>hits.some(hit=>hit===0)).map(([id])=>file.data.branchMap[id].loc)}
})
await writeFile(join(dir,'source-mapped-summary.json'),JSON.stringify({metric:'v8-to-istanbul 9.3.0 original-source line/branch/function metrics; V8 ranges, not AST instrumentation',sanity:'PASS: missed nested function body line3 and false branch line6 remain zero',captures,modules},null,2))
console.log(JSON.stringify(modules,null,2))
