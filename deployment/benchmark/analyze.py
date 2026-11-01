#!/usr/bin/env python3
"""Reproducible off-host numeric receipt analysis; never contacts staging."""
import datetime as dt
import json
import math
import sys
from pathlib import Path


def timestamp(value):
    parsed = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    if parsed.utcoffset() is None:
        raise ValueError('timezone_required')
    return parsed.timestamp()


def finite_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def validate_histogram(value):
    bounds, bins, count = value['bucket_upper_bounds'], value['bucket_counts'], value['count']
    if (not bounds or len(bounds) != len(bins) or
            any(not finite_number(n) or n < 0 for n in bounds) or
            any(a >= b for a, b in zip(bounds, bounds[1:])) or
            not isinstance(count, int) or isinstance(count, bool) or count < 0 or
            any(not isinstance(n, int) or isinstance(n, bool) or n < 0 for n in bins) or
            sum(bins) != count):
        raise ValueError('histogram_shape_or_count')
    mean = value['mean']
    if (count == 0 and mean not in (None, 0)) or (count > 0 and (not finite_number(mean) or mean < 0)):
        raise ValueError('histogram_sum_invalid')


def counter_delta(before, after):
    if before.keys() != after.keys():
        raise ValueError('counter_schema_changed')
    result = {}
    for key, value in before.items():
        current = after[key]
        if any(not isinstance(n, int) or isinstance(n, bool) or n < 0 for n in (value, current)) or current < value:
            raise ValueError('counter_reset_or_invalid')
        result[key] = current - value
    return result


def histogram_delta(before, after):
    validate_histogram(before)
    validate_histogram(after)
    if before['bucket_upper_bounds'] != after['bucket_upper_bounds']:
        raise ValueError('histogram_bounds_changed')
    count = after['count'] - before['count']
    bins = [b - a for a, b in zip(before['bucket_counts'], after['bucket_counts'])]
    if count < 0 or min(bins) < 0 or sum(bins) != count:
        raise ValueError('histogram_reset_or_inconsistent')
    def percentile(fraction):
        if not count:
            return None
        at, total = math.ceil(count * fraction), 0
        for bound, size in zip(after['bucket_upper_bounds'], bins):
            total += size
            if total >= at:
                return bound
    previous_sum = (before['mean'] or 0) * before['count']
    current_sum = (after['mean'] or 0) * after['count']
    total = current_sum - previous_sum
    # Exported means are floating point. Permit only a few reconstruction ULPs;
    # a decreasing cumulative sum cannot become a negative measured duration.
    tolerance = max(1e-9, 4 * (math.ulp(previous_sum) + math.ulp(current_sum)))
    if total < -tolerance or (count == 0 and abs(total) > tolerance):
        raise ValueError('histogram_sum_decreased_or_changed')
    return {'count': count, 'mean': max(total, 0) / count if count else None,
            'p50_upper': percentile(.5), 'p95_upper': percentile(.95),
            'p99_upper': percentile(.99), 'exact_interval_max': 'not derivable from cumulative maxima'}


def main(driver_path, samples_path, output_path):
    driver = json.loads(Path(driver_path).read_text())
    rows = [json.loads(line) for line in Path(samples_path).read_text().splitlines()]
    header, samples = rows[0], rows[1:]
    if driver['ok'] is not True or header['run_id'] != driver['run_id']:
        raise ValueError('failed_or_wrong_run')
    start, end = timestamp(driver['measured_started_at']), timestamp(driver['measured_finished_at'])
    if not (timestamp(driver['started_at']) <= start < end <= timestamp(driver['financial_readback_finished_at']) <= timestamp(driver['finished_at'])):
        raise ValueError('invalid_phase_order')
    for observation in driver['observations']:
        if not math.isfinite(timestamp(observation['at'])) or observation['observation_duration_ms'] < 0:
            raise ValueError('observation_timestamp_required')
    alignment = driver['clock_alignment']
    if alignment.get('unavailable'):
        raise ValueError('clock_alignment_unavailable')
    offset = alignment['estimated_server_minus_driver_ms'] / 1000
    uncertainty = alignment['uncertainty_ms'] / 1000
    lo, hi = start + offset + uncertainty, end + offset - uncertainty
    if not samples or any(not finite_number(sample['at']) for sample in samples) or any(a['at'] >= b['at'] for a, b in zip(samples, samples[1:])):
        raise ValueError('invalid_sample_order')
    if not finite_number(offset) or not finite_number(uncertainty) or uncertainty < 0 or lo >= hi:
        raise ValueError('invalid_clock_alignment')
    if samples[0]['at'] > start + offset - uncertainty or samples[-1]['at'] < end + offset + uncertainty:
        raise ValueError('capture_does_not_cover_full_measured_interval')
    core = [sample for sample in samples if lo <= sample['at'] <= hi]
    if len(core) < 3:
        raise ValueError('insufficient_inside_interval_samples')
    runtime = [sample['runtime'] for sample in core if sample.get('runtime', {}).get('run_id') == driver['run_id'] and lo <= timestamp(sample['runtime']['captured_at']) <= hi]
    if len(runtime) < 2:
        raise ValueError('insufficient_inside_interval_runtime')
    before, after = runtime[0], runtime[-1]
    result = {'schema': 'jm-benchmark-analysis-v1', 'run_id': driver['run_id'],
              'driver_measured_started_at': driver['measured_started_at'],
              'driver_measured_finished_at': driver['measured_finished_at'],
              'clock_alignment': alignment,
              'strict_inside_interval_samples': len(core),
              'inside_interval_first_server_at': core[0]['at'],
              'inside_interval_last_server_at': core[-1]['at'],
              'runtime_interval_first_server_at': before['captured_at'],
              'runtime_interval_last_server_at': after['captured_at'],
              'whole_capture_samples': len(samples),
              'numeric_pg_activity_unavailable_samples': sum(s.get('pg_activity', {}).get('unavailable', False) for s in samples),
              'interval_counters': counter_delta(before['counters'], after['counters']),
              'interval_histograms': {key: histogram_delta(before['histograms'][key], after['histograms'][key]) for key in before['histograms']},
              'whole_capture_histograms': driver['metrics_after']['histograms'],
              'whole_capture_histograms_scope': 'cumulative collector through financial readback; may include setup before the host capture',
              'containers': {},
              'limitations': ['Cross-host phase alignment is approximate; strict inner bounds exclude the stated clock uncertainty.', 'Whole-capture maxima include setup/readback and are not steady-play maxima.', 'Histogram percentiles are bucket upper bounds; exact interval maxima cannot be subtracted. Interval means reconstruct exported cumulative means and have floating-point rounding uncertainty.', 'Client RTT and snapshot gaps are not FPS or one-way delay.', 'Container interface byte deltas are per-layer traffic and are not additive unique application payload.', 'Memory peaks are cgroup-lifetime peaks, not interval peaks; unavailable peak files remain null.']}
    for name, info in header['services'].items():
        for sample in samples:
            if sample['containers'][name]['id'] != info['id'] or sample['containers'][name]['loaded_image_id'] != info['loaded_image_id']:
                raise ValueError('container_restarted_or_identity_changed')
        first, last = core[0]['containers'][name], core[-1]['containers'][name]
        seconds = core[-1]['at'] - core[0]['at']
        cpu = {key: last['cpu'][key] - first['cpu'].get(key, 0) for key in last['cpu']}
        events = {key: last['memory_events'][key] - first['memory_events'].get(key, 0) for key in last['memory_events']}
        if min([*cpu.values(), *events.values()]) < 0:
            raise ValueError('counter_reset')
        quota = info['nano_cpus'] / 1_000_000_000
        result['containers'][name] = {'loaded_image_id': info['loaded_image_id'],
            'memory_cap_bytes': info['memory_limit_bytes'], 'cpu_cap': quota,
            'inside_interval_sampled_memory_max_bytes': max(s['containers'][name]['memory_current_bytes'] for s in core),
            'whole_capture_sampled_memory_max_bytes': max(s['containers'][name]['memory_current_bytes'] for s in samples),
            'whole_capture_cgroup_lifetime_memory_peak_bytes': max((s['containers'][name]['memory_peak'] for s in samples if s['containers'][name]['memory_peak'] is not None), default=None),
            'inside_interval_cpu_counter_delta': cpu,
            'inside_interval_memory_event_delta': events,
            'inside_interval_cpu_percent_of_quota': cpu['usage_usec'] / (seconds * 1_000_000 * quota) * 100,
            'inside_interval_interface_bytes': {iface: {key: value - first['interface_bytes'].get(iface, {}).get(key, 0) for key, value in traffic.items()} for iface, traffic in last['interface_bytes'].items()}}
    for scope, selected in [('inside_interval', core), ('whole_capture', samples)]:
        cpus = [sample['host_cpu'] for sample in (selected[1:] if scope == 'inside_interval' else selected) if sample.get('host_cpu')]
        result[scope + '_host_cpu'] = {key: {'sample_mean': sum(c[key] for c in cpus) / len(cpus), 'sample_max': max(c[key] for c in cpus)} for key in cpus[0]} if cpus else None
        result[scope + '_host_min_available_memory_bytes'] = min(s['mem_available_bytes'] for s in selected)
        result[scope + '_host_max_swap_used_bytes'] = max(s['swap_used_bytes'] for s in selected)
    path = Path(output_path)
    with path.open('x') as stream:
        path.chmod(0o600)
        json.dump(result, stream, indent=2)
    print(json.dumps({'ok': True, 'report': str(path), 'inside_interval_samples': len(core)}))


if __name__ == '__main__':
    if len(sys.argv) != 4:
        raise SystemExit('Driver JSON, host JSONL, new private output path required')
    try:
        main(*sys.argv[1:])
    except Exception:
        raise SystemExit('Local numeric analysis failed; inspect the private inputs') from None
