import importlib.util
from pathlib import Path
import unittest
import sys
import time
import subprocess
import json
from unittest.mock import patch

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

    def test_snake_manifest_is_fixed_private_and_artifact_bound(self):
        run = "00000000-0000-0000-0000-000000000001"
        expected = {"docker_image_id": "sha256:" + "a" * 64, "source_revision": "b" * 40, "image_config_digest": "sha256:" + "c" * 64, "schema_sha256": "d" * 64}
        value = {"schema": "jm-benchmark-actors-v1", "run_id": run}
        request = {"action": "manifest", "cohort": "snake12", "expected": expected, "run_id": run}
        with patch.object(remote, "app", return_value=("owned", {})) as app, patch.object(remote, "call", side_effect=[b"600", b"100", json.dumps(value).encode()]):
            self.assertEqual(remote.action(request), value)
            app.assert_called_once_with("source", expected, allow_candidate=True)
        with patch.object(remote, "app") as app:
            with self.assertRaises(ValueError):
                remote.action(dict(request, cohort="arbitrary"))
            app.assert_not_called()
        self.assertTrue({"snake_prepare", "snake_open", "snake_invariants", "snake_cleanup", "metrics"}.issubset(remote.COMMANDS))

    def test_only_fixed_snake_prepare_has_finite_isolated_setup_budget(self):
        run = "00000000-0000-0000-0000-000000000001"
        calls = []
        def capture(args, **kwargs):
            calls.append(args)
            return b'BENCHMARK_JSON:{"ok":true}\n'
        with patch.object(remote, "app", return_value=("owned", {})), patch.object(remote, "call", side_effect=capture):
            remote.operator("snake_prepare", run, "source")
            prepare = calls[-1][-1]
            self.assertIn("60_000", prepare)
            self.assertIn("Process.whereis(Juegamuchachon.Repo)", prepare)
            self.assertLess(prepare.index("Application.put_env"), prepare.index("Operator.run"))
            for command in remote.COMMANDS - {"snake_prepare"}:
                remote.operator(command, run, "source")
                self.assertNotIn("Application.put_env", calls[-1][-1])
                self.assertNotIn("60_000", calls[-1][-1])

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


class OwnedCrashBoundaryTest(unittest.TestCase):
    def setUp(self):
        self.run_id = "00000000-0000-0000-0000-000000000001"
        self.match_id = "00000000-0000-0000-0000-000000000002"
        self.container_id = "1" * 64
        self.expected = {"docker_image_id": "sha256:" + "a" * 64,
                         "source_revision": "b" * 40,
                         "image_config_digest": "sha256:" + "c" * 64,
                         "schema_sha256": "d" * 64}
        self.match = {"id": self.match_id, "status": "running", "outcome": None, "financial_receipt": None}
        self.active = [self.match_id]
        self.foreign_waiting = "0"
        self.running = True
        self.started = "2026-11-02T00:00:00Z"
        self.after_id = self.container_id
        self.after_started = "2026-11-02T00:01:00Z"
        self.after_revision = self.expected["source_revision"]
        self.before_revision = self.expected["source_revision"]
        self.loaded_revision = self.expected["source_revision"]
        self.selected = self.expected["docker_image_id"]
        self.mutations = []
        self.clock = 0
        self.fail_kill = False
        self.fail_start = False

    def call(self, args, **_kwargs):
        if args[:2] == ["docker", "inspect"]:
            return json.dumps({"id": self.after_id if self.mutations else self.container_id,
                               "labels": {"com.docker.compose.project": "juegamuchachon-staging", "com.docker.compose.service": "app"},
                               "image": self.expected["docker_image_id"], "running": self.running, "started": self.started}).encode()
        if args[:2] == ["python3", "/opt/juegamuchachon/staging/release.py"]:
            return self.selected.encode()
        if args[:3] == ["docker", "image", "inspect"]:
            return json.dumps({"id": self.expected["docker_image_id"], "descriptor": {"digest": self.expected["docker_image_id"]},
                               "labels": {"org.opencontainers.image.revision": self.loaded_revision,
                                          "org.opencontainers.image.source": "https://github.com/loldlm1/juegamuchachon", "io.juegamuchachon.release-scope": "staging"}}).encode()
        if args[:2] == ["docker", "exec"]:
            if "psql" in args:
                return (json.dumps(self.active) if "json_agg" in args[-1] else self.foreign_waiting).encode()
            return json.dumps({"status": "ok", "environment": "staging", "revision": self.after_revision if self.mutations else self.before_revision}).encode()
        if args[:2] == ["docker", "kill"]:
            self.mutations.append(args)
            if self.fail_kill:
                raise subprocess.CalledProcessError(1, args)
            self.running = False
            return b""
        if args[:2] == ["docker", "start"]:
            self.mutations.append(args)
            if self.fail_start:
                raise subprocess.CalledProcessError(1, args)
            self.running = True
            self.started = self.after_started
            return b""
        raise AssertionError("unexpected_boundary_command")

    def advance(self, seconds):
        self.clock += seconds

    def crash(self):
        with patch.object(remote, "operator", return_value={"snapshot": {"matches": [self.match]}}), \
             patch.object(remote, "call", side_effect=self.call), \
             patch.object(remote.time, "monotonic", side_effect=lambda: self.clock), \
             patch.object(remote.time, "sleep", side_effect=self.advance):
            return remote.action({"action": "crash", "run_id": self.run_id, "match_id": self.match_id,
                                  "allowed_runs": [self.run_id], "expected": self.expected})

    def test_owned_kill_is_followed_by_explicit_start_of_the_same_validated_id(self):
        result = self.crash()
        self.assertTrue(result["ok"])
        self.assertEqual(self.mutations, [["docker", "kill", "--signal=KILL", self.container_id],
                                          ["docker", "start", self.container_id]])
        self.assertNotEqual(result["before_started"], result["after_started"])
        self.assertEqual(result["health_revision"], self.expected["source_revision"])

    def test_ownership_guard_prevents_both_kill_and_start(self):
        for change in [{"id": self.run_id}, {"status": "settled"}, {"outcome": {"saved": True}}, {"financial_receipt": {"decision": "refunded"}}]:
            with self.subTest(change=change):
                self.match = dict(self.match, **change)
                with self.assertRaises((ValueError, StopIteration)):
                    self.crash()
                self.assertEqual(self.mutations, [])
                self.match = {"id": self.match_id, "status": "running", "outcome": None, "financial_receipt": None}

    def test_foreign_active_match_prevents_both_kill_and_start(self):
        self.active.append(self.run_id)
        with self.assertRaisesRegex(ValueError, "unowned_nonterminal_match"):
            self.crash()
        self.assertEqual(self.mutations, [])

    def test_foreign_waiting_participation_prevents_both_kill_and_start(self):
        self.foreign_waiting = "1"
        with self.assertRaisesRegex(ValueError, "unowned_waiting_participation"):
            self.crash()
        self.assertEqual(self.mutations, [])

    def test_wrong_selected_or_loaded_artifact_or_precrash_health_prevents_mutation(self):
        for field, value in [("selected", "sha256:" + "e" * 64), ("loaded_revision", "e" * 40), ("before_revision", "e" * 40)]:
            with self.subTest(field=field):
                self.setUp()
                setattr(self, field, value)
                with self.assertRaises(ValueError):
                    self.crash()
                self.assertEqual(self.mutations, [])

    def test_container_name_cannot_substitute_for_a_validated_immutable_id(self):
        self.container_id = "juegamuchachon-staging-app-1"
        with self.assertRaisesRegex(ValueError, "application_scope"):
            self.crash()
        self.assertEqual(self.mutations, [])

    def test_failed_kill_never_starts(self):
        self.fail_kill = True
        with self.assertRaises(subprocess.CalledProcessError):
            self.crash()
        self.assertEqual(len(self.mutations), 1)
        self.assertEqual(self.mutations[0][:2], ["docker", "kill"])

    def test_changed_container_id_or_unchanged_boot_generation_or_wrong_revision_cannot_pass(self):
        for field, value in [("after_id", "2" * 64), ("after_started", self.started), ("after_revision", "e" * 40)]:
            with self.subTest(field=field):
                self.setUp()
                setattr(self, field, value)
                with self.assertRaises(ValueError):
                    self.crash()
                self.assertEqual(self.mutations, [["docker", "kill", "--signal=KILL", self.container_id],
                                                  ["docker", "start", self.container_id]])

    def test_failed_start_is_reported_without_another_kill_or_start(self):
        self.fail_start = True
        with self.assertRaises(subprocess.CalledProcessError):
            self.crash()
        self.assertEqual(self.mutations, [["docker", "kill", "--signal=KILL", self.container_id],
                                          ["docker", "start", self.container_id]])


if __name__ == "__main__":
    unittest.main()
