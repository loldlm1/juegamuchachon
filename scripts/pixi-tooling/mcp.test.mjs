import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {source, reviewedSource} from './guard.mjs';

await reviewedSource();
const sdk=pathToFileURL(join(source,'node_modules/@modelcontextprotocol/sdk/dist/esm/client/')).href;
const {Client}=await import(sdk+'index.js');
const {StdioClientTransport}=await import(sdk+'stdio.js');
const root=resolve(import.meta.dirname,'../..');
const names=['check_connection','get_app_info','get_ticker','count_nodes','get_scene_tree','get_node','find_nodes'];

async function withProxy(check) {
 const state=await mkdtemp(join(tmpdir(),'pixi-descriptors-'));
 const client=new Client({name:'project-descriptor-test',version:'1.0.0'});
 const env={PATH:process.env.PATH,HOME:process.env.HOME,XDG_STATE_HOME:state};
 for(const key of ['XDG_DATA_HOME','NODE_V8_COVERAGE'])if(process.env[key])env[key]=process.env[key];
 const transport=new StdioClientTransport({command:process.execPath,args:[join(root,'scripts/pixi-tooling/mcp.mjs')],cwd:root,env,stderr:'ignore'});
 try{await client.connect(transport);await check(client);}
 finally{await client.close();await rm(state,{recursive:true,force:true});}
}

test('actual MCP descriptors mark exactly the seven guarded observations read-only',async()=>{
 const upstream=new Client({name:'project-descriptor-reference',version:'1.0.0'});
 const transport=new StdioClientTransport({command:process.execPath,args:[join(source,'dist/index.js')],env:{CDP_HOST:'127.0.0.1',CDP_PORT:'9418',PIXI_URL:'NO_OWNED_TARGET'},stderr:'ignore'});
 try{
  await upstream.connect(transport);
  const original=(await upstream.listTools()).tools.filter(t=>names.includes(t.name));
  await withProxy(async client=>{
   const {tools}=await client.listTools();
   assert.deepEqual(tools.map(t=>t.name).sort(),[...names].sort());
   assert.deepEqual(tools,original.map(t=>({...t,annotations:{...t.annotations,readOnlyHint:true,destructiveHint:false,openWorldHint:false}})));
   for(const tool of tools)assert.equal(tool.annotations.idempotentHint,undefined,'changing scene/ticker snapshots make no idempotence guarantee');
  });
 }finally{await upstream.close();}
});

test('descriptor hints neither expose mutation nor bypass the owned-lease guard',async()=>{
 await withProxy(async client=>{
  await assert.rejects(client.callTool({name:'control_ticker',arguments:{action:'stop'}}),/Only one read-only Pixi inspection/);
  assert.equal((await client.callTool({name:'get_app_info',arguments:{}})).isError,true);
 });
});
