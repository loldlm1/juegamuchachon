import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
import sys

spec = importlib.util.spec_from_file_location("sampler", Path(__file__).parents[2] / "deployment/benchmark/sampler.py")
sampler = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sampler)


class SamplerTest(unittest.TestCase):
    def test_guest_is_not_double_counted_and_steal_is_separate(self):
        sample = sampler.cpu_delta([0] * 10, [20, 0, 10, 50, 5, 0, 5, 10, 20, 0])
        self.assertEqual(sample, {"busy_percent": 35, "idle_percent": 50, "iowait_percent": 5, "steal_percent": 10})

    def test_full_five_minute_capture_has_a_finite_outer_margin(self):
        self.assertEqual(sampler.capture_seconds(360), 360)
        for value in [0, 361, True]:
            with self.assertRaises(ValueError):
                sampler.capture_seconds(value)

    def test_local_capture_cannot_select_arbitrary_names(self):
        with patch.object(sampler, "run") as run:
            with self.assertRaises(ValueError):
                sampler.container("app", "foreign-service")
            run.assert_not_called()

    def test_local_capture_requires_explicit_owned_rehearsal_before_file_creation(self):
        with patch.dict(sampler.os.environ, {}, clear=True), patch.object(sys, "argv", ["sampler", "--local-task", "jm-spec46-12345678", "--run-id", "00000000-0000-0000-0000-000000000001", "--output", "/never-created"]):
            with patch.object(sampler.os, "open") as opening:
                with self.assertRaises(ValueError):
                    sampler.main()
                opening.assert_not_called()

    def test_only_numeric_counter_pairs_are_kept(self):
        self.assertEqual(sampler.numeric_pairs("usage_usec 123\nthrottled_usec 45\nsecret value\n"), {"usage_usec": 123, "throttled_usec": 45})


if __name__ == "__main__":
    unittest.main()
