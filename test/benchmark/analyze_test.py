import contextlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('analyze', Path(__file__).parents[2] / 'deployment/benchmark/analyze.py')
analyze = importlib.util.module_from_spec(spec)
spec.loader.exec_module(analyze)


def histogram(count, mean=10):
    return {'bucket_upper_bounds': [10, 20], 'bucket_counts': [count, 0],
            'count': count, 'mean': mean if count else None, 'max': 10 if count else None}


def fixture():
    def stamp(second): return f'2026-11-01T23:00:{second:02d}Z'
    run = '00000000-0000-0000-0000-000000000001'
    def cumulative(count):
        return {'bucket_upper_bounds': [10, 1000], 'bucket_counts': [max(count - 1, 0), min(count, 1)],
                'count': count, 'mean': (999 + (count - 1) * 10) / count if count else None,
                'max': 999 if count else None}
    driver = {'ok': True, 'run_id': run, 'started_at': stamp(0),
              'measured_started_at': stamp(10), 'measured_finished_at': stamp(20),
              'financial_readback_finished_at': stamp(22), 'finished_at': stamp(25),
              'clock_alignment': {'estimated_server_minus_driver_ms': 0, 'uncertainty_ms': 1000},
              'observations': [{'at': stamp(12), 'observation_duration_ms': 5}],
              'metrics_after': {'histograms': {'tick_us': cumulative(100)}}}
    header = {'run_id': run, 'services': {'app': {'id': 'owned', 'loaded_image_id': 'digest',
              'memory_limit_bytes': 536870912, 'nano_cpus': 1000000000}}}
    samples = []
    for index, second in enumerate([9, 11, 15, 19, 21]):
        samples.append({'at': analyze.timestamp(stamp(second)), 'mem_available_bytes': 1000000,
                        'swap_used_bytes': 0, 'host_cpu': {'busy_percent': 10, 'steal_percent': 2},
                        'pg_activity': {'connections': 5},
                        'runtime': {'run_id': run, 'captured_at': stamp(second),
                                    'counters': {'accepted_inputs': index},
                                    'histograms': {'tick_us': cumulative(index)}},
                        'containers': {'app': {'id': 'owned', 'loaded_image_id': 'digest',
                                      'cpu': {'usage_usec': second * 1000}, 'memory_events': {'oom': 0},
                                      'memory_current_bytes': 100, 'memory_peak': 1000,
                                      'interface_bytes': {'eth0': {'rx_bytes': second * 100}}}}})
    return driver, header, samples


class AnalysisTest(unittest.TestCase):
    def run_analysis(self, driver, header, samples):
        with tempfile.TemporaryDirectory(prefix='jm-numeric-analysis-') as temporary:
            root = Path(temporary)
            (root / 'driver.json').write_text(json.dumps(driver))
            (root / 'samples.jsonl').write_text('\n'.join(json.dumps(row) for row in [header, *samples]))
            with contextlib.redirect_stdout(io.StringIO()):
                analyze.main(root / 'driver.json', root / 'samples.jsonl', root / 'result.json')
            self.assertEqual((root / 'result.json').stat().st_mode & 0o077, 0)
            return json.loads((root / 'result.json').read_text())

    def test_rejects_an_impossible_negative_interval_sum(self):
        with self.assertRaisesRegex(ValueError, 'histogram_sum'):
            analyze.histogram_delta(histogram(1, 10), histogram(2, 1))

    def test_rejects_reset_runtime_counters_even_when_histograms_grow(self):
        driver, header, samples = fixture()
        samples[3]['runtime']['counters']['accepted_inputs'] = 0
        with self.assertRaisesRegex(ValueError, 'counter_reset'):
            self.run_analysis(driver, header, samples)

    def test_rejects_inconsistent_bucket_shape(self):
        before, after = histogram(1), histogram(2)
        before['bucket_counts'] = [1]
        after['bucket_counts'] = [2]
        with self.assertRaisesRegex(ValueError, 'histogram_shape'):
            analyze.histogram_delta(before, after)

    def test_strict_inner_interval_keeps_lifetime_maxima_separate(self):
        driver, header, samples = fixture()
        result = self.run_analysis(driver, header, samples)
        self.assertEqual(result['strict_inside_interval_samples'], 3)
        self.assertEqual(result['interval_counters']['accepted_inputs'], 2)
        delta = result['interval_histograms']['tick_us']
        self.assertEqual((delta['count'], delta['mean'], delta['p95_upper']), (2, 10, 10))
        self.assertEqual(delta['exact_interval_max'], 'not derivable from cumulative maxima')
        self.assertEqual(result['whole_capture_histograms']['tick_us']['max'], 999)
        self.assertEqual(result['containers']['app']['inside_interval_sampled_memory_max_bytes'], 100)
        self.assertEqual(result['containers']['app']['whole_capture_cgroup_lifetime_memory_peak_bytes'], 1000)

    def test_partial_capture_and_unavailable_alignment_do_not_establish_acceptance(self):
        driver, header, samples = fixture()
        with self.assertRaisesRegex(ValueError, 'capture_does_not_cover_full_measured_interval'):
            self.run_analysis(driver, header, samples[:-1])
        driver['clock_alignment'] = {'unavailable': True}
        with self.assertRaisesRegex(ValueError, 'clock_alignment_unavailable'):
            self.run_analysis(driver, header, samples)

    def test_unavailable_lifetime_peak_is_not_reported_as_zero(self):
        driver, header, samples = fixture()
        for sample in samples:
            sample['containers']['app']['memory_peak'] = None
        result = self.run_analysis(driver, header, samples)
        self.assertIsNone(result['containers']['app']['whole_capture_cgroup_lifetime_memory_peak_bytes'])

    def test_histogram_counts_and_zero_intervals_remain_consistent(self):
        empty = histogram(0)
        self.assertIsNone(analyze.histogram_delta(empty, empty)['mean'])
        for bad in [dict(histogram(1), count=True), dict(histogram(1), bucket_counts=[2, 0]),
                    dict(histogram(1), mean=float('nan'))]:
            with self.assertRaises(ValueError):
                analyze.histogram_delta(bad, histogram(2))
        with self.assertRaisesRegex(ValueError, 'histogram_bounds_changed'):
            analyze.histogram_delta(histogram(1), dict(histogram(2), bucket_upper_bounds=[10, 30]))
        with self.assertRaisesRegex(ValueError, 'histogram_reset_or_inconsistent'):
            analyze.histogram_delta(histogram(2), histogram(1))
        with self.assertRaisesRegex(ValueError, 'histogram_sum'):
            analyze.histogram_delta(histogram(2), histogram(2, 11))

    def test_timezone_order_alignment_and_counter_shape_are_explicit(self):
        self.assertEqual(analyze.timestamp('2026-11-02T00:00:10+01:00'),
                         analyze.timestamp('2026-11-01T23:00:10Z'))
        with self.assertRaisesRegex(ValueError, 'timezone_required'):
            analyze.timestamp('2026-11-01T23:00:10')
        driver, header, samples = fixture()
        driver['clock_alignment']['uncertainty_ms'] = -1
        with self.assertRaisesRegex(ValueError, 'invalid_clock_alignment'):
            self.run_analysis(driver, header, samples)
        driver['clock_alignment']['uncertainty_ms'] = 1000
        samples[2]['at'] = samples[1]['at']
        with self.assertRaisesRegex(ValueError, 'invalid_sample_order'):
            self.run_analysis(driver, header, samples)
        with self.assertRaisesRegex(ValueError, 'counter_schema_changed'):
            analyze.counter_delta({'inputs': 1}, {'different': 2})
        with self.assertRaisesRegex(ValueError, 'counter_reset_or_invalid'):
            analyze.counter_delta({'inputs': 1}, {'inputs': 2.0})

    def test_wrong_run_or_container_change_is_rejected(self):
        driver, header, samples = fixture()
        header['run_id'] = 'different'
        with self.assertRaisesRegex(ValueError, 'failed_or_wrong_run'):
            self.run_analysis(driver, header, samples)
        header['run_id'] = driver['run_id']
        samples[2]['containers']['app']['id'] = 'changed'
        with self.assertRaisesRegex(ValueError, 'container_restarted_or_identity_changed'):
            self.run_analysis(driver, header, samples)


if __name__ == '__main__':
    unittest.main()
