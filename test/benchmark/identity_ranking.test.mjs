import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateRanking, scopeFor, scopeKey, formatAmount, validateSnapshot, createRankingStore } from '../../design/identity/ranking-model.mjs';
const scope = scopeFor('weekly');
const row = (accountId, net, extra = {}) => ({ accountId, name: accountId, game: 'culebreo', cohort: 'test-chapitas', kind: 'match', mode: 'competitive', status: 'settled', participation: 'finished', settlementId: 's', finishedAt: '2026-11-05T12:00:00Z', settledAt: '2026-11-05T13:00:00Z', entryMinor: 10000n, prizeMinor: 10000n + net, ...extra });
const source = [row('A',10000n),row('A',-9000n),row('B',6000n),row('B',-1000n),row('C',3000n),row('C',-4000n),row('D',2000n),row('D',-2000n)];
test('all signed constituent results precede positive filtering and unique full counts', () => {
 const result=aggregateRanking(source,scope,'C',1);
 assert.deepEqual(result.counts,{positive:2,total:4});
 assert.deepEqual(result.top.map(r=>[r.accountId,r.netMinor,r.position]),[['B',5000n,1]]);
 assert.equal(result.own.netMinor,-1000n); assert.equal(result.own.position,null);
 assert.equal(aggregateRanking(source,scope,'D').own.netMinor,0n);
 assert.equal(aggregateRanking(source,scope,'A',1).own.position,2);
 assert.equal(aggregateRanking(source,scope,'missing').own,null);
});
test('eligibility, finish boundaries and cutoff exclude unrelated or unresolved activity', () => {
 const excluded=[{kind:'deposit'},{kind:'withdrawal'},{kind:'refund'},{mode:'practice'},{status:'pending'},{participation:'reserved'},{settlementId:null},{game:'other'},{cohort:'other'},{finishedAt:'2026-11-02T03:59:59Z'},{finishedAt:'2026-11-09T04:00:00Z'},{settledAt:'2026-11-05T17:00:00Z'},{finishedAt:null},{name:null}];
 assert.equal(aggregateRanking(excluded.map((extra,i)=>row(`excluded${i}`,100n,extra)),scope,'none').counts.total,0);
 const records=[row('start',1n,{finishedAt:scope.startsAt}),row('late',2n,{finishedAt:'2026-11-02T04:00:00Z',settledAt:'2026-11-05T15:00:00Z'})];
 assert.equal(aggregateRanking(records,scope,null).counts.total,2);
 assert.equal(aggregateRanking(records,scopeFor('daily'),null).counts.total,0);
});
test('exact arbitrary-size hundredths, shared positions and deterministic name order', () => {
 const big=99999999999999999999999999999n;
 const r=aggregateRanking([row('z',big),row('a',big,{name:'Alpha'}),row('b',big,{name:'alpha'}),row('last',3n)],scope,'z');
 assert.deepEqual(r.top.map(x=>[x.accountId,x.position]),[['a',1],['b',1],['z',1],['last',4]]);
 assert.equal(formatAmount(big,true),'+999.999.999.999.999.999.999.999.999,99');
 assert.equal(formatAmount(-1n,true),'−0,01'); assert.equal(formatAmount(0n,true),'0,00'); assert.equal(formatAmount(100n),'1,00');
 const duplicates=aggregateRanking([row('two',1n,{name:'same'}),row('one',1n,{name:'same'})],scope,null);
 assert.deepEqual(duplicates.top.map(r=>r.accountId),['one','two']);
});
test('Caracas day, Monday week and all available history have distinct exact bounds', () => {
 assert.equal(scope.startsAt,'2026-11-02T04:00:00.000Z'); assert.equal(scope.endsAt,'2026-11-09T04:00:00.000Z');
 assert.equal(scopeFor('daily','2026-11-05T03:59:59Z').startsAt,'2026-11-04T04:00:00.000Z');
 assert.equal(scopeFor('history').startsAt,scope.availableStart); assert.equal(scopeFor('history').endsAt,scopeFor('history').cutoff);
 assert.equal(scopeFor('unknown').period,'weekly');
 assert.notEqual(scopeKey(scope),scopeKey(scopeFor('daily')));
});
test('no population differs from nonpositive population; complete bundle validates together', () => {
 assert.deepEqual(aggregateRanking([],scope,null).counts,{positive:0,total:0});
 const r=aggregateRanking([row('A',-1n),row('B',0n)],scope,'B');
 assert.deepEqual(r.counts,{positive:0,total:2});assert.equal(r.top.length,0); assert.equal(r.own.position,null);
 assert.equal(validateSnapshot(r,scope),true);
 for(const bad of [{...r,completeness:'partial'},{...r,counts:null},{...r,counts:{positive:2,total:1}},{...r,scope:{...scope,cohort:'other'}},{...r,scope:{...scope,cutoff:'unknown'}},null]) assert.equal(validateSnapshot(bad,scope),false);
});
function deferredReader(){const reads=[];return {reads,read:selection=>new Promise((resolve,reject)=>reads.push({selection,resolve,reject}))};}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('store reads only on entry, change and refresh; suppresses duplicate pending work',async()=>{
 const reader=deferredReader(),store=createRankingStore({read:reader.read,scope:scope,ownId:'A'});
 const first=store.load();store.load();store.select(scope);store.refresh();assert.equal(reader.reads.length,1);
 reader.reads[0].resolve(aggregateRanking(source,scope,'A'));await first;
 assert.equal(store.state.status,'ready');assert.equal(store.state.snapshot.own.netMinor,1000n);
 store.select(scope); assert.equal(reader.reads.length,1);
 const refresh=store.refresh(); assert.equal(reader.reads.length,2);reader.reads[1].reject(new Error('offline'));await refresh;
 assert.equal(store.state.status,'stale');assert.equal(store.state.snapshot.counts.total,4);assert.equal(store.state.lastSuccess,scope.cutoff);
});
test('A to B to A rejects earlier A and preserves only matching complete cache',async()=>{
 const reader=deferredReader(),store=createRankingStore({read:reader.read,scope,ownId:'A'}),daily=scopeFor('daily');
 store.load();store.select(daily);const latest=store.select(scope);
 reader.reads[0].resolve(aggregateRanking([row('old',999n)],scope,'A'));await flush(); assert.equal(store.state.snapshot,null);
 reader.reads[1].resolve(aggregateRanking(source,daily,'A'));await flush(); assert.equal(store.state.snapshot,null);
 reader.reads[2].resolve(aggregateRanking(source,scope,'A'));await latest;assert.equal(store.state.snapshot.counts.total,4);
 const other=store.select(daily);reader.reads[3].resolve({...aggregateRanking(source,daily,'A'),completeness:'partial'});await other;
 assert.equal(store.state.status,'unavailable');assert.equal(store.state.snapshot,null);assert.equal(store.state.lastSuccess,null);
 const back=store.select(scope);assert.equal(store.state.snapshot.counts.total,4);reader.reads[4].resolve(null);await back;assert.equal(store.state.status,'stale');
});
test('failed first read, corrected refresh and subscriber disposal have truthful success metadata',async()=>{
 const reader=deferredReader(),store=createRankingStore({read:reader.read,scope,ownId:'A'});let notifications=0;
 const unsubscribe=store.subscribe(()=>notifications++);const initial=store.load();reader.reads[0].reject(new Error('no'));await initial;assert.equal(store.state.status,'unavailable');
 const corrected=store.refresh();reader.reads[1].resolve(aggregateRanking([...source,row('C',2000n)],scope,'A'));await corrected;
 assert.equal(store.state.snapshot.counts.positive,3);assert.equal(store.state.lastSuccess,scope.cutoff);assert.ok(notifications>=4);
 unsubscribe();const count=notifications;const pending=store.refresh();reader.reads[2].resolve(aggregateRanking([],scope,null));await pending;assert.equal(notifications,count);
});
test('a synchronously failing reader recovers through unavailable instead of a stuck loading view',async()=>{
 const store=createRankingStore({read:()=>{throw new Error('synchronous read failure');},scope,ownId:'A'});
 await store.load();assert.equal(store.state.status,'unavailable');assert.equal(store.state.snapshot,null);
});
test('invalid population identity or contradictory own result cannot masquerade as a complete bundle',()=>{
 assert.equal(aggregateRanking([row(null,100n)],scope,null).counts.total,0);
 const complete=aggregateRanking(source,scope,'C');
 assert.equal(validateSnapshot({...complete,own:{...complete.own,position:1}},scope),false);
 assert.equal(validateSnapshot({...complete,counts:{positive:0,total:4}},scope),false);
 assert.throws(()=>aggregateRanking([row('imprecise',100n,{entryMinor:10000})],scope,null),TypeError);
});
test('a tied group remains identified when the visible limit cuts through the group',()=>{
 const r=aggregateRanking([row('A',100n),row('B',100n)],scope,'B',1);assert.equal(r.top[0].tied,true);assert.equal(r.own.tied,true);
});
test('all periods share the same exclusive cutoff for both finish and settlement',()=>{
 for(const period of ['daily','weekly','history']){
  const selected=scopeFor(period);const records=[row('finish-at-cutoff',100n,{finishedAt:selected.cutoff}),row('settled-at-cutoff',100n,{settledAt:selected.cutoff}),row('before-cutoff',1n,{finishedAt:'2026-11-05T15:59:59.999Z',settledAt:'2026-11-05T15:59:59.999Z'})];
  assert.deepEqual(aggregateRanking(records,selected,null).top.map(row=>row.accountId),['before-cutoff']);
 }
});
