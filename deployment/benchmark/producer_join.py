"""Bounded offline joins of private producer captures and FIRST age windows.

This validates supplied run evidence; it cannot prove that gameplay occurred.
Attribution means joined evidence components, never a causal or quality verdict.
Native and browser clock origins are deliberately never compared.
"""

import json
import math
import os
import re
import stat
import struct
import sys


BASE = '4586e36a4ef6852eae0d994443669f18c11010bf'
HEADER_BYTES = 4096
ROW_BYTES = 24
CONTEXT_BYTES = 16384
TOTAL_BYTES = 1048576
MISSING = (1 << 64) - 1
MAX_SAFE = (1 << 53) - 1
CAPACITIES = {'native': 20480, 'main': 8192, 'peer': 8192}
COMMON = frozenset(('schema', 'role', 'source', 'base', 'binding', 'capacity',
                    'row_bytes', 'header_bytes', 'attempted', 'stored', 'overflow',
                    'missing', 'errors', 'saturation', 'complete', 'unfinished'))
MEMORY = frozenset(('backing_bytes', 'quantum_us', 'tick_quantum_us'))
NATIVE_MEMORY = frozenset(('control_backing_bytes', 'data_payload_bytes',
                           'control_payload_bytes'))
COUNTERS = ('attempted', 'stored', 'overflow', 'missing', 'errors', 'saturation')
WINDOW_KEYS = frozenset(('threshold_ms', 'record_limit', 'crossing_total', 'records',
    'missing_prior_arrivals', 'missing_prior_draws', 'missing_clear_boundaries',
    'next_observation_missing', 'next_draw_missing', 'unfinished', 'dropped_records',
    'diagnostic_errors', 'crossing_split_ms', 'bracketing_arrival_deltas_ms'))
RUN_KEYS = frozenset(('duration_ms', 'saved_elapsed_ms', 'actual_gameplay_ms',
                       'native_clock', 'completed'))


class Invalid(ValueError):
    """Only fixed internal reason codes escape parsing; never input content."""


def _require(condition, reason):
    if not condition:
        raise Invalid(reason)


def _integer(value, maximum=MISSING):
    return type(value) is int and 0 <= value <= maximum


def _number(value):
    return (type(value) in (int, float) and -1 <= value <= MAX_SAFE
            and math.isfinite(value))


def _hex(value, length):
    return type(value) is str and re.fullmatch('[0-9a-f]{%d}' % length, value) is not None


def _pairs(pairs):
    result = {}
    for key, value in pairs:
        _require(key not in result, 'json_invalid')
        result[key] = value
    return result


def _constant(_value):
    raise Invalid('json_invalid')


def _json(raw, padded=False):
    try:
        decoder = json.JSONDecoder(object_pairs_hook=_pairs, parse_constant=_constant)
        decoded = raw.decode('utf-8')
        value, end = decoder.raw_decode(decoded)
        tail = decoded[end:]
        _require(all(char == ' ' for char in tail) if padded else not tail.strip(),
                 'json_invalid')
        return value
    except (UnicodeError, ValueError, RecursionError, OverflowError):
        raise Invalid('json_invalid') from None


def _read(path, limit):
    try:
        descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        with os.fdopen(descriptor, 'rb') as stream:
            info = os.fstat(stream.fileno())
            _require(stat.S_ISREG(info.st_mode), 'file_invalid')
            _require(info.st_size <= limit, 'bytes_exceeded')
            raw = stream.read(limit + 1)
            _require(len(raw) <= limit and len(raw) == info.st_size, 'bytes_exceeded')
            return raw
    except (OSError, TypeError, ValueError) as error:
        if isinstance(error, Invalid):
            raise
        raise Invalid('file_invalid') from None


def _capture(raw, role, expected_source):
    _require(len(raw) >= HEADER_BYTES, 'header_invalid')
    header = _json(raw[:HEADER_BYTES], padded=True)
    _require(type(header) is dict, 'header_invalid')
    allowed = COMMON | MEMORY | (NATIVE_MEMORY if role == 'native' else frozenset())
    _require(COMMON <= header.keys() <= allowed, 'header_invalid')
    _require(header['schema'] == 'jm-producer-capture-v1' and header['role'] == role,
             'header_invalid')
    _require(_hex(header['source'], 40) and header['source'] == expected_source
             and header['base'] == BASE and _hex(header['binding'], 64), 'binding_mismatch')
    _require(type(header['capacity']) is int and header['capacity'] == CAPACITIES[role]
             and type(header['row_bytes']) is int and header['row_bytes'] == ROW_BYTES
             and type(header['header_bytes']) is int and header['header_bytes'] == HEADER_BYTES,
             'header_invalid')
    _require(all(_integer(header[key]) for key in COUNTERS), 'header_invalid')
    _require(type(header['complete']) is bool and type(header['unfinished']) is bool,
             'header_invalid')
    _require(header['stored'] <= CAPACITIES[role] and header['stored'] <= header['attempted'],
             'count_invalid')
    if header['complete']:
        _require(header['attempted'] == header['stored'] and not header['unfinished']
                 and all(header[key] == 0 for key in ('overflow', 'missing', 'errors', 'saturation')),
                 'count_invalid')
    _require(len(raw) == HEADER_BYTES + header['stored'] * ROW_BYTES, 'count_invalid')
    for key in ('quantum_us', 'tick_quantum_us'):
        if key in header:
            _require(type(header[key]) is int and header[key] == (1 if key == 'quantum_us' else 1000),
                     'header_invalid')
    for key in ('backing_bytes', 'control_backing_bytes'):
        if key in header:
            minimum = CAPACITIES[role] * ROW_BYTES if key == 'backing_bytes' else 512
            _require(_integer(header[key], TOTAL_BYTES) and header[key] >= minimum
                     and (role == 'native' or header[key] == minimum), 'header_invalid')
    for key, expected in [('data_payload_bytes', 491520), ('control_payload_bytes', 512)]:
        if key in header:
            _require(type(header[key]) is int and header[key] == expected, 'header_invalid')
    rows = []
    for ordinal, (word, one, two) in enumerate(struct.iter_unpack('<QQQ', raw[HEADER_BYTES:]), 1):
        low = word & 0xffffffff
        kind, slot, flags = low & 15, (low >> 4) & 3, (low >> 6) & 63
        _require(low >> 12 == ordinal, 'row_invalid')
        _require(kind in (range(1, 8) if role == 'native' else (8,)), 'row_invalid')
        _require((kind == 1 and slot == 0) or (kind != 1 and slot != 0 and
                 (role == 'native' or slot in (1 if role == 'main' else 2, 3))), 'row_invalid')
        if kind in (4, 5, 6, 7):
            _require(one == MISSING and two == MISSING, 'row_invalid')
        elif header['complete']:
            _require(one != MISSING and two != MISSING, 'row_invalid')
            if kind in (3, 8):
                _require(one <= two, 'row_invalid')
            if kind == 1:
                _require(one % 1000 == 0 and two % 1000 == 0, 'row_invalid')
        rows.append((kind, slot, word >> 32, one, two, flags, ordinal))
    return header, rows


def _window(window):
    _require(type(window) is dict and window.keys() == WINDOW_KEYS, 'context_invalid')
    _require(type(window['threshold_ms']) is int and window['threshold_ms'] == 222
             and type(window['record_limit']) is int and window['record_limit'] == 7, 'context_invalid')
    for key in ('crossing_total', 'missing_prior_arrivals', 'missing_prior_draws',
                'missing_clear_boundaries', 'dropped_records', 'diagnostic_errors'):
        _require(_integer(window[key], 0xffffffff), 'context_invalid')
    for key in ('next_observation_missing', 'next_draw_missing', 'unfinished'):
        _require(type(window[key]) is bool, 'context_invalid')
    records = window['records']
    _require(type(records) is list and len(records) <= 7, 'context_invalid')
    for row in records:
        _require(type(row) is list and len(row) == 9 and all(_number(n) for n in row), 'context_invalid')
        _require(all(type(n) is int for n in row[:6]) and row[0] in range(1, 7)
                 and row[1] in range(1, 6) and row[2] in range(4)
                 and _integer(row[3], 0xffffffff) and _integer(row[4], 0xffffffff)
                 and -1 <= row[5] <= 0xffffffff and row[6] >= 0, 'context_invalid')
        if row[0] in (2, 3, 4):
            _require(row[8] >= row[6] and (row[7] == -1 or row[6] <= row[7] <= row[8]),
                     'context_invalid')
        else:
            _require(row[7:] == [-1, -1], 'context_invalid')
    crossings = [row for row in records if row[0] == 3]
    if not window['crossing_total']:
        _require(not records and window['crossing_split_ms'] is None
                 and window['bracketing_arrival_deltas_ms'] is None, 'context_invalid')
        return
    _require(len(crossings) == 1, 'context_invalid')
    crossing = crossings[0]
    _require(crossing[8] - crossing[6] > 222, 'context_invalid')
    prefix, suffix = records[:records.index(crossing)], records[records.index(crossing) + 1:]
    arrivals, draws = [r for r in prefix if r[0] == 1], [r for r in prefix if r[0] == 2]
    _require([r[0] for r in prefix] == [1] * len(arrivals) + [2] * len(draws)
             and len(arrivals) <= 2 and len(draws) <= 2, 'context_invalid')
    if not window['missing_prior_arrivals'] and not window['missing_prior_draws']:
        _require(len(arrivals) == 2 and len(draws) == 2
                 and [r[4] for r in draws] == [crossing[4] - 2, crossing[4] - 1],
                 'context_invalid')
    _require(all(r[8] - r[6] <= 222 and r[4] < crossing[4] for r in draws), 'context_invalid')
    _require(all(a[8] <= b[8] for a, b in zip(draws, draws[1:] + [crossing])),
             'context_invalid')
    if arrivals:
        _require(arrivals[-1][3] == crossing[3] and arrivals[-1][5:7] == crossing[5:7]
                 and all(a[3] + 1 == b[3] and a[5] < b[5] and a[6] <= b[6]
                         for a, b in zip(arrivals, arrivals[1:])), 'context_invalid')
    _require(not suffix or [r[0] for r in suffix] in ([5], [6], [5, 4], [6, 4]), 'context_invalid')
    if suffix:
        marker = suffix[0]
        _require(marker[6] >= crossing[8], 'context_invalid')
        if marker[0] == 5:
            _require(marker[3] == crossing[3] + 1 and marker[5] > crossing[5], 'context_invalid')
        if len(suffix) == 2:
            _require(suffix[1][8] >= marker[6] and suffix[1][4] > crossing[4], 'context_invalid')
            if marker[0] == 5:
                _require(suffix[1][5:7] == marker[5:7], 'context_invalid')
    split = window['crossing_split_ms']
    expected = {'age': crossing[8] - crossing[6],
                'before_clear': None if crossing[7] < 0 else crossing[7] - crossing[6],
                'clear_to_completion': None if crossing[7] < 0 else crossing[8] - crossing[7]}
    _require(_same_numbers(split, expected), 'context_invalid')
    delta = None if not suffix or suffix[0][0] != 5 else {
        'browser': suffix[0][6] - crossing[6], 'public_elapsed': suffix[0][5] - crossing[5]}
    _require(_same_numbers(window['bracketing_arrival_deltas_ms'], delta), 'context_invalid')


def _same_numbers(actual, expected):
    if expected is None:
        return actual is None
    return (type(actual) is dict and actual.keys() == expected.keys()
            and all(actual[key] is None if value is None else
                    _number(actual[key]) and abs(actual[key] - value) <= 0.000001
                    for key, value in expected.items()))


def _context(raw, expected_source, binding):
    supplied = _json(raw)
    _require(type(supplied) is dict and supplied.keys() ==
             {'schema', 'source', 'base', 'binding', 'run', 'roles'}, 'context_invalid')
    _require(supplied['schema'] == 'jm-producer-context-v1' and supplied['source'] == expected_source
             and supplied['base'] == BASE and supplied['binding'] == binding, 'context_invalid')
    run, roles = supplied['run'], supplied['roles']
    _require(type(run) is dict and run.keys() <= RUN_KEYS and type(roles) is dict
             and roles.keys() == {'main', 'peer'}, 'context_invalid')
    for role in ('main', 'peer'):
        _window(roles[role])
    proof = (run.keys() == RUN_KEYS and all(_integer(run[key]) for key in
             ('duration_ms', 'saved_elapsed_ms', 'actual_gameplay_ms'))
             and run['duration_ms'] == run['saved_elapsed_ms'] == 300000
             and run['actual_gameplay_ms'] >= 300000
             and run['native_clock'] is True and run['completed'] is True)
    return roles, proof


def _role(reason, crossing_total=0, components=None):
    return {'attribution': 'attributed' if reason == 'joined_components' else 'inconclusive',
            'reason': reason, 'crossing_total': crossing_total, 'components': components}


def _ordered(rows):
    return all(a[2] < b[2] and a[3] <= b[3] for a, b in zip(rows, rows[1:]))


def _join(native, browser, window, slot):
    count = window['crossing_total']
    if not count:
        return _role('no_crossing')
    if any(window[key] for key in ('missing_prior_arrivals', 'missing_prior_draws',
            'missing_clear_boundaries', 'next_observation_missing', 'next_draw_missing',
            'unfinished', 'dropped_records', 'diagnostic_errors')):
        return _role('window_incomplete', count)
    crossing = next(r for r in window['records'] if r[0] == 3)
    next_rows = [r for r in window['records'] if r[0] in (5, 6)]
    if len(next_rows) != 1 or not any(r[0] == 4 for r in window['records']):
        return _role('window_incomplete', count)
    if next_rows[0][0] == 6:
        return _role('untimed_origin', count)
    relevant = [r for r in native if r[1] == slot]
    states = [r for r in browser if not r[5] & 16]
    ticks = [r for r in native if r[0] == 1]
    if (any(r[1] == 3 for r in native + browser)
        or any(r[5] & (2 | 4 | 8 | 32) for r in ticks)
        or any(a[4] > b[4] for a, b in zip(ticks, ticks[1:]))
        or any(r[5] & (2 | 4 | 8 | 32) or not r[5] & 1 for r in states)
        or any(r[5] & (2 | 4 | 8 | 32) for r in relevant if r[0] in (2, 3) and not r[5] & 16)
        or not all(_ordered(group) for group in [states, ticks] +
                   [[r for r in relevant if r[0] == kind and not r[5] & 16] for kind in (2, 3)])):
        return _role('ambiguous_rows', count)
    elapsed = [crossing[5], next_rows[0][5]]
    prior_arrivals = [r for r in window['records'] if r[0] == 1]
    if prior_arrivals[-1][2] != 1 or next_rows[0][2] != 1:
        return _role('unknown_origin', count)
    if any(r[0] in (4, 5, 6, 7) and r[2] in elapsed for r in relevant):
        return _role('untimed_origin', count)
    groups = [[next((r for r in group if r[2] == value), None) for value in elapsed]
              for group in [ticks, [r for r in relevant if r[0] == 2],
                            [r for r in relevant if r[0] == 3], states]]
    if any(r is None for group in groups for r in group):
        return _role('join_missing', count)
    tick, send, delivery, state = groups
    if [states.index(row) + 1 for row in state] != [crossing[3], next_rows[0][3]]:
        return _role('join_missing', count)
    # Different processes reserve SEND/DELIVERY rows; saved native stamps establish causality.
    if (any(not r[5] & 1 for r in delivery)
        or any(d[3] < s[3] for s, d in zip(send, delivery))):
        return _role('ambiguous_rows', count)
    if not (any(r[5] & 16 and not r[5] & (4 | 8 | 32)
                and r[6] > state[-1][6] and r[3] >= state[-1][4] for r in browser)
            and any(r[5] & 16 and not r[5] & (2 | 4 | 8 | 32)
                    and r[0] in (3, 6, 7) and r[6] > delivery[-1][6]
                    and (r[0] != 3 or r[3] >= delivery[-1][4])
                    for r in relevant)):
        return _role('terminal_missing', count)
    components = {'first_crossing_age_us': round((crossing[8] - crossing[6]) * 1000),
        'crossing_public_elapsed_ms': crossing[5],
        'native_tick_interval_us': tick[1][3] - tick[0][3],
        'native_due_interval_us': tick[1][4] - tick[0][4],
        'native_send_interval_us': send[1][3] - send[0][3],
        'native_queue_us': [d[3] - s[3] for s, d in zip(send, delivery)],
        'native_handler_us': [d[4] - d[3] for d in delivery],
        'native_send_mailbox_count': [s[4] for s in send],
        'browser_entry_interval_us': state[1][3] - state[0][3],
        'browser_probe_interval_us': state[1][4] - state[0][4],
        'browser_entry_to_probe_us': [r[4] - r[3] for r in state],
        'window_observation_interval_us': round((next_rows[0][6] - crossing[6]) * 1000),
        'post_channel_gap': 'transport_and_dispatch_unseparated'}
    return _role('joined_components', count, components)


def _result(reason, structural=False, proof=False, roles=None):
    return {'schema': 'jm-producer-join-v1', 'structural_capture_valid': structural,
            'provided_run_evidence_valid': proof,
            'attribution': 'attributed' if reason == 'joined_components' else 'inconclusive',
            'reason': reason, 'quantization_us': {'native': 1, 'browser': 1, 'tick': 1000},
            'roles': roles or {}}


def analyze(native_path, main_path, peer_path, context_path_or_bytes, expected_source):
    """Return numeric/fixed-enum evidence, with bounded reads before decoding.

    Context is a <=16384-byte JSON file or bytes, using jm-producer-context-v1.
    All three captures and context must bind the explicitly expected source,
    frozen base and same private run/room/ordered-role digest. No digest/ID/path
    or arbitrary input text is included in this function's result.
    """
    try:
        _require(_hex(expected_source, 40), 'binding_mismatch')
        captures = {}
        size = 0
        for role, path in zip(CAPACITIES, (native_path, main_path, peer_path)):
            raw = _read(path, HEADER_BYTES + CAPACITIES[role] * ROW_BYTES)
            size += len(raw)
            captures[role] = _capture(raw, role, expected_source)
        bindings = {header['binding'] for header, _rows in captures.values()}
        _require(len(bindings) == 1, 'binding_mismatch')
    except Invalid as error:
        return _result(str(error))
    try:
        if isinstance(context_path_or_bytes, bytes):
            _require(len(context_path_or_bytes) <= CONTEXT_BYTES, 'context_invalid')
            raw = context_path_or_bytes
        else:
            raw = _read(context_path_or_bytes, CONTEXT_BYTES)
        _require(size + len(raw) <= TOTAL_BYTES, 'context_invalid')
        windows, proof = _context(raw, expected_source, bindings.pop())
    except Invalid:
        return _result('context_invalid', structural=True)
    if not all(header['complete'] for header, _rows in captures.values()):
        return _result('incomplete_capture', structural=True, proof=proof)
    if not proof:
        return _result('run_evidence_unavailable', structural=True)
    roles = {role: _join(captures['native'][1], captures[role][1], windows[role], slot)
             for role, slot in [('main', 1), ('peer', 2)]}
    joined = all(report['attribution'] == 'attributed' for report in roles.values())
    return _result('joined_components' if joined else 'role_inconclusive', True, True, roles)


def main(argv=None):
    arguments = sys.argv[1:] if argv is None else argv
    result = analyze(*arguments) if len(arguments) == 5 else _result('arguments_invalid')
    print(json.dumps(result, separators=(',', ':'), allow_nan=False))
    return 0 if result['structural_capture_valid'] else 2


if __name__ == '__main__':
    sys.exit(main())
