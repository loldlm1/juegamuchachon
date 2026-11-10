import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdtemp, rm, access} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {state,source,readLease,bounded} from './guard.mjs';

const sdk=pathToFileURL(join(source,'node_modules/@modelcontextprotocol/sdk/dist/esm/client/')).href;
const {Client}=await import(sdk+'index.js');
const {StdioClientTransport}=await import(sdk+'stdio.js');
const root=resolve(import.meta.dirname,'../..');
const browserScript=join(root,'scripts/pixi-tooling/browser.mjs');

test('installed MCP is lazy, refuses unowned/mutating targets and inspects an owned real Pixi scene',async()=>{
 const fixture=process.env.PIXI_FIXTURE_MODULE || join(root,'node_modules/pixi.js/dist/pixi.mjs');
 const executable=process.env.PIXI_CHROMIUM_EXECUTABLE;
 assert.ok(executable,'set PIXI_CHROMIUM_EXECUTABLE to an installed Chromium binary');
 await assert.rejects(access(join(state,'lease.json')),'another owned inspection is active');
 const pixi=await readFile(fixture);
 const server=createServer((req,res)=>{
  if(req.url==='/pixi.mjs'){res.setHeader('content-type','application/javascript');res.end(pixi);return;}
  if(req.url!=='/__pixi_tooling__/'){res.writeHead(404);res.end();return;}
  res.setHeader('content-type','text/html');
  res.end('<script type="module">import {Application,Container,Graphics} from "/pixi.mjs";const app=new Application();await app.init({width:120,height:80,preference:"webgl"});document.body.appendChild(app.canvas);const board=new Container({label:"tooling-board"});board.addChild(new Graphics({label:"tooling-piece"}).rect(10,12,30,24).fill(0xff6611));app.stage.addChild(board);</script>');
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url=`http://127.0.0.1:${server.address().port}/__pixi_tooling__/`;
 const coverage=process.env.PIXI_TOOLING_COVERAGE || await mkdtemp(join(tmpdir(),'pixi-runtime-coverage-'));
 const client=new Client({name:'project-setup-test',version:'1.0.0'});
 const transport=new StdioClientTransport({command:'sh',args:['-c','exec node "$(git rev-parse --show-toplevel)/scripts/pixi-tooling/mcp.mjs"'],cwd:root,env:{PATH:process.env.PATH,HOME:process.env.HOME,NODE_V8_COVERAGE:coverage},stderr:'ignore'});
 let browser;
 try{
  await client.connect(transport);
  const tools=await client.listTools();assert.equal(tools.tools.length,7);
  assert.ok(tools.tools.every(t=>!['eval','send_key','control_ticker','set_ticker_speed','set_node_property'].includes(t.name)));
  assert.equal((await client.callTool({name:'get_app_info',arguments:{}})).isError,true);
  await assert.rejects(client.callTool({name:'control_ticker',arguments:{action:'stop'}}));
  const bad=spawn(process.execPath,[browserScript,url,'/definitely/missing/chromium'],{stdio:'ignore',env:{PATH:process.env.PATH,HOME:process.env.HOME,NODE_V8_COVERAGE:coverage}});assert.equal((await once(bad,'exit'))[0],1);
  const blocker=createServer((_,res)=>res.end('{}'));await new Promise(r=>blocker.listen(9418,'127.0.0.1',r));
  try{
   const occupied=spawn(process.execPath,[browserScript,url,executable],{stdio:'ignore',env:{PATH:process.env.PATH,HOME:process.env.HOME,NODE_V8_COVERAGE:coverage}});
   assert.equal((await once(occupied,'exit'))[0],1);assert.equal(blocker.listening,true);
  }finally{await new Promise(r=>blocker.close(r));}
  browser=spawn(process.execPath,[browserScript,url,executable],{stdio:['ignore','ignore','pipe'],env:{PATH:process.env.PATH,HOME:process.env.HOME,NODE_V8_COVERAGE:coverage}});
  let log='';browser.stderr.on('data',data=>{log+=data;});
  await bounded((async()=>{for(;;){if(browser.exitCode!==null)throw new Error(log);try{await readLease();return;}catch{await new Promise(r=>setTimeout(r,100));}}})(),20000);
  const json=async(name,args={})=>{const r=await client.callTool({name,arguments:args});assert.ok(!r.isError,JSON.stringify(r));return JSON.parse(r.content[0].text);};
  await bounded((async()=>{for(;;){const c=await json('check_connection');if(c.pixiAppFound)return;await new Promise(r=>setTimeout(r,100));}})(),20000);
  const info=await json('get_app_info');assert.equal(info.screen.width,120);assert.equal(info.screen.height,80);
  const nodes=await json('find_nodes',{query:'tooling-piece'});assert.equal(nodes.matches.length,1);
  const node=await json('get_node',{path:nodes.matches[0].path});assert.equal(node.label,'tooling-piece');assert.equal(node.bounds.width,30);assert.equal(node.bounds.height,24);
  console.log(JSON.stringify({setup:'PASS',screen:info.screen,node:{label:node.label,bounds:node.bounds},tools:tools.tools.map(t=>t.name)}));
  browser.kill('SIGTERM');assert.equal((await once(browser,'exit'))[0],0);
  await assert.rejects(access(join(state,'lease.json')));await assert.rejects(access(join(state,'inspection.lock')));
  assert.equal((await client.callTool({name:'get_node',arguments:{path:'0'}})).isError,true);
  const proxyPid=transport.pid;assert.ok(proxyPid);process.kill(proxyPid,'SIGTERM');
  await bounded((async()=>{for(;;){try{process.kill(proxyPid,0);}catch{return;}await new Promise(r=>setTimeout(r,50));}})(),3000);
 }finally{
  if(browser && browser.exitCode===null){browser.kill('SIGTERM');await bounded(once(browser,'exit'),3000).catch(()=>browser.kill('SIGKILL'));}
  await client.close();await new Promise(r=>server.close(r));
  if(!process.env.PIXI_TOOLING_COVERAGE)await rm(coverage,{recursive:true,force:true});
 }
});
