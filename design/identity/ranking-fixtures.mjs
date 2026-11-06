import { aggregateRanking, FIXTURE_CUTOFF } from './ranking-model.mjs';
// Purposeful constituent records. No account, wallet, settlement or remote read occurs here.
const record = (accountId, netMinor, extra = {}) => ({ accountId, name: ({ A: 'Arepita', B: 'Bocadito', C: 'Cachapa', D: 'DulceDeLeche' })[accountId] ?? accountId, game: 'culebreo', cohort: 'test-chapitas', kind: 'match', mode: 'competitive', status: 'settled', participation: 'finished', settlementId: `settled-${accountId}`, finishedAt: '2026-11-05T12:00:00.000Z', settledAt: '2026-11-05T13:00:00.000Z', entryMinor: 10000n, prizeMinor: 10000n + netMinor, ...extra });
export function fixtureRecords(scenario = 'standard') {
  const four = [record('A',10000n),record('A',-9000n),record('B',6000n),record('B',-1000n),record('C',3000n),record('C',-4000n),record('D',2000n),record('D',-2000n)];
  if (scenario === 'empty') return [];
  if (scenario === 'nonpositive') return four.filter(row => ['C','D'].includes(row.accountId));
  if (scenario === 'four') return four;
  if (scenario === 'corrected') return [...four,record('C',2000n,{finishedAt:'2026-11-02T14:00:00.000Z',settledAt:'2026-11-05T15:59:00.000Z'})];
  if (scenario === 'large') return [record('A',165000000000n),record('B',165000000000n),record('C',-1n)];
  const extras = ['Guayoyo','MangoBajito','Panita','Papelón','Quesillo','Tequeño','Tostón','Zulianito','Cocada','Mandarina'].map((name,index)=>record(name,BigInt(9000-index*500)));
  // Two equal leaders demonstrate shared positions; own A is beyond the visible ten.
  return [...four,...extras,record('Guayoyo',500n),record('MangoBajito',1000n),record('Antier',100n,{finishedAt:'2026-10-20T12:00:00.000Z'}),record('Pending',90000n,{status:'pending',settlementId:null}),record('Practice',90000n,{mode:'practice'}),record('Refund',90000n,{kind:'refund'}),record('Deposit',90000n,{kind:'deposit'}),record('Withdrawal',90000n,{kind:'withdrawal'})];
}
export function createFixtureReader({ scenario = () => 'standard', outcome = () => 'ready' } = {}) {
  const held = [];
  let count = 0;
  return {
    get count() { return count; },
    get pending() { return held.length; },
    cutoff() { return new Date(Date.parse(FIXTURE_CUTOFF) + count * 1000).toISOString(); },
    read(scope, ownId) {
      count++;
      const snapshot = aggregateRanking(fixtureRecords(scenario()),scope,ownId);
      const response = outcome();
      if (response === 'error') return Promise.reject(new Error('Synthetic read failure'));
      if (response === 'partial') snapshot.completeness = 'partial';
      if (response === 'unknown') snapshot.counts = null;
      if (response === 'mismatch') snapshot.scope = { ...scope, cohort: 'different-example' };
      if (response === 'deferred') return new Promise(resolve => held.push(() => resolve(snapshot)));
      return Promise.resolve(snapshot);
    },
    release(index = 0) { const resolve = held.splice(index,1)[0]; if (resolve) resolve(); },
  };
}
