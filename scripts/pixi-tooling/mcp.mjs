// Development-only, read-only proxy. No browser or application is started here.
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {reviewedSource, source, READ_TOOLS, readLease, bounded} from './guard.mjs';

export async function serve() {
 await reviewedSource();
 const sdk=async p=>import(pathToFileURL(join(source,'node_modules/@modelcontextprotocol/sdk/dist/esm',p)).href);
 const [{Server},{StdioServerTransport},{Client},{StdioClientTransport},types]=await Promise.all([
  sdk('server/index.js'),sdk('server/stdio.js'),sdk('client/index.js'),sdk('client/stdio.js'),sdk('types.js')]);
 let active;
 async function upstream(action,lease) {
  const transport=new StdioClientTransport({command:process.execPath,args:[join(source,'dist/index.js')],
   env:{CDP_HOST:'127.0.0.1',CDP_PORT:'9418',PIXI_URL:lease?.url || 'NO_OWNED_TARGET'},stderr:'ignore'});
  const client=new Client({name:'juegamuchachon-pixi-guard',version:'1.0.0'});
  active=client;
  try{return await bounded((async()=>{await client.connect(transport);return action(client);})());}
  finally{await client.close();active=null;}
 }
 const tools=(await upstream(c=>c.listTools())).tools.filter(t=>READ_TOOLS.includes(t.name))
  .map(t=>({...t,annotations:{...t.annotations,readOnlyHint:true,destructiveHint:false,openWorldHint:false}}));
 const server=new Server({name:'juegamuchachon-pixi',version:'1.0.0'},{capabilities:{tools:{}}});
 server.setRequestHandler(types.ListToolsRequestSchema,async()=>({tools}));
 let busy=false;
 server.setRequestHandler(types.CallToolRequestSchema,async request=>{
  if(busy || !READ_TOOLS.includes(request.params.name)) throw new Error('Only one read-only Pixi inspection is permitted at a time');
  busy=true;
  try {
   const lease=await readLease();
   return await upstream(c=>c.callTool(request.params),lease);
  } catch {return {isError:true,content:[{type:'text',text:'Pixi inspection refused or timed out. Start/verify the owned local browser via docs/agents/pixi-tooling.md; stop after one setup correction.'}]};}
  finally{busy=false;}
 });
 async function close(){await active?.close();await server.close();}
 process.once('SIGTERM',()=>close().finally(()=>process.exit(0)));
 process.once('SIGINT',()=>close().finally(()=>process.exit(0)));
 await server.connect(new StdioServerTransport());
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) serve().catch(()=>{console.error('Pixi MCP unavailable: verify the reviewed pinned setup in docs/agents/pixi-tooling.md');process.exitCode=1;});
