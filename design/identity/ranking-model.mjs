// Standalone, exact test-chapita ranking. This is a proposed read contract, not a backend API.
export const AVAILABLE_START = '2026-10-12T04:00:00.000Z';
export const FIXTURE_CUTOFF = '2026-11-05T16:00:00.000Z';
const dayMs = 86400000;
export function scopeFor(period = 'weekly', cutoff = FIXTURE_CUTOFF) {
  period = ['daily', 'weekly', 'history'].includes(period) ? period : 'weekly';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(cutoff));
  const part = name => Number(parts.find(p => p.type === name).value);
  const localDay = Date.UTC(part('year'), part('month') - 1, part('day'));
  const monday = localDay - ((new Date(localDay).getUTCDay() + 6) % 7) * dayMs;
  // Resolve Caracas local midnight through its IANA offset, independently of host timezone.
  const midnight = day => {
    const offsetPart = new Intl.DateTimeFormat('en', { timeZone: 'America/Caracas', timeZoneName: 'longOffset' }).formatToParts(new Date(day)).find(p => p.type === 'timeZoneName').value;
    const [, sign, hours, minutes] = offsetPart.match(/GMT([+-])(\d{2}):(\d{2})/);
    const offset = (Number(hours) * 60 + Number(minutes)) * 60000 * (sign === '+' ? 1 : -1);
    return new Date(day - offset).toISOString();
  };
  return { game: 'culebreo', period, cohort: 'test-chapitas', eligibility: 'settled-finished-v1', startsAt: period === 'history' ? AVAILABLE_START : midnight(period === 'weekly' ? monday : localDay), endsAt: period === 'history' ? new Date(cutoff).toISOString() : midnight((period === 'weekly' ? monday + 7 * dayMs : localDay + dayMs)), availableStart: AVAILABLE_START, cutoff: new Date(cutoff).toISOString(), timeZone: 'America/Caracas' };
}
export function scopeKey(scope) {
  return [scope.game, scope.period, scope.cohort, scope.eligibility, scope.startsAt, scope.period === 'history' ? 'available-history' : scope.endsAt, scope.availableStart, scope.timeZone].join('|');
}
export function formatAmount(minor, signed = false) {
  const absolute = minor < 0n ? -minor : minor;
  return `${minor < 0n ? '−' : signed && minor > 0n ? '+' : ''}${(absolute / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${(absolute % 100n).toString().padStart(2, '0')}`;
}
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export function aggregateRanking(records, scope, ownId, limit = 10) {
  const population = new Map(), start = Date.parse(scope.startsAt), end = Date.parse(scope.endsAt), cutoff = Date.parse(scope.cutoff);
  for (const record of records) {
    const finish = Date.parse(record.finishedAt), settled = Date.parse(record.settledAt);
    if (record.kind !== 'match' || record.mode !== 'competitive' || record.status !== 'settled' || record.participation !== 'finished' || !record.settlementId || !record.accountId || !record.name || record.game !== scope.game || record.cohort !== scope.cohort || !Number.isFinite(finish) || !Number.isFinite(settled) || finish < start || finish >= end || finish >= cutoff || settled >= cutoff) continue;
    if (typeof record.entryMinor !== 'bigint' || typeof record.prizeMinor !== 'bigint') throw new TypeError('Exact minor units required');
    const previous = population.get(record.accountId);
    population.set(record.accountId, { accountId: record.accountId, name: record.name, netMinor: (previous?.netMinor ?? 0n) + record.prizeMinor - record.entryMinor, position: null });
  }
  const all = [...population.values()].sort((a, b) => compare(b.netMinor, a.netMinor) || compare(a.name.toLowerCase(), b.name.toLowerCase()) || compare(a.name, b.name) || compare(a.accountId, b.accountId));
  const positive = all.filter(row => row.netMinor > 0n);
  positive.forEach((row, index) => {
    row.position = index > 0 && row.netMinor === positive[index - 1].netMinor ? positive[index - 1].position : index + 1;
    row.tied = row.netMinor === positive[index - 1]?.netMinor || row.netMinor === positive[index + 1]?.netMinor;
  });
  return { scope: { ...scope }, completeness: 'complete', counts: { positive: positive.length, total: all.length }, top: positive.slice(0, limit), own: all.find(row => row.accountId === ownId) ?? null };
}
export function validateSnapshot(snapshot, expected) {
  if (!snapshot || snapshot.completeness !== 'complete' || !snapshot.scope || !snapshot.counts || !Array.isArray(snapshot.top)) return false;
  if (Object.keys(expected).some(key => snapshot.scope[key] !== expected[key])) return false;
  const { positive, total } = snapshot.counts;
  const own = snapshot.own;
  const validOwn = own === null || total > 0 && own && typeof own.netMinor === 'bigint' && (own.netMinor > 0n ? Number.isSafeInteger(own.position) && own.position > 0 && own.position <= positive : own.position === null);
  return Boolean(validOwn && Number.isSafeInteger(positive) && Number.isSafeInteger(total) && positive >= 0 && total >= positive && positive >= snapshot.top.length && new Set(snapshot.top.map(row => row.accountId)).size === snapshot.top.length && snapshot.top.every(row => typeof row.netMinor === 'bigint' && row.netMinor > 0n && Number.isSafeInteger(row.position) && row.position > 0 && row.position <= positive && (!own || row.accountId !== own.accountId || row.netMinor === own.netMinor && row.position === own.position)));
}
export function createRankingStore({ read, scope, ownId }) {
  const cache = new Map(), listeners = new Set();
  let token = 0, pending = null;
  let state = { scope, snapshot: null, status: 'idle', lastSuccess: null };
  const publish = patch => { state = { ...state, ...patch }; listeners.forEach(listener => listener(state)); };
  async function load() {
    const key = scopeKey(state.scope);
    if (pending?.key === key) return pending.promise;
    const selection = state.scope, requestToken = ++token, saved = cache.get(key);
    publish({ status: 'loading', snapshot: saved ?? null, lastSuccess: saved?.scope.cutoff ?? null });
    // Start the reader synchronously: redundant actions see the same pending request.
    let response;
    try { response = Promise.resolve(read(selection, ownId)); }
    catch (error) { response = Promise.reject(error); }
    const promise = (async () => {
      try {
        const snapshot = await response;
        if (requestToken !== token) return;
        if (!validateSnapshot(snapshot, selection)) throw new Error('Incomplete or mismatched read');
        cache.set(key, snapshot);
        publish({ snapshot, status: 'ready', lastSuccess: snapshot.scope.cutoff });
      } catch {
        if (requestToken !== token) return;
        publish({ snapshot: saved ?? null, status: saved ? 'stale' : 'unavailable', lastSuccess: saved?.scope.cutoff ?? null });
      } finally {
        if (requestToken === token) pending = null;
      }
    })();
    pending = { key, promise };
    return promise;
  }
  return {
    get state() { return state; },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    load,
    select(selection) {
      if (scopeKey(selection) === scopeKey(state.scope)) return pending?.promise;
      ++token; pending = null;
      const saved = cache.get(scopeKey(selection));
      publish({ scope: selection, snapshot: saved ?? null, status: 'idle', lastSuccess: saved?.scope.cutoff ?? null });
      return load();
    },
    refresh(selection = state.scope) { if (!pending) publish({ scope: selection }); return load(); },
  };
}
