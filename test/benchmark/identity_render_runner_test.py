"""Run under /usr/bin/flock -x /tmp/jm-spec83-browser.lock; no browser needed."""
import json
import os
from pathlib import Path
import signal
import socket
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.request


ROOT = Path(__file__).resolve().parents[2]
RUNNER = ROOT / "design/identity/tools/run-render-review.py"
DESCENDANT = """
import os, pathlib, signal, sys, time
signal.alarm(20)
signal.signal(signal.SIGTERM, signal.SIG_IGN)
pathlib.Path(sys.argv[1]).write_text(str(os.getpid()))
time.sleep(20)
"""
CHILD = """
import json, os, pathlib, signal, subprocess, sys, time
signal.alarm(20)
mode, report, descendant_report, descendant_code = sys.argv[1:]
if mode == 'ignore':
    signal.signal(signal.SIGTERM, signal.SIG_IGN)
if mode == 'descendant':
    subprocess.Popen([sys.executable, '-c', descendant_code, descendant_report])
    deadline = time.monotonic() + 3
    while not pathlib.Path(descendant_report).exists() and time.monotonic() < deadline:
        time.sleep(.02)
pathlib.Path(report).write_text(json.dumps({
    'pid': os.getpid(), 'ppid': os.getppid(), 'base_url': os.environ.get('BASE_URL'),
    'cwd': os.getcwd(),
}))
time.sleep(.5 if mode.isdigit() else 20)
sys.exit(int(mode) if mode.isdigit() else 0)
"""


def process(pid):
    """Capture parent, group, state and start time before sending any signals."""
    try:
        stat = Path(f"/proc/{pid}/stat").read_text().rsplit(") ", 1)[1].split()
        argv = Path(f"/proc/{pid}/cmdline").read_bytes().split(b"\0")[:-1]
        return {"pid": pid, "state": stat[0], "ppid": int(stat[1]),
                "group": int(stat[2]), "start": stat[19],
                "argv": [arg.decode() for arg in argv]}
    except FileNotFoundError:
        return None


def live(identity):
    current = process(identity["pid"])
    return current is not None and current["start"] == identity["start"] and current["state"] != "Z"


def wait_for(check, timeout=5):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        value = check()
        if value:
            return value
        time.sleep(.02)
    raise AssertionError("Timed out waiting for the owned lifecycle probe")


@unittest.skipUnless(sys.platform == "linux", "Ownership probe uses Linux /proc")
class RenderRunnerLifecycleTest(unittest.TestCase):
    def setUp(self):
        # An occupied port is a setup failure; never signal its listener.
        with socket.socket() as probe:
            self.assertNotEqual(probe.connect_ex(("127.0.0.1", 4199)), 0,
                                "Port4199 must be free under the shared browser lock")
        self.directory = tempfile.TemporaryDirectory(prefix="jm-render-runner-")
        self.addCleanup(self.directory.cleanup)
        self.log = tempfile.TemporaryFile(mode="w+")
        self.addCleanup(self.log.close)
        self.runner = None
        self.owned = []
        self.addCleanup(self.cleanup_owned)

    def cleanup_owned(self):
        # Own wrapper first, then only previously parent/argv/group-verified groups.
        if self.runner is not None and self.runner.poll() is None:
            self.runner.kill()
            self.runner.wait(timeout=3)
        for identity in reversed(self.owned):
            current = process(identity["pid"])
            if current is not None and current["start"] == identity["start"]:
                try:
                    os.killpg(identity["group"], signal.SIGKILL)
                except ProcessLookupError:
                    pass
        wait_for(lambda: all(not live(identity) for identity in self.owned), timeout=3)

    def start(self, mode):
        report = Path(self.directory.name) / "child.json"
        descendant_report = Path(self.directory.name) / "descendant.pid"
        child_args = [sys.executable, "-c", CHILD, mode, str(report),
                      str(descendant_report), DESCENDANT]
        self.runner = subprocess.Popen([sys.executable, str(RUNNER), *child_args],
                                       stdout=self.log, stderr=self.log)

        def find_server():
            children = Path(f"/proc/{self.runner.pid}/task/{self.runner.pid}/children")
            if not children.exists():
                return None
            for pid in map(int, children.read_text().split()):
                identity = process(pid)
                expected = [sys.executable, "-m", "http.server", "4199", "--bind",
                            "127.0.0.1", "--directory", str(ROOT / "design/identity")]
                if identity and identity["ppid"] == self.runner.pid and identity["argv"] == expected:
                    self.assertEqual(identity["group"], pid)
                    return identity
            return None

        server = wait_for(find_server)
        self.owned.append(server)
        wait_for(report.exists)
        metadata = json.loads(report.read_text())
        child = process(metadata["pid"])
        self.assertEqual(child["ppid"], self.runner.pid)
        self.assertEqual(child["argv"], child_args)
        self.assertEqual(child["group"], child["pid"])
        self.owned.append(child)
        self.assertEqual(metadata["base_url"], "http://127.0.0.1:4199")
        self.assertEqual(metadata["cwd"], str(ROOT))
        with urllib.request.urlopen(metadata["base_url"] + "/render-lab.html", timeout=1) as response:
            self.assertEqual(response.read(), (ROOT / "design/identity/render-lab.html").read_bytes())
        if mode == "descendant":
            descendant = process(int(descendant_report.read_text()))
            self.assertEqual(descendant["ppid"], child["pid"])
            self.assertEqual(descendant["argv"], [sys.executable, "-c", DESCENDANT, str(descendant_report)])
            self.assertEqual(descendant["group"], child["pid"])
            self.owned.append(descendant)

    def assert_stopped(self, expected_status):
        status = self.runner.wait(timeout=10)
        time.sleep(.1)
        survivors = [identity["pid"] for identity in self.owned if live(identity)]
        print(json.dumps({"case": self.id().rsplit(".", 1)[-1], "status": status,
                          "expected_status": expected_status, "owned_live_after_exit": survivors}), flush=True)
        self.assertEqual(survivors, [], "Owned server/command survived the wrapper")
        self.assertEqual(status, expected_status)
        with socket.socket() as probe:
            self.assertNotEqual(probe.connect_ex(("127.0.0.1", 4199)), 0)

    def test_sigterm_stops_healthy_owned_server_and_command(self):
        self.start("sleep")
        self.runner.send_signal(signal.SIGTERM)
        self.assert_stopped(143)

    def test_sigterm_escalates_for_resistant_command(self):
        self.start("ignore")
        self.runner.send_signal(signal.SIGTERM)
        self.assert_stopped(143)

    def test_sigterm_stops_resistant_descendant_after_command_exits(self):
        self.start("descendant")
        self.runner.send_signal(signal.SIGTERM)
        self.assert_stopped(143)

    def test_success_status_and_cleanup(self):
        self.start("0")
        self.assert_stopped(0)

    def test_nonzero_status_and_cleanup(self):
        self.start("23")
        self.assert_stopped(23)


if __name__ == "__main__":
    unittest.main(verbosity=2)
