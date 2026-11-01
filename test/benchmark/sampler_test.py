import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("sampler", Path(__file__).parents[2] / "deployment/benchmark/sampler.py")
sampler = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sampler)


class SamplerTest(unittest.TestCase):
    def test_guest_is_not_double_counted_and_steal_is_separate(self):
        sample = sampler.cpu_delta([0] * 10, [20, 0, 10, 50, 5, 0, 5, 10, 20, 0])
        self.assertEqual(sample, {"busy_percent": 35, "idle_percent": 50, "iowait_percent": 5, "steal_percent": 10})

    def test_only_numeric_counter_pairs_are_kept(self):
        self.assertEqual(sampler.numeric_pairs("usage_usec 123\nthrottled_usec 45\nsecret value\n"), {"usage_usec": 123, "throttled_usec": 45})


if __name__ == "__main__":
    unittest.main()
