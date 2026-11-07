import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSnapshotAgeWindow} from '../../deployment/benchmark/culebreo-age-window.mjs';

// Exact numeric projection of the archived peer window, not expectations made
// by this helper. Source/hash and the omitted-history limits are in the receipt.
const recorded = JSON.parse(readFileSync(new URL('./fixtures/culebreo-peer-snapshot-age-4586e36.json', import.meta.url), 'utf8'));
const withoutOrdinals = row => row.filter((_, i) => i !== 3 && i !== 4);
const oneDecimal = value => Number(value.toFixed(1));

test('archived peer context detects the first age crossing and retains its independent numeric split', () => {
  assert.equal(recorded.threshold_ms, 222);
  assert.deepEqual(recorded.records.map(row => row[0]), [1, 1, 2, 2, 3, 5, 4]);
  const window = createSnapshotAgeWindow();
  for (const row of recorded.records) {
    // kind,status,source,arrivalOrdinal,drawOrdinal,elapsed,arrival,clear,completion.
    const [kind, status, source, , , elapsed, arrival, clear, completion] = row;
    assert.equal(status, 1, 'this retained context contains accepted running observations');
    if (kind === 1 || kind === 5) window.arrival({status: 'running', elapsed_ms: elapsed}, arrival, source, true);
    else window.draw(elapsed, arrival, completion, clear);
    if (kind === 2) assert.equal(window.report().crossing_total, 0, 'the retained preceding draws are below the ceiling');
  }
  const actual = window.report();
  assert.deepEqual(actual.records.map(withoutOrdinals), recorded.records.map(withoutOrdinals));
  assert.deepEqual(actual.crossing_split_ms, recorded.crossing_split_ms);
  assert.deepEqual(actual.bracketing_arrival_deltas_ms, recorded.bracketing_arrival_deltas_ms);
  assert.deepEqual(Object.values(actual.crossing_split_ms).map(oneDecimal), [255.4, 255.1, 0.3]);
  assert.equal(oneDecimal(actual.records.at(-1)[8] - actual.records.at(-1)[6]), 11.3);
  assert.ok(actual.crossing_split_ms.before_clear > recorded.threshold_ms);
  for (const key of ['threshold_ms', 'record_limit', 'missing_prior_arrivals', 'missing_prior_draws',
    'missing_clear_boundaries', 'next_observation_missing', 'next_draw_missing', 'unfinished', 'dropped_records']) {
    assert.equal(actual[key], recorded[key], key);
  }
  assert.equal(actual.crossing_total, 1, 'only one crossing draw is retained in these seven rows');
  assert.equal(recorded.crossing_total, 2, 'the archive retains the distinct whole-window count');
  assert.equal(recorded.records.at(-1)[4] - recorded.records[4][4], 2, 'an intervening draw is absent from the retained context');
});

test('independent strict boundary and unavailable-context controls do not create a false complete window', () => {
  const window = createSnapshotAgeWindow();
  window.arrival({status: 'running', elapsed_ms: 0}, 10, 1, true);
  window.draw(0, 10, 232, 231);
  assert.equal(window.report().crossing_total, 0, '222 equality does not cross the strict ceiling');
  window.draw(0, 10, 232.125, -1);
  const actual = window.report();
  assert.equal(actual.crossing_total, 1, '222.125 exceeds the ceiling');
  assert.deepEqual(actual.crossing_split_ms, {age: 222.125, before_clear: null, clear_to_completion: null});
  assert.equal(actual.missing_prior_arrivals, 1);
  assert.equal(actual.missing_prior_draws, 1);
  assert.equal(actual.missing_clear_boundaries, 1);
  assert.equal(actual.next_observation_missing, true);
  assert.equal(actual.next_draw_missing, true);
  assert.equal(actual.unfinished, true);
  assert.equal(actual.bracketing_arrival_deltas_ms, null);
});
