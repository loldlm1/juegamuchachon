import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {SourceTextModule,SyntheticModule,createContext} from 'node:vm'
import {Session} from 'node:inspector/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
// Actual unchanged app ESM startup; only service imports are substituted.
test('actual application initializes both practices once and binds development navigation without taking gameplay keys',async()=>{
 const url=new URL('../../assets/js/app.js',import.meta.url),source=await readFile(url,'utf8'),inspector=new Session()
 inspector.connect();await inspector.post('Debugger.enable');await inspector.post('Profiler.enable');await inspector.post('Profiler.startPreciseCoverage',{callCount:true,detailed:true})
 try{
  const events=new Map(),calls=[],window={addEventListener:(t,h)=>{events.set(t,h)}},storage={}
  const document={querySelector:()=>({getAttribute:()=> 'synthetic-test-token'})}
  class LiveSocket{constructor(path,socket,options){calls.push(['socket',path,options])}connect(){calls.push('connect')}}
  const topbar={config:v=>calls.push(['config',v]),show:v=>calls.push(['show',v]),hide:()=>calls.push('hide')}
  const context=createContext({document,window,process:{env:{NODE_ENV:'development'}}})
  const exports={
   phoenix_html:{},phoenix:{Socket:class{}},phoenix_live_view:{LiveSocket},'phoenix-colocated/juegamuchachon':{hooks:{}},'../vendor/topbar':{default:topbar},
   './bolas/practice.ts':{initBolasPractice:()=>calls.push('bolas')},'./rebulu/practice.ts':{initRebuluPractice:()=>calls.push('rebulu')},'./rebulu/competitive.ts':{initRebuluCompetition:()=>calls.push('competition')},
   './practice':{initPractice:()=>calls.push('fixture-practice')},'./game':{initGame:()=>calls.push('game')},'./browser_storage.ts':{liveViewLocalStorage:()=>storage},'./notices':{initNotices:socket=>calls.push(['notices',socket])},
  }
  const module=new SourceTextModule(source,{identifier:url.href,context})
  await module.link(specifier=>{assert.ok(specifier in exports,specifier);const values=exports[specifier];return new SyntheticModule(Object.keys(values),function(){for(const [key,value]of Object.entries(values))this.setExport(key,value)},{context})})
  await module.evaluate()
  assert.deepEqual(calls.filter(v=>typeof v==='string'),['bolas','rebulu','competition','fixture-practice','game','connect'])
  assert.equal(calls.find(v=>v[0]==='socket')[2].localStorage,storage)
  events.get('phx:page-loading-start')();events.get('phx:page-loading-stop')()
  const reload={enableServerLogs:()=>calls.push('logs'),openEditorAtCaller:e=>calls.push(['caller',e]),openEditorAtDef:e=>calls.push(['definition',e])}
  events.get('phx:live_reload:attached')({detail:reload})
  const event={stopImmediatePropagation:()=>calls.push('stop'),preventDefault:()=>calls.push('prevent')}
  events.get('keydown')({key:'ArrowLeft'});events.get('click')(event);assert.equal(calls.filter(v=>v==='prevent').length,0)
  events.get('keydown')({key:'c'});events.get('click')(event);events.get('keyup')();events.get('click')(event)
  events.get('keydown')({key:'d'});events.get('click')(event)
  assert.equal(calls.filter(v=>Array.isArray(v)&&v[0]==='caller').length,1);assert.equal(calls.filter(v=>Array.isArray(v)&&v[0]==='definition').length,1)
  const {result}=await inspector.post('Profiler.takePreciseCoverage'),entries=result.filter(e=>e.url===url.href)
  assert.equal(entries.length,1);assert.equal((await inspector.post('Debugger.getScriptSource',{scriptId:entries[0].scriptId})).scriptSource,source)
  if(process.env.APP_LIFECYCLE_COVERAGE_DIR){
   const dir=process.env.APP_LIFECYCLE_COVERAGE_DIR,requireTool=createRequire(join(process.env.COVERAGE_TOOL_ROOT,'package.json'))
   const converter=requireTool('v8-to-istanbul')(fileURLToPath(url),0,{source});await converter.load();converter.applyCoverage(entries[0].functions)
   const coverage=requireTool('istanbul-lib-coverage').createCoverageMap(converter.toIstanbul()).fileCoverageFor(fileURLToPath(url))
   const summary={sourceSha256:createHash('sha256').update(source).digest('hex'),...coverage.toSummary().toJSON(),uncoveredLines:coverage.getUncoveredLines()}
   await mkdir(dir,{recursive:true});await writeFile(join(dir,'app-node.json'),JSON.stringify({source,entries}));await writeFile(join(dir,'app-node-summary.json'),JSON.stringify(summary,null,2));await writeFile(join(dir,'app-node.istanbul.json'),JSON.stringify(coverage.toJSON()))
   console.log(JSON.stringify(summary));assert.ok(summary.lines.pct>=80)
  }
 }finally{await inspector.post('Profiler.stopPreciseCoverage');inspector.disconnect()}
})
