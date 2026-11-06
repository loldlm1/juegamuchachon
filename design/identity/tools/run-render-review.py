"""Finite owned loopback server. Invoke under the shared /usr/bin/flock browser lock."""
import os
from pathlib import Path
import signal
import subprocess
import sys
import time
import urllib.request

def stop_owned_group(process):
    if process is None:
        return
    try:
        os.killpg(process.pid, signal.SIGTERM)
    except ProcessLookupError:
        pass
    try:
        process.wait(timeout=3)
    except subprocess.TimeoutExpired:
        pass
    # A child may outlive the group leader, including after a normal command exit.
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    process.wait(timeout=3)


def terminate(signum, _frame):
    raise SystemExit(128 + signum)


root = Path(__file__).resolve().parents[3]
server = None
command = None
signal.signal(signal.SIGTERM, terminate)
try:
    server = subprocess.Popen([sys.executable, '-m', 'http.server', '4199', '--bind', '127.0.0.1', '--directory', str(root / 'design/identity')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    for _ in range(50):
        if server.poll() is not None:
            raise RuntimeError('Owned server failed to start; port4199 may be occupied')
        try:
            with urllib.request.urlopen('http://127.0.0.1:4199/render-lab.html', timeout=.2) as response:
                if response.status == 200:
                    break
        except OSError:
            time.sleep(.1)
    else:
        raise RuntimeError('Owned server did not become healthy')
    if len(sys.argv) < 2:
        raise RuntimeError('Pass one finite local validation/measurement command')
    env = dict(os.environ, BASE_URL='http://127.0.0.1:4199')
    command = subprocess.Popen(sys.argv[1:], cwd=root, env=env, start_new_session=True)
    sys.exit(command.wait(timeout=420))
finally:
    # Repeated external SIGTERM must not interrupt the bounded cleanup itself.
    signal.signal(signal.SIGTERM, signal.SIG_IGN)
    try:
        stop_owned_group(command)
    finally:
        stop_owned_group(server)
