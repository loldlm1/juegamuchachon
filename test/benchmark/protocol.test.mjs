import test from 'node:test';
import assert from 'node:assert/strict';
import {GameClient, Histogram, assertOrigin, verifyNativeHeaders} from '../../deployment/benchmark/protocol.mjs';

class FakeSocket extends EventTarget {
  readyState = 0; bufferedAmount = 0; sent = [];
  constructor() { super(); queueMicrotask(() => { this.readyState=1; this.dispatchEvent(new Event('open')); }); }
  send(bytes) { this.sent.push(JSON.parse(bytes)); }
  reply(frame) { this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(frame)})); }
  close() { this.readyState=3; this.dispatchEvent(new Event('close')); }
}
test('production and insecure origins cannot enter the workload',()=>{
  assert.equal(assertOrigin('https://juegamuchachon-staging.duckdns.org',false).origin,'https://juegamuchachon-staging.duckdns.org');
  assert.throws(()=>assertOrigin('https://juegamuchachon.duckdns.org',false));
  assert.throws(()=>assertOrigin('http://example.com',true));
  assert.throws(()=>assertOrigin('https://user:secret@juegamuchachon-staging.duckdns.org',false));
  assert.equal(assertOrigin('http://127.0.0.1:4012',true).hostname,'127.0.0.1');
});
test('histograms retain fixed storage and honest upper buckets under sustained input',()=>{
  const h=new Histogram(); for(let i=0;i<100_000;i++)h.add(2);
  assert.equal(h.count,100_000); assert.equal(h.bins.length,19); assert.equal(h.report().p95_upper_ms,2);
  assert.equal(h.add(Infinity),false);assert.equal(h.add(-1),false);
});
test('one inflight input matches refs, records RTT, coalesces and resumes authoritative sequence',async()=>{
  let ws;const c=new GameClient({url:'ws://127.0.0.1/game/websocket',headers:{},match:'fixture',user:7,socketFactory:()=>ws=new FakeSocket()});
  const opening=c.connect(); await new Promise(setImmediate);
  const join=ws.sent[0];ws.reply([join[0],join[1],'game:fixture','phx_reply',{status:'ok',response:{status:'running',elapsed_ms:0,sequences:{7:9},players:[]}}]);await opening;
  c.offer('left');c.offer('right');c.offer('stop');
  assert.equal(ws.sent.length,2);assert.equal(ws.sent[1][4].seq,10);
  ws.reply([join[0],'wrong-ref','game:fixture','phx_reply',{status:'ok',response:{seq:999}}]);
  assert.equal(c.sequence,9);
  const first=ws.sent[1];ws.reply([join[0],first[1],'game:fixture','phx_reply',{status:'ok',response:{seq:10}}]);
  await new Promise(setImmediate);assert.equal(ws.sent[2][4].action,'stop');assert.equal(ws.sent[2][4].seq,11);
  const last=ws.sent[2];ws.reply([join[0],last[1],'game:fixture','phx_reply',{status:'ok',response:{seq:11}}]);await new Promise(setImmediate);
  assert.equal(c.stats.acked,2);assert.equal(c.stats.offered,3);assert.equal(c.stats.coalesced,2);assert.equal(c.rtt.count,2);
  await c.disconnect();assert.equal(c.pending.size,0);
  const reconnect=c.connect();await new Promise(setImmediate);const rejoin=ws.sent[0];
  ws.reply([rejoin[0],rejoin[1],'game:fixture','phx_reply',{status:'ok',response:{status:'running',elapsed_ms:1000,sequences:{7:11},players:[]}}]);await reconnect;
  assert.equal(c.sequence,11);await c.disconnect();
});
test('native Node WebSocket really sends the three required handshake headers',verifyNativeHeaders);

test('a terminal-racing input close reads back a saved result through one authenticated rejoin',async()=>{
  const sockets=[];const c=new GameClient({url:'ws://127.0.0.1/game/websocket',headers:{},match:'fixture',user:7,socketFactory:()=>{const ws=new FakeSocket();sockets.push(ws);return ws;}});
  const opening=c.connect();await new Promise(setImmediate);let ws=sockets[0],join=ws.sent[0];
  ws.reply([join[0],join[1],'game:fixture','phx_reply',{status:'ok',response:{status:'running',elapsed_ms:9999,sequences:{7:0},players:[]}}]);await opening;
  c.offer('left');const input=ws.sent[1];ws.reply([join[0],input[1],'game:fixture','phx_reply',{status:'error',response:{reason:'unauthorized'}}]);
  await new Promise(setImmediate);ws.reply([join[0],null,'game:fixture','phx_close',{}]);
  await new Promise(setImmediate);
  assert.equal(sockets.length,2);
  ws=sockets[1];join=ws.sent[0];ws.reply([join[0],join[1],'game:fixture','phx_reply',{status:'ok',response:{status:'pending_settlement',outcome:{players:[]}}}]);
  await new Promise(setImmediate);assert.equal(c.terminal,'pending_settlement');assert.equal(c.stats.terminal_rejoins,1);assert.equal(c.stats.timeouts,0);assert.equal(c.stats.errors,0);assert.equal(c.stats.acked,0);
  await c.disconnect();
});

test('a terminal close between inputs also performs exactly one bounded canonical readback',async()=>{
  const sockets=[];const c=new GameClient({url:'ws://127.0.0.1/game/websocket',headers:{},match:'fixture',user:7,socketFactory:()=>{const ws=new FakeSocket();sockets.push(ws);return ws;}});
  const opening=c.connect();await new Promise(setImmediate);let ws=sockets[0],join=ws.sent[0];
  ws.reply([join[0],join[1],'game:fixture','phx_reply',{status:'ok',response:{status:'running',elapsed_ms:9999,sequences:{7:0},players:[]}}]);await opening;
  ws.reply([join[0],null,'game:fixture','phx_close',{}]);await new Promise(setImmediate);
  assert.equal(sockets.length,2);
  ws=sockets[1];join=ws.sent[0];ws.reply([join[0],join[1],'game:fixture','phx_reply',{status:'ok',response:{status:'settled',outcome:{players:[]}}}]);
  await new Promise(setImmediate);assert.equal(c.terminal,'settled');assert.equal(c.stats.canonical_readbacks,1);assert.equal(c.stats.terminal_rejoins,1);assert.equal(c.stats.errors,0);
  await c.disconnect();
});
