import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';

const bounds=[0.05,0.1,0.25,0.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,60000,Infinity];
export class Histogram {
  count=0;sum=0;max=0;bins=Array(bounds.length).fill(0);
  add(value) {if(!Number.isFinite(value)||value<0)return false;this.count++;this.sum+=value;this.max=Math.max(this.max,value);this.bins[bounds.findIndex(n=>value<=n)]++;return true;}
  report(){const percentile=p=>{let sum=0;for(let i=0;i<this.bins.length;i++){sum+=this.bins[i];if(sum>=Math.ceil(this.count*p))return Number.isFinite(bounds[i])?bounds[i]:null;}return null;};return {count:this.count,mean_ms:this.count?this.sum/this.count:null,max_ms:this.count?this.max:null,p50_upper_ms:this.count?percentile(.5):null,p95_upper_ms:this.count?percentile(.95):null,p99_upper_ms:this.count?percentile(.99):null,bucket_upper_ms:bounds.map(n=>Number.isFinite(n)?n:null),bucket_counts:this.bins};}
}

export function assertOrigin(value,local=false){
  const url=new URL(value);
  if(url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw new Error('invalid_origin');
  const stage=url.origin==='https://juegamuchachon-staging.duckdns.org';
  const loopback=local&&url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname);
  if(!stage&&!loopback)throw new Error('origin_not_authorized');
  if(process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw new Error('trusted_tls_required');
  return url;
}

// One pending input plus the latest offered action; at most four RPC refs.
// All errors use fixed codes: never retain a URL, header, cookie or raw frame.
export class GameClient {
  constructor({url,headers,match,user,socketFactory=(u,o)=>new WebSocket(u,o)}){
    Object.assign(this,{url,headers,match,user,socketFactory});this.topic=`game:${match}`;
    this.pending=new Map();this.sequence=0;this.ref=0;this.generation=0;this.connected=false;this.running=false;this.inflight=false;this.queued=null;this.lastSnapshotAt=null;this.terminal=null;
    this.rtt=new Histogram();this.gaps=new Histogram();
    this.stats={attempted_offers:0,not_running_offers:0,offered:0,sent:0,acked:0,coalesced:0,timeouts:0,interrupted:0,rejected:0,errors:0,snapshots:0,received_bytes:0,sent_bytes:0,reconnects:0,terminal_rejoins:0,canonical_readbacks:0};
  }
  async connect(){
    const ws=this.socketFactory(this.url,{headers:this.headers});this.ws=ws;this.intentional=false;this.generation++;
    await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error('open_timeout')),5000);
      ws.addEventListener('open',()=>{clearTimeout(timeout);resolve();},{once:true});
      ws.addEventListener('error',()=>{clearTimeout(timeout);reject(new Error('open_failed'));},{once:true});
      ws.addEventListener('message',event=>{if(this.ws===ws)this.receive(event.data);});
      ws.addEventListener('close',()=>{if(this.ws===ws){this.connected=false;this.running=false;this.rejectPending('socket_closed');if(!this.terminal&&!this.intentional)this.readTerminal();}});
    });
    this.connected=true;
    const state=await this.rpc('phx_join',{});this.applyState(state);
    if(!this.running&&!this.terminal)throw new Error('join_not_running');
    if(this.terminal)return state;
    this.heartbeat=setInterval(()=>{if(this.connected)this.rpc('heartbeat',{},'phoenix').catch(()=>{if(this.running&&!this.intentional)this.stats.errors++;});},10000);
    this.heartbeat.unref?.();return state;
  }
  rpc(event,payload,topic=this.topic){
    if(!this.connected||this.pending.size>=4||this.ws.bufferedAmount>65536)return Promise.reject(new Error('transport_backpressure'));
    const ref=String(++this.ref);const frame=JSON.stringify([topic==='phoenix'?null:'1',ref,topic,event,payload]);
    return new Promise((resolve,reject)=>{
      const started=performance.now();const timeout=setTimeout(()=>{this.pending.delete(ref);this.stats.timeouts++;reject(new Error('reply_timeout'));},5000);
      this.pending.set(ref,{topic,resolve,reject,timeout,started,event});
      this.stats.sent_bytes+=Buffer.byteLength(frame);this.ws.send(frame);
    });
  }
  receive(bytes){
    if(typeof bytes!=='string'||Buffer.byteLength(bytes)>65536){this.stats.errors++;this.ws.close();return;}
    this.stats.received_bytes+=Buffer.byteLength(bytes);
    let frame;try{frame=JSON.parse(bytes);}catch{this.stats.errors++;return;}
    if(!Array.isArray(frame)||frame.length!==5){this.stats.errors++;return;}
    const [,ref,topic,event,payload]=frame;
    if(event==='phx_reply'){
      const item=this.pending.get(ref);if(!item||item.topic!==topic)return;
      this.pending.delete(ref);clearTimeout(item.timeout);
      if(payload?.status==='ok'){if(item.event==='input')this.rtt.add(performance.now()-item.started);item.resolve(payload.response);}
      else{this.stats.rejected++;item.reject(new Error('server_rejected'));}
    }else if(topic===this.topic&&event==='state')this.applyState(payload);
    else if(topic===this.topic&&['phx_error','phx_close'].includes(event)){this.connected=false;this.running=false;this.rejectPending('channel_closed');if(!this.terminal&&!this.intentional)this.readTerminal();}
  }
  applyState(state){
    if(state?.status==='running'&&Number.isInteger(state.elapsed_ms)&&Array.isArray(state.players)&&state.players.length<=12){
      const seq=state.sequences?.[String(this.user)];if(!Number.isInteger(seq)||seq<0||seq>1000000){this.stats.errors++;return;}
      this.sequence=Math.max(this.sequence,seq);this.running=true;
      const now=performance.now();if(this.lastSnapshotAt!==null)this.gaps.add(now-this.lastSnapshotAt);
      this.lastSnapshotAt=now;this.stats.snapshots++;this.elapsed=state.elapsed_ms;
    }else if(['pending_settlement','settled','interrupted','refunded'].includes(state?.status)){
      this.running=false;this.terminal=state.status;this.queued=null;
    }else this.stats.errors++;
  }
  offer(action){
    this.stats.attempted_offers++;
    if(!this.connected||!this.running){this.stats.not_running_offers++;return;}
    this.stats.offered++;
    if(this.inflight){this.queued=action;this.stats.coalesced++;return;}
    this.sendInput(action);
  }
  async sendInput(action){
    this.inflight=true;const generation=this.generation;const next=this.sequence+1;this.stats.sent++;
    try{
      const reply=await this.rpc('input',{seq:next,action});
      if(reply?.seq!==next)throw new Error('sequence_reply');
      this.sequence=next;this.stats.acked++;
    }catch{
      if(generation!==this.generation||this.intentional){this.stats.interrupted++;return;}
      if(this.terminal)return;
      // A boundary input may race the authoritative terminal state. Read it
      // back rather than treating every rejection as an invisible success.
      try{const state=await this.rpc('snapshot',{});this.applyState(state);if(this.running)this.stats.errors++;}
      catch{
        if(!this.terminal){
          // A normal terminal transition may close the old channel before its
          // last snapshot/reply. One owned rejoin reads the durable state; it
          // never admits, charges, replaces or resumes a partial game.
          await this.readTerminal();
        }
      }
    }finally{
      if(generation===this.generation){this.inflight=false;const action=this.queued;this.queued=null;if(action&&this.running)this.sendInput(action);}
    }
  }
  rejectPending(code){for(const item of this.pending.values()){clearTimeout(item.timeout);item.reject(new Error(code));}this.pending.clear();}
  async readTerminal(){
    if(this.readback)return this.readback;
    if(this.stats.canonical_readbacks>=1){this.stats.errors++;return;}
    this.stats.canonical_readbacks++;
    this.readback=this.reconnect().then(()=>{if(this.terminal)this.stats.terminal_rejoins++;else this.stats.errors++;}).catch(()=>{this.stats.errors++;});
    try{await this.readback;}finally{this.readback=null;}
  }
  async disconnect(){
    this.intentional=true;this.generation++;this.connected=false;this.running=false;this.inflight=false;this.queued=null;clearInterval(this.heartbeat);
    this.rejectPending('socket_closed');const ws=this.ws;this.ws=null;if(ws)ws.close();
  }
  async reconnect(){await this.disconnect();this.stats.reconnects++;return this.connect();}
  report(){return {...this.stats,sequence:this.sequence,terminal:this.terminal,input_rtt:this.rtt.report(),snapshot_arrival_gap:this.gaps.report()};}
}

export async function verifyNativeHeaders(){
  let captured;const sockets=new Set();
  const server=createServer();server.on('upgrade',(request,socket)=>{
    sockets.add(socket);captured=request.headers;
    const accept=createHash('sha1').update(request.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    socket.on('data',()=>socket.end(Buffer.from([0x88,0])));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let ws;
  try{
    ws=new WebSocket(`ws://127.0.0.1:${server.address().port}`,{headers:{Authorization:'Basic bm9uZTpub25l',Cookie:'probe=dummy',Origin:'http://127.0.0.1'}});
    await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('header_probe_timeout')),3000);ws.addEventListener('open',()=>{clearTimeout(timeout);resolve();},{once:true});ws.addEventListener('error',()=>{clearTimeout(timeout);reject(new Error('header_probe_failed'));},{once:true});});
    if(captured.authorization!=='Basic bm9uZTpub25l'||captured.cookie!=='probe=dummy'||captured.origin!=='http://127.0.0.1')throw new Error('native_headers_unavailable');
    return true;
  }finally{ws?.close();for(const socket of sockets)socket.destroy();await new Promise(resolve=>server.close(resolve));}
}
