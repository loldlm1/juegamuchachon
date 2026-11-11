import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname} from 'node:path'

const root=fileURLToPath(new URL('./dist/',import.meta.url))
const port=Number(process.env.DESIGN_PORT??4178)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('DESIGN_PORT must be an unprivileged port')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.map':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.wav':'audio/wav','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'}
const server=createServer(async(request,response)=>{
  response.setHeader('Cache-Control','no-store')
  response.setHeader('X-Content-Type-Options','nosniff')
  response.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
  if(request.method!=='GET'&&request.method!=='HEAD'){response.writeHead(405);response.end();return}
  try {
    const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname)
    const file=resolve(root,`.${path==='/'?'/index.html':path}`)
    if(!file.startsWith(root)){response.writeHead(404);response.end();return}
    const body=await readFile(file)
    response.setHeader('Content-Type',types[extname(file)]??'application/octet-stream')
    response.setHeader('Content-Length',body.length)
    response.writeHead(200);response.end(request.method==='HEAD'?undefined:body)
  }catch{response.writeHead(404);response.end()}
})
server.listen(port,'127.0.0.1',()=>process.stdout.write(`Local standalone preview: http://127.0.0.1:${port}\n`))
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close())
