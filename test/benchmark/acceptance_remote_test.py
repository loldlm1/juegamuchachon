import importlib.util
from pathlib import Path
import unittest
import sys
import time
import subprocess

spec = importlib.util.spec_from_file_location("acceptance_remote", Path(__file__).parents[2] / "deployment/acceptance/remote.py")
remote = importlib.util.module_from_spec(spec)
spec.loader.exec_module(remote)


class AcceptanceScopeTest(unittest.TestCase):
    def test_stdout_bound_ends_capture_before_a_child_can_stall_after_its_output(self):
        started = time.monotonic()
        with self.assertRaises(ValueError):
            remote.call([sys.executable, "-c", "import sys,time;sys.stdout.buffer.write(b'x'*65536);sys.stdout.flush();time.sleep(5)"], timeout=2, maximum=16)
        self.assertLess(time.monotonic() - started, 0.75)

    def test_blocked_stdin_is_also_inside_the_stream_deadline(self):
        started = time.monotonic()
        with self.assertRaises(subprocess.TimeoutExpired):
            remote.call([sys.executable, "-c", "import time;time.sleep(5)"], data=b"x" * 262144, timeout=0.15)
        self.assertLess(time.monotonic() - started, 1)

    def test_ownership_accepts_only_bounded_nonsecret_metadata(self):
        run = "00000000-0000-0000-0000-000000000001"
        value = {"schema": "jm-verification-v1", "run_id": run, "rooms": [], "payments": []}
        self.assertIn(run.encode(), remote.ownership(value, run))
        with self.assertRaises(ValueError):
            remote.ownership(dict(value, password="never_allowed"), run)
        with self.assertRaises(ValueError):
            remote.ownership(dict(value, rooms=["../../production"]), run)
        with self.assertRaises(ValueError):
            remote.ownership(dict(value, rooms=[run] * 9), run)

    def test_unknown_operator_commands_deny_before_docker(self):
        with self.assertRaises(ValueError):
            remote.operator("arbitrary_eval", "00000000-0000-0000-0000-000000000001", "source")

    def test_only_explicit_matching_healthy_candidate_phase_can_be_bootstrapped(self):
        manifest = {"docker_image_id": "sha256:" + "a" * 64,
                    "source_revision": "b" * 40,
                    "image_config_digest": "sha256:" + "c" * 64,
                    "schema_sha256": "d" * 64}
        state = {"phase": "awaiting_verification", "current": {"known_good": False, "manifest": manifest}}
        self.assertEqual(remote.candidate_identity(state, manifest), manifest["docker_image_id"])
        with self.assertRaises(ValueError):
            remote.candidate_identity(dict(state, phase="failed_active_state_unknown"), manifest)
        with self.assertRaises(ValueError):
            remote.candidate_identity(state, dict(manifest, source_revision="e" * 40))
        with self.assertRaises(ValueError):
            remote.candidate_identity(state, None)
        self.assertFalse(state["current"]["known_good"])


if __name__ == "__main__":
    unittest.main()
