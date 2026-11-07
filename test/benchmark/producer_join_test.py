import contextlib
import copy
import importlib.util
import io
import json
import os
from pathlib import Path
import struct
import tempfile
import unittest


spec = importlib.util.spec_from_file_location(
    'producer_join', Path(__file__).parents[2] / 'deployment/benchmark/producer_join.py')
join = importlib.util.module_from_spec(spec)
spec.loader.exec_module(join)

SOURCE = 'a' * 40
BASE = '4586e36a4ef6852eae0d994443669f18c11010bf'
BINDING = 'b' * 64
MISSING = (1 << 64) - 1


def window():
    return {'threshold_ms': 222, 'record_limit': 7, 'crossing_total': 3,
            'records': [[1, 1, 1, 1, 0, 0, 0, -1, -1],
                        [1, 1, 1, 2, 0, 50, 50, -1, -1],
                        [2, 1, 0, 1, 1, 0, 0, 10, 20],
                        [2, 1, 0, 2, 2, 50, 50, 55, 60],
                        [3, 1, 0, 2, 3, 50, 50, 302.9, 305.4],
                        [5, 1, 1, 3, 0, 100, 310, -1, -1],
                        [4, 1, 0, 3, 4, 100, 310, 315, 320]],
            'missing_prior_arrivals': 0, 'missing_prior_draws': 0,
            'missing_clear_boundaries': 0, 'next_observation_missing': False,
            'next_draw_missing': False, 'unfinished': False, 'dropped_records': 0,
            'diagnostic_errors': 0,
            'crossing_split_ms': {'age': 255.4, 'before_clear': 252.9,
                                  'clear_to_completion': 2.5},
            'bracketing_arrival_deltas_ms': {'browser': 260, 'public_elapsed': 50}}


def context():
    return {'schema': 'jm-producer-context-v1', 'source': SOURCE, 'base': BASE,
            'binding': BINDING, 'run': {'duration_ms': 300000,
            'saved_elapsed_ms': 300000, 'actual_gameplay_ms': 300000,
            'native_clock': True, 'completed': True},
            'roles': {'main': window(), 'peer': window()}}


def header(role, count):
    capacity = 20480 if role == 'native' else 8192
    result = {'schema': 'jm-producer-capture-v1', 'role': role, 'source': SOURCE,
              'base': BASE, 'binding': BINDING, 'capacity': capacity,
              'row_bytes': 24, 'header_bytes': 4096,
              'attempted': count, 'stored': count, 'overflow': 0, 'missing': 0,
              'errors': 0, 'saturation': 0, 'complete': True, 'unfinished': False,
              'quantum_us': 1, 'tick_quantum_us': 1000,
              'backing_bytes': capacity * 24 + (40 if role == 'native' else 0)}
    if role == 'native':
        result.update(control_backing_bytes=552, data_payload_bytes=491520,
                      control_payload_bytes=512)
    return result


def packed(rows, role, changes=None):
    meta = header(role, len(rows))
    meta.update(changes or {})
    raw = json.dumps(meta, separators=(',', ':')).encode()
    return raw.ljust(4096, b' ') + b''.join(struct.pack('<QQQ',
        elapsed << 32 | ordinal << 12 | flags << 6 | slot << 4 | kind, one, two)
        for ordinal, (kind, slot, elapsed, one, two, flags) in enumerate(rows, 1))


def rows(mode='silence'):
    later = 300000 if mode == 'silence' else 100000
    native = [(1, 0, 0, 0, 0, 0), (1, 0, 50, 50000, 50000, 0)]
    for slot in (1, 2):
        native.extend([(2, slot, 50, 51000, 3, 0),
                       (3, slot, 50, 51200, 51300, 1)])
    native.append((1, 0, 100, later, 100000, 0))
    for slot in (1, 2):
        native.extend([(2, slot, 100, later + 1000, 5, 0),
                       (3, slot, 100, 301200, 301300, 1),
                       (7, slot, 300000, MISSING, MISSING, 16)])
    browsers = {role: [(8, slot, 0, 0, 100, 1),
                      (8, slot, 50, 49900, 50100, 1),
                      (8, slot, 100, 309900, 310100, 1),
                      (8, slot, 300000, 300000000, 300000100, 16)]
                for role, slot in [('main', 1), ('peer', 2)]}
    return {'native': native, **browsers}


class ProducerJoinTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='jm-producer-join-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def write(self, role, data):
        path = self.root / (role + '.bin')
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, 'wb') as stream:
            stream.write(data)
        return path

    def analyze(self, data=None, ctx=None, changes=None, raw=None, source=SOURCE):
        data = copy.deepcopy(data or rows())
        paths = [self.write(role, (raw or {}).get(role,
                 packed(data[role], role, (changes or {}).get(role))))
                 for role in ('native', 'main', 'peer')]
        supplied = json.dumps(context() if ctx is None else ctx).encode()
        return join.analyze(*paths, supplied, source)

    def assert_inconclusive(self, result, reason=None):
        self.assertEqual(result['attribution'], 'inconclusive')
        if reason:
            self.assertEqual(result['reason'], reason)

    def test_silence_and_channel_queue_have_same_browser_age_and_distinct_native_evidence(self):
        silence, queued = self.analyze(rows('silence')), self.analyze(rows('queue'))
        self.assertEqual(silence['attribution'], 'attributed')
        first, second = [item['roles']['peer']['components'] for item in (silence, queued)]
        self.assertEqual(first['first_crossing_age_us'], 255400)
        self.assertEqual(second['first_crossing_age_us'], 255400)
        self.assertEqual(first['native_tick_interval_us'], 250000)
        self.assertEqual(second['native_tick_interval_us'], 50000)
        self.assertEqual(first['native_send_interval_us'], 250000)
        self.assertEqual(second['native_send_interval_us'], 50000)
        self.assertEqual(first['native_queue_us'], [200, 200])
        self.assertEqual(second['native_queue_us'], [200, 200200])
        self.assertEqual(first['native_handler_us'], [100, 100])
        self.assertEqual(first['native_send_mailbox_count'], [3, 5])
        self.assertEqual(first['browser_entry_interval_us'], 260000)
        self.assertEqual(first['browser_entry_to_probe_us'], [200, 200])
        self.assertEqual(first['post_channel_gap'], 'transport_and_dispatch_unseparated')

    def test_first_crossing_is_not_replaced_by_later_count_or_worst_age(self):
        ctx = context()
        ctx['roles']['peer']['crossing_total'] = 9
        result = self.analyze(ctx=ctx)
        self.assertEqual(result['roles']['peer']['components']['first_crossing_age_us'], 255400)
        self.assertEqual(result['roles']['peer']['crossing_total'], 9)

    def test_no_crossing_remains_inconclusive(self):
        ctx = context()
        ctx['roles']['peer'].update(crossing_total=0, records=[], crossing_split_ms=None,
                                   bracketing_arrival_deltas_ms=None,
                                   missing_prior_arrivals=2, missing_prior_draws=2)
        result = self.analyze(ctx=ctx)
        self.assert_inconclusive(result)
        self.assertEqual(result['roles']['peer']['reason'], 'no_crossing')

    def test_provided_natural_run_proof_is_required_and_never_inferred_from_headers(self):
        for key, value in [('duration_ms', 299999), ('saved_elapsed_ms', 299999),
                           ('actual_gameplay_ms', 299999), ('native_clock', False),
                           ('completed', False)]:
            with self.subTest(key=key):
                ctx = context()
                ctx['run'][key] = value
                result = self.analyze(ctx=ctx)
                self.assertTrue(result['structural_capture_valid'])
                self.assertFalse(result['provided_run_evidence_valid'])
                self.assert_inconclusive(result, 'run_evidence_unavailable')
        ctx = context()
        del ctx['run']['actual_gameplay_ms']
        self.assert_inconclusive(self.analyze(ctx=ctx), 'run_evidence_unavailable')

    def test_selected_offered_and_saved_durations_must_both_be_exactly_300000(self):
        for offered, saved in [(300001, 300001), (300001, 300000),
                               (300000, 300001), (300001, 300002)]:
            with self.subTest(offered=offered, saved=saved):
                ctx = context()
                ctx['run'].update(duration_ms=offered, saved_elapsed_ms=saved,
                                  actual_gameplay_ms=max(offered, saved))
                result = self.analyze(ctx=ctx)
                self.assertTrue(result['structural_capture_valid'])
                self.assertFalse(result['provided_run_evidence_valid'])
                self.assert_inconclusive(result, 'run_evidence_unavailable')

    def test_actual_gameplay_may_exceed_the_exact_saved_and_offered_duration(self):
        ctx = context()
        ctx['run']['actual_gameplay_ms'] = 300001
        self.assertEqual(self.analyze(ctx=ctx)['attribution'], 'attributed')

    def test_delivery_can_reserve_before_send_when_native_stamps_are_causal(self):
        data = rows()
        for offset in (2, 4, 7, 10):
            data['native'][offset], data['native'][offset + 1] = (
                data['native'][offset + 1], data['native'][offset])
        result = self.analyze(data)
        self.assertEqual(result['attribution'], 'attributed')
        self.assertEqual(result['roles']['peer']['components'],
                         self.analyze()['roles']['peer']['components'])

    def test_per_kind_native_streams_remain_ordered_unique_and_stamp_causal(self):
        for kind in (2, 3):
            with self.subTest(kind=kind):
                data = rows()
                indices = [i for i, r in enumerate(data['native'])
                           if r[0] == kind and r[1] == 2]
                a, b = indices
                data['native'][a], data['native'][b] = data['native'][b], data['native'][a]
                self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'ambiguous_rows')
                data = rows()
                data['native'].insert(a, data['native'][a])
                self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'ambiguous_rows')
        data = rows()
        data['native'][5] = (3, 2, 50, 50999, 51300, 1)
        self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'ambiguous_rows')
        data['native'][5] = (3, 2, 50, 51200, 51199, 1)
        self.assertFalse(self.analyze(data)['structural_capture_valid'])

    def test_incomplete_capture_counters_are_preserved_without_invented_sum(self):
        for changes in [{'complete': False, 'unfinished': True, 'attempted': 19,
                         'overflow': 3, 'missing': 2, 'errors': 1},
                        {'complete': False, 'saturation': 1}]:
            result = self.analyze(changes={'native': changes})
            self.assertTrue(result['structural_capture_valid'])
            self.assert_inconclusive(result, 'incomplete_capture')

    def test_complete_header_count_arithmetic_and_types_are_strict(self):
        for changes in [{'attempted': 99}, {'stored': 99}, {'errors': 1},
                        {'overflow': 1}, {'missing': 1}, {'saturation': 1},
                        {'unfinished': True}, {'stored': True}, {'capacity': 1},
                        {'row_bytes': 8}, {'header_bytes': 1}, {'complete': 1},
                        {'attempted': -1}, {'attempted': MISSING + 1},
                        {'quantum_us': 2}, {'tick_quantum_us': 1},
                        {'data_payload_bytes': 3}, {'control_payload_bytes': 1},
                        {'backing_bytes': 1}]:
            with self.subTest(changes=changes):
                self.assertFalse(self.analyze(changes={'native': changes})['structural_capture_valid'])

    def test_optional_role_memory_keys_are_allowlisted(self):
        self.assertEqual(self.analyze()['attribution'], 'attributed')
        self.assertFalse(self.analyze(changes={'peer': {'control_backing_bytes': 512}})
                         ['structural_capture_valid'])

    def test_source_base_binding_roles_and_unknown_headers_fail_closed(self):
        for changes in [{'source': 'c' * 40}, {'source': 'Z' * 40},
                        {'base': 'd' * 40}, {'binding': 'c' * 64},
                        {'role': 'main'}, {'schema': 'arbitrary-private-content'},
                        {'secret-path': '/private/token?password=example'}]:
            with self.subTest(changes=changes):
                self.assertFalse(self.analyze(changes={'native': changes})['structural_capture_valid'])
        self.assertFalse(self.analyze(source='invalid')['structural_capture_valid'])

    def test_byte_limits_are_checked_before_json_or_row_decoding(self):
        for raw in [b'X' * 4095, b'X' * (4096 + 20480 * 24 + 1),
                    b'X' * 4096, b'\xff' * 4096]:
            with self.subTest(length=len(raw)):
                self.assertFalse(self.analyze(raw={'native': raw})['structural_capture_valid'])
        result = self.analyze(raw={'main': packed(rows()['main'], 'main') + b'x'})
        self.assertFalse(result['structural_capture_valid'])

    def test_duplicate_json_keys_and_nonspace_padding_are_refused(self):
        raw = packed(rows()['native'], 'native')
        original = raw[:4096].rstrip(b' ')
        repeated = b'{"role":"native",' + original[1:]
        for altered in [repeated.ljust(4096, b' ') + raw[4096:],
                        original + b'\n' + b' ' * (4095 - len(original)) + raw[4096:]]:
            self.assertFalse(self.analyze(raw={'native': altered})['structural_capture_valid'])

    def test_committed_ordinals_kinds_slots_and_required_times_are_validated(self):
        raw = bytearray(packed(rows()['native'], 'native'))
        for offset, replacement in [(4096, 0), (4096, 1 << 12 | 9),
                                    (4096, 2 << 12 | 1), (4096 + 8, MISSING)]:
            corrupt = bytearray(raw)
            struct.pack_into('<Q', corrupt, offset, replacement)
            self.assertFalse(self.analyze(raw={'native': bytes(corrupt)})['structural_capture_valid'])
        data = rows()
        data['peer'][0] = (8, 1, 0, 0, 100, 1)
        self.assertFalse(self.analyze(data)['structural_capture_valid'])

    def test_old_duplicate_unknown_and_reordered_rows_do_not_join(self):
        for flag in (2, 4, 8, 32):
            data = rows()
            data['peer'][1] = (*data['peer'][1][:-1], flag)
            self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'ambiguous_rows')
        data = rows()
        data['peer'][1], data['peer'][2] = data['peer'][2], data['peer'][1]
        self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'ambiguous_rows')
        data = rows()
        data['peer'].insert(2, data['peer'][1])
        self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'ambiguous_rows')
        data = rows()
        data['native'][2] = (2, 3, 50, 51000, 3, 0)
        self.assert_inconclusive(self.analyze(data))

    def test_missing_or_ambiguous_join_and_untimed_reply_are_unknown(self):
        data = rows()
        data['native'] = [r for r in data['native'] if not (r[0] == 2 and r[1] == 2 and r[2] == 100)]
        self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'join_missing')
        data = rows()
        data['native'].insert(6, (2, 2, 50, 51001, 0, 0))
        self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'ambiguous_rows')
        data = rows()
        data['native'].insert(6, (5, 2, 50, MISSING, MISSING, 0))
        self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'untimed_origin')

    def test_terminal_suffix_is_required_but_may_have_old_flag(self):
        data = rows()
        data['peer'].pop()
        self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'terminal_missing')
        data = rows()
        data['native'] = [r for r in data['native'] if not (r[0] == 7 and r[1] == 2)]
        self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'terminal_missing')
        data = rows()
        data['peer'][-1] = (*data['peer'][-1][:-1], 18)
        self.assertEqual(self.analyze(data)['attribution'], 'attributed')
        data['native'][-1] = (3, 2, 300000, 300000000, 300000100, 17)
        self.assertEqual(self.analyze(data)['attribution'], 'attributed')

    def test_missing_window_prefix_suffix_diagnostics_and_delayed_collection_are_inconclusive(self):
        for changes in [{'missing_prior_arrivals': 1}, {'missing_prior_draws': 1},
                        {'missing_clear_boundaries': 1}, {'next_observation_missing': True},
                        {'next_draw_missing': True}, {'unfinished': True},
                        {'dropped_records': 1}, {'diagnostic_errors': 1}]:
            ctx = context()
            ctx['roles']['peer'].update(changes)
            self.assertEqual(self.analyze(ctx=ctx)['roles']['peer']['reason'], 'window_incomplete')
        ctx = context()
        del ctx['roles']['peer']['diagnostic_errors']
        self.assert_inconclusive(self.analyze(ctx=ctx), 'context_invalid')

    def test_window_rows_splits_strict_threshold_and_order_are_checked(self):
        for mutate in [lambda w: w['records'][4].__setitem__(8, 272),
                       lambda w: w['records'][4].__setitem__(5, 51),
                       lambda w: w['records'][5].__setitem__(6, 300),
                       lambda w: w['records'].append(w['records'][4]),
                       lambda w: w['records'][4].__setitem__(6, float('nan')),
                       lambda w: w.__setitem__('threshold_ms', 221),
                       lambda w: w['crossing_split_ms'].__setitem__('age', 281.2)]:
            ctx = context()
            mutate(ctx['roles']['peer'])
            self.assert_inconclusive(self.analyze(ctx=ctx))

    def test_clock_origins_are_never_compared_or_subtracted(self):
        data = rows()
        for role in ('main', 'peer'):
            data[role] = [(k, s, e, a + 900000000, b + 900000000, f)
                          for k, s, e, a, b, f in data[role]]
        self.assertEqual(self.analyze(data)['roles']['peer']['components'],
                         self.analyze()['roles']['peer']['components'])

    def test_context_byte_bound_invalid_types_and_privacy_safe_cli(self):
        native, main, peer = [self.write(role, packed(rows()[role], role))
                              for role in ('native', 'main', 'peer')]
        for ctx in [b'x' * 16385, b'{}', b'[]', b'{"secret":"private payload"}']:
            result = join.analyze(native, main, peer, ctx, SOURCE)
            self.assert_inconclusive(result, 'context_invalid')
            self.assertNotIn('private', json.dumps(result))
        ctx_path = self.write('context', json.dumps(context()).encode())
        with contextlib.redirect_stdout(io.StringIO()) as output:
            self.assertEqual(join.main([str(native), str(main), str(peer), str(ctx_path), SOURCE]), 0)
        self.assertEqual(json.loads(output.getvalue())['attribution'], 'attributed')
        for arguments in [[], ['/private/token?password=example']]:
            with contextlib.redirect_stdout(io.StringIO()) as output:
                self.assertEqual(join.main(arguments), 2)
            self.assertNotIn('private', output.getvalue())

    def test_missing_files_symlinks_and_context_binding_never_echo_input(self):
        native, main, peer = [self.write(role, packed(rows()[role], role))
                              for role in ('native', 'main', 'peer')]
        linked = self.root / 'private-token-link'
        linked.symlink_to(native)
        for path in [linked, self.root / 'private-missing', self.root]:
            result = join.analyze(path, main, peer, json.dumps(context()).encode(), SOURCE)
            self.assertFalse(result['structural_capture_valid'])
            self.assertNotIn('private', json.dumps(result))
        for key, value in [('binding', 'c' * 64), ('source', 'c' * 40),
                           ('base', 'c' * 40), ('secret', 'raw-private-payload')]:
            ctx = context()
            ctx[key] = value
            self.assert_inconclusive(self.analyze(ctx=ctx))

    def test_terminal_names_unknown_or_error_flags_do_not_prove_a_suffix(self):
        for flags in (0, 8, 32, 16 | 8, 16 | 32):
            data = rows()
            data['native'][-1] = (*data['native'][-1][:-1], flags)
            self.assertEqual(self.analyze(data)['roles']['peer']['reason'], 'terminal_missing')
            data = rows()
            data['peer'][-1] = (*data['peer'][-1][:-1], flags)
            self.assert_inconclusive(self.analyze(data))

    def test_delayed_collection_and_inconsistent_window_counts_never_join(self):
        data = rows()
        data['peer'].pop(0)
        self.assert_inconclusive(self.analyze(data))
        for mutate in [lambda w: w['records'].pop(0),
                       lambda w: w['records'][2].__setitem__(4, 2),
                       lambda w: w['records'][4].__setitem__(3, 7),
                       lambda w: w['records'][5].__setitem__(2, 2)]:
            ctx = context()
            mutate(ctx['roles']['peer'])
            self.assert_inconclusive(self.analyze(ctx=ctx))

    def test_huge_json_numbers_nonterminal_slots_and_reversed_due_times_are_bounded(self):
        ctx = context()
        ctx['roles']['peer']['records'][0][6] = 10 ** 500
        self.assert_inconclusive(self.analyze(ctx=ctx))
        data = rows()
        data['native'][2] = (2, 0, 50, 51000, 3, 0)
        self.assertFalse(self.analyze(data)['structural_capture_valid'])
        data = rows()
        data['native'][6] = (1, 0, 100, 300000, 1000, 0)
        self.assert_inconclusive(self.analyze(data))

    def test_maximum_sized_files_are_bounded_and_output_stays_small(self):
        data = {'native': [(1, 0, n, n * 1000, n * 1000, 0)
                           for n in range(20480)]}
        for role, slot in [('main', 1), ('peer', 2)]:
            data[role] = [(8, slot, n, n * 1000, n * 1000, 1)
                          for n in range(8192)]
        result = self.analyze(data)
        self.assertTrue(result['structural_capture_valid'])
        self.assert_inconclusive(result)
        self.assertLess(len(json.dumps(result)), 2048)
        for role in ('native', 'main', 'peer'):
            overflowing = copy.deepcopy(data)
            overflowing[role].append(data[role][-1])
            self.assertFalse(self.analyze(overflowing)['structural_capture_valid'])

    def test_terminal_next_observation_remains_untimed_and_missing_draw_is_incomplete(self):
        ctx = context()
        ctx['roles']['peer']['records'].pop()
        self.assertEqual(self.analyze(ctx=ctx)['roles']['peer']['reason'], 'window_incomplete')
        ctx = context()
        ctx['roles']['peer']['records'][5] = [6, 3, 1, 2, 0, 300000, 310, -1, -1]
        ctx['roles']['peer']['bracketing_arrival_deltas_ms'] = None
        self.assertEqual(self.analyze(ctx=ctx)['roles']['peer']['reason'], 'untimed_origin')
        data = rows()
        data['native'][8] = (3, 1, 100, 300900, 301300, 1)
        self.assertEqual(self.analyze(data)['roles']['main']['reason'], 'ambiguous_rows')

    def test_context_draw_order_and_next_snapshot_must_be_consistent(self):
        for mutate in [lambda w: w['records'][2].__setitem__(8, 200),
                       lambda w: w['records'][6].__setitem__(5, 50),
                       lambda w: w['records'][6].__setitem__(6, 50)]:
            ctx = context()
            mutate(ctx['roles']['peer'])
            self.assert_inconclusive(self.analyze(ctx=ctx))


if __name__ == '__main__':
    unittest.main()
