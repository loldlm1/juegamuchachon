// Private first-crossing context only. All times are existing browser monotonic
// stamps, never a server-clock subtraction, network latency or presentation time.
export function createSnapshotAgeWindow() {
  // kind,status,source,arrivalOrdinal,drawOrdinal,publicElapsed,arrivalAt,clearStart,completion.
  // -1 is explicitly missing. Reuse four slots until the first crossing.
  const arrival0 = Array(9).fill(-1), arrival1 = Array(9).fill(-1);
  const draw0 = Array(9).fill(-1), draw1 = Array(9).fill(-1);
  let arrivals = 0, draws = 0, crossingTotal = 0, missingClear = 0;
  let records = null, crossing = null, nextObservation = null, nextDraw = null;
  let missingArrivals = 2, missingDraws = 2;
  const copy = (to, from) => {for (let i = 0; i < 9; i++) to[i] = from[i];};
  const sourceEnum = value => value === 1 || value === 2 || value === 3 ? value : 0;
  const statusEnum = value => value === 'running' ? 1 : value === 'pending_settlement' ? 2 : value === 'settled' ? 3 : value === 'interrupted' ? 4 : value === 'refunded' ? 5 : 0;
  function arrival(state, at, source, accepted) {
    const status = statusEnum(state?.status);
    if (!status || !Number.isFinite(at) || at < 0) return;
    if (accepted) arrivals++;
    if (records) {
      if (!nextObservation && at >= crossing[8] && (accepted || status !== 1)) {
        nextObservation = [accepted ? 5 : 6, status, sourceEnum(source), arrivals, 0,
          Number.isFinite(state.elapsed_ms) && state.elapsed_ms >= 0 ? state.elapsed_ms : -1, at, -1, -1];
        records.push(nextObservation);
      }
      return;
    }
    if (!accepted) return;
    copy(arrival0, arrival1);
    arrival1[0] = 1; arrival1[1] = 1; arrival1[2] = sourceEnum(source); arrival1[3] = arrivals; arrival1[4] = 0;
    arrival1[5] = state.elapsed_ms; arrival1[6] = at; arrival1[7] = -1; arrival1[8] = -1;
  }
  function draw(elapsed, arrived, completed, started) {
    draws++;
    const clearValid = Number.isFinite(started) && started >= arrived && started <= completed;
    if (!clearValid) missingClear++;
    const age = completed - arrived;
    if (age > 222) crossingTotal++;
    if (records) {
      if (nextObservation && !nextDraw && completed >= nextObservation[6]) {
        nextDraw = [4,1,0,arrivals,draws,elapsed,arrived,clearValid ? started : -1,completed];
        records.push(nextDraw);
      }
      return;
    }
    if (age > 222) {
      records = [];
      if (arrivals > 1) records.push([...arrival0]);
      if (arrivals > 0) records.push([...arrival1]);
      if (draws > 2) records.push([...draw0]);
      if (draws > 1) records.push([...draw1]);
      missingArrivals = Math.max(0, 2 - arrivals); missingDraws = Math.max(0, 3 - draws);
      crossing = [3,1,0,arrivals,draws,elapsed,arrived,clearValid ? started : -1,completed];
      records.push(crossing);
      return;
    }
    copy(draw0, draw1);
    draw1[0] = 2; draw1[1] = 1; draw1[2] = 0; draw1[3] = arrivals; draw1[4] = draws;
    draw1[5] = elapsed; draw1[6] = arrived; draw1[7] = clearValid ? started : -1; draw1[8] = completed;
  }
  return {arrival, draw, report() {
    return {threshold_ms: 222, record_limit: 7, crossing_total: crossingTotal, records: records ? records.map(r => [...r]) : [],
      missing_prior_arrivals: missingArrivals, missing_prior_draws: missingDraws, missing_clear_boundaries: missingClear,
      next_observation_missing: Boolean(records && !nextObservation), next_draw_missing: Boolean(records && !nextDraw),
      unfinished: Boolean(records && (!nextObservation || !nextDraw)), dropped_records: 0,
      crossing_split_ms: crossing ? {age: crossing[8] - crossing[6], before_clear: crossing[7] < 0 ? null : crossing[7] - crossing[6],
        clear_to_completion: crossing[7] < 0 ? null : crossing[8] - crossing[7]} : null,
      bracketing_arrival_deltas_ms: nextObservation?.[0] === 5 ? {browser: nextObservation[6] - crossing[6], public_elapsed: nextObservation[5] - crossing[5]} : null};
  }};
}
