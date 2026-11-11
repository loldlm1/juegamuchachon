// Opt-in conversion of actual standalone Chromium captures, with exact source binding.
// COVERAGE_TOOL_ROOT points outside Git to v8-to-istanbul9.3.0 / istanbul-lib-coverage3.2.2.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {resolve,join,dirname,relative,basename} from 'node:path'
import {createHash} from 'node:crypto'
const toolRoot=process.env.COVERAGE_TOOL_ROOT
assert.ok(toolRoot,'COVERAGE_TOOL_ROOT must select the private pinned tool installation')
const requireTool=createRequire(join(toolRoot,'package.json')),convert=requireTool('v8-to-istanbul')
assert.equal(requireTool('v8-to-istanbul/package.json').version,'9.3.0')
assert.equal(requireTool('istanbul-lib-coverage/package.json').version,'3.2.2')
const root=resolve('.'),directory=resolve(process.argv[2]),built=join(root,'design/identity/standalone/dist')
const hash=source=>createHash('sha256').update(source).digest('hex')
const modules=[],unmeasured=[]
const selectedSource=/standalone\/(app|fixtures|renderer|candidates|contracts|artwork|audio|sound-controls|review|review-controls|rebulu-art|rebulu-model|rebulu-events|bolas-art|bolas-model|bolas-events|bolas-fixtures|bolas-renderer|bolas-page|bolas-audio|utility|utility-fixtures)\.ts$|(?:rebulu|bolas)\/(practice|scene|session)\.ts$/
for(const filename of (await readdir(directory)).filter(name=>name.endsWith('.json')&&name!=='summary.json')){
  const capture=JSON.parse(await readFile(join(directory,filename),'utf8'))
  if(!capture.entries)continue
  assert.equal(capture.status,'passed','failed journeys are not acceptance coverage')
  for(const entry of capture.entries){
    if(!entry.url||!entry.source||!entry.functions.length)continue
    const script=join(built,basename(new URL(entry.url).pathname))
    if(!script.endsWith('.js'))continue
    const map=JSON.parse(await readFile(`${script}.map`,'utf8'))
    if(!map.sources.some(source=>selectedSource.test(resolve(dirname(script),map.sourceRoot??'',source))))continue
    assert.equal(entry.source,await readFile(script,'utf8'),'served bundle differs from the current build')
    const converter=convert(script,0,{source:entry.source,sourceMap:{sourcemap:map}})
    await converter.load();converter.applyCoverage(entry.functions)
    for(const [path,data] of Object.entries(converter.toIstanbul())){
      if(!selectedSource.test(path))continue
      const index=map.sources.findIndex(source=>resolve(dirname(script),map.sourceRoot??'',source)===path)
      assert.ok(index>=0,'mapped source ownership is required')
      assert.equal(map.sourcesContent[index],await readFile(path,'utf8'),'captured source differs from source checkout')
      if(!Object.keys(data.fnMap).length&&!Object.keys(data.branchMap).length){
        unmeasured.push({capture:filename,source:relative(root,path),reason:'No mapped function/branch denominator; default-covered entry excluded'})
        continue
      }
      const {createFileCoverage}=requireTool('istanbul-lib-coverage')
      const coverage=createFileCoverage(data),summary=coverage.toSummary().toJSON()
      for(const metric of Object.values(summary))if(metric.total===0)metric.pct=null
      modules.push({capture:filename,source:relative(root,path),sourceSha256:hash(map.sourcesContent[index]),bundleSha256:hash(entry.source),...summary,uncoveredLines:coverage.getUncoveredLines()})
    }
  }
}
assert.ok(modules.some(module=>module.source.endsWith('/app.ts')),'actual standalone entry must be measured')
const result={metric:'v8-to-istanbul9.3.0 original-source V8 line/function/branch metrics; not AST instrumentation',aggregation:'Independent captures; no union of differing generated function/branch maps',unmeasured,modules}
await writeFile(join(directory,'summary.json'),JSON.stringify(result,null,2),{mode:0o600})
console.log(JSON.stringify(result,null,2))
