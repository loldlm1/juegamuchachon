"""Fixed staging-only SSH actions, sent as code plus private JSON stdin.

Never install this as an HTTP service. The caller gates the scheduled window;
all Docker scope/image decisions are revalidated here before an action.
"""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import hashlib
import shutil
import selectors
import signal

UUID = re.compile(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\Z")
DIGEST = re.compile(r"sha256:[a-f0-9]{64}\Z")
COMMANDS = {"snake_prepare", "snake_open", "snake_invariants", "snake_cleanup", "metrics", "verify_links", "verify_owner", "verify_open", "verify_receipts", "verify_complete", "verify_snapshot", "verify_cleanup"}
ENV = {key: value for key, value in os.environ.items() if not key.startswith(("DOCKER_", "COMPOSE_")) and key != "APP_IMAGE"}
ENV["DOCKER_HOST"] = "unix:///var/run/docker.sock"


def call(args, data=None, timeout=90, maximum=131072, env=None):
    process = subprocess.Popen(args, stdin=subprocess.PIPE if data is not None else subprocess.DEVNULL,
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                               start_new_session=True, env=env or ENV)
    selector = selectors.DefaultSelector()
    output = bytearray()
    offset = 0
    completed = False
    deadline = time.monotonic() + timeout
    try:
        for stream, kind in [(process.stdout, "out"), (process.stderr, "err")]:
            os.set_blocking(stream.fileno(), False)
            selector.register(stream, selectors.EVENT_READ, kind)
        if data is not None:
            os.set_blocking(process.stdin.fileno(), False)
            selector.register(process.stdin, selectors.EVENT_WRITE, "in")
        while selector.get_map():
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise subprocess.TimeoutExpired(args, timeout)
            for key, _ in selector.select(min(0.1, remaining)):
                if key.data == "in":
                    try:
                        offset += os.write(key.fd, data[offset:offset + 65536])
                    except BrokenPipeError:
                        offset = len(data)
                    if offset == len(data):
                        selector.unregister(key.fileobj)
                        key.fileobj.close()
                else:
                    block = os.read(key.fd, 65536)
                    if not block:
                        selector.unregister(key.fileobj)
                        key.fileobj.close()
                    elif key.data == "out":
                        if len(output) + len(block) > maximum:
                            raise ValueError("bounded_output")
                        output.extend(block)
                    # Drain stderr without retaining raw credential-bearing
                    # child errors; only fixed failure codes leave this bridge.
        code = process.wait(timeout=max(0.001, deadline - time.monotonic()))
        if code:
            raise subprocess.CalledProcessError(code, args)
        completed = True
        return bytes(output)
    finally:
        selector.close()
        if not completed:
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            process.wait(timeout=5)
        for stream in [process.stdin, process.stdout, process.stderr]:
            if stream and not stream.closed:
                stream.close()


def selected():
    value = call(["python3", "/opt/juegamuchachon/staging/release.py", "image"]).decode().strip()
    if not DIGEST.fullmatch(value):
        raise ValueError("selected_image")
    return value


def expectation(value):
    if not isinstance(value, dict) or not all(isinstance(value.get(k), str) for k in ["docker_image_id", "source_revision", "image_config_digest", "schema_sha256"]):
        raise ValueError("explicit_artifact_required")
    if not DIGEST.fullmatch(value["docker_image_id"]) or not DIGEST.fullmatch(value["image_config_digest"]) or not re.fullmatch(r"[a-f0-9]{40}", value["source_revision"]) or not re.fullmatch(r"[a-f0-9]{64}", value["schema_sha256"]):
        raise ValueError("artifact_identity")
    return {key: value[key] for key in ["docker_image_id", "source_revision", "image_config_digest", "schema_sha256"]}


def candidate_identity(state, expected):
    expected = expectation(expected)
    if state.get("phase") != "awaiting_verification" or not state.get("current"):
        raise ValueError("candidate_verification_phase")
    manifest = state["current"]["manifest"]
    if any(manifest.get(key) != value for key, value in expected.items()):
        raise ValueError("candidate_not_expected_artifact")
    return expected["docker_image_id"]


def clone_image():
    p = Path("/var/lib/juegamuchachon/staging-restore/selection.env")
    s = p.lstat()
    if not p.is_file() or p.is_symlink() or s.st_uid != 0 or s.st_mode & 0o777 != 0o600 or s.st_size > 100:
        raise ValueError("clone_selection")
    value = p.read_text().strip().removeprefix("APP_IMAGE=")
    if not DIGEST.fullmatch(value) or call(["python3", "/opt/juegamuchachon/staging/release.py", "image", value]).decode().strip() != value:
        raise ValueError("clone_image")
    return value


def app(scope, expected=None, allow_candidate=False):
    project = {"source": "juegamuchachon-staging", "clone": "juegamuchachon-staging-restore"}[scope]
    name = project + "-app-1"
    # Do not return/print Config.Env or unrelated container metadata.
    template = '{"id":{{json .Id}},"labels":{{json .Config.Labels}},"image":{{json .Config.Image}},"running":{{.State.Running}},"started":{{json .State.StartedAt}}}'
    info = json.loads(call(["docker", "inspect", "--format", template, name]))
    if not isinstance(info.get("id"), str) or not re.fullmatch(r"[a-f0-9]{64}", info["id"]) or info["labels"].get("com.docker.compose.project") != project or info["labels"].get("com.docker.compose.service") != "app" or not info["running"]:
        raise ValueError("application_scope")
    identity = clone_image() if scope == "clone" else None
    if scope == "clone" and identity != expectation(expected)["docker_image_id"]:
        raise ValueError("clone_not_expected_artifact")
    if scope == "source":
        expected = expectation(expected)
        try:
            identity = selected()
        except subprocess.SubprocessError:
            if not allow_candidate:
                raise
            # status validates the selected manifest against the admitted local
            # compatibility contract. Never mark it known-good to bootstrap.
            state = json.loads(call(["python3", "/opt/juegamuchachon/staging/release.py", "status"]))
            identity = candidate_identity(state, expected)
        if identity != expected["docker_image_id"]:
            raise ValueError("selected_not_expected_artifact")
        template = '{"id":{{json .Id}},"descriptor":{{json .Descriptor}},"labels":{{json .Config.Labels}}}'
        loaded = json.loads(call(["docker", "image", "inspect", "--format", template, identity]))
        if loaded["id"] != identity or loaded["descriptor"].get("digest") != identity or loaded["labels"].get("org.opencontainers.image.revision") != expected["source_revision"] or loaded["labels"].get("org.opencontainers.image.source") != "https://github.com/loldlm1/juegamuchachon" or loaded["labels"].get("io.juegamuchachon.release-scope") != "staging":
            raise ValueError("loaded_artifact_identity")
        health = json.loads(call(["docker", "exec", name, "curl", "--fail", "--silent", "--max-time", "5", "http://127.0.0.1:4000/health"]))
        if health != {"status": "ok", "environment": "staging", "revision": expected["source_revision"]}:
            raise ValueError("expected_artifact_health")
        info["health_revision"] = health["revision"]
    if info["image"] != identity:
        raise ValueError("running_image")
    return name, info


def operator(command, run_id, scope, expected=None):
    if command not in COMMANDS or not UUID.fullmatch(run_id):
        raise ValueError("operator_scope")
    expression = f'Juegamuchachon.Benchmarks.Operator.run(:{command}, "{run_id}")'
    if command == "snake_prepare":
        # One fresh private VM only: twelve real password hashes/verifications
        # share the atomic cohort transaction. Never change the running app Repo.
        expression = (
            'Application.ensure_loaded(:juegamuchachon); '
            'if Process.whereis(Juegamuchachon.Supervisor) || Process.whereis(Juegamuchachon.Repo), do: raise("fresh_prepare_vm_required"); '
            'Application.put_env(:juegamuchachon,Juegamuchachon.Repo,Keyword.put(Application.fetch_env!(:juegamuchachon,Juegamuchachon.Repo),:timeout,60_000)); '
            + expression
        )
    if scope == "clone-offline":
        identity = clone_image()
        if identity != expectation(expected)["docker_image_id"]:
            raise ValueError("clone_not_expected_artifact")
        env = dict(ENV, APP_IMAGE=identity)
        args = ["docker", "compose", "-p", "juegamuchachon-staging-restore", "--project-directory", "/opt/juegamuchachon/backup", "--env-file", "/dev/null", "-f", "/opt/juegamuchachon/backup/restore.compose.yml", "run", "--rm", "--no-deps", "-e", "PHX_SERVER=false", "-e", "BENCHMARK_FIXTURES_ENABLED=true", "-e", "ROOMS_FIXTURE_ENABLED=true", "app", "/app/bin/juegamuchachon", "eval", expression]
        output = call(args, env=env)
    else:
        name, _ = app(scope, expected, allow_candidate=True)
        output = call(["docker", "exec", "-e", "BENCHMARK_FIXTURES_ENABLED=true", "-e", "ROOMS_FIXTURE_ENABLED=true", name, "/app/bin/juegamuchachon", "eval", expression])
    line = next(row for row in output.decode().splitlines() if row.startswith("BENCHMARK_JSON:"))
    value = json.loads(line[15:])
    if value.get("ok") is not True:
        raise ValueError("operator_failed")
    return value


def ownership(value, run_id):
    if not UUID.fullmatch(run_id) or set(value) != {"schema", "run_id", "rooms", "payments"} or value["schema"] != "jm-verification-v1" or value["run_id"] != run_id:
        raise ValueError("ownership_scope")
    if not isinstance(value["rooms"], list) or len(value["rooms"]) > 8 or not all(isinstance(i, str) and UUID.fullmatch(i) for i in value["rooms"]):
        raise ValueError("ownership_rooms")
    if not isinstance(value["payments"], list) or len(value["payments"]) > 4 or not all(set(p) == {"credit", "debit"} and all(isinstance(i, str) and UUID.fullmatch(i) for i in p.values()) for p in value["payments"]):
        raise ValueError("ownership_payments")
    return json.dumps(value).encode()


def postgres(sql):
    return call(["docker", "exec", "juegamuchachon-staging-db-1", "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "juegamuchachon_staging", "-d", "juegamuchachon_staging", "-c", sql]).decode().strip()


def action(request):
    kind = request["action"]
    scope = request.get("scope", "source")
    run_id = request.get("run_id", "")
    expected = expectation(request.get("expected"))
    if kind == "operator":
        return operator(request["command"], run_id, scope, expected)
    if kind == "manifest":
        if not UUID.fullmatch(run_id):
            raise ValueError("manifest_scope")
        cohort = request.get("cohort", "verification")
        if cohort not in ["verification", "snake12"]:
            raise ValueError("manifest_cohort")
        name, _ = app(scope, expected, allow_candidate=True)
        prefix = "benchmark" if cohort == "snake12" else "verification"
        path = f"/tmp/jm-{prefix}-{run_id}.json"
        if call(["docker", "exec", name, "stat", "-c", "%a", path]).strip() != b"600":
            raise ValueError("private_manifest")
        if int(call(["docker", "exec", name, "stat", "-c", "%s", path])) > 65536:
            raise ValueError("private_manifest_bound")
        value = json.loads(call(["docker", "exec", name, "cat", path], maximum=65536))
        expected_schema = "jm-benchmark-actors-v1" if cohort == "snake12" else "jm-verification-v1"
        if value.get("schema") != expected_schema or value.get("run_id") != run_id:
            raise ValueError("manifest_identity")
        return value
    if kind == "ownership":
        data = ownership(request["value"], run_id)
        name, _ = app(scope, expected, allow_candidate=True)
        path = f"/tmp/jm-verification-{run_id}.json"
        # Only bounded UUID metadata goes to stdin; no password/MFA/cookie.
        script = f"umask 077; cat > {path}.next; chmod 600 {path}.next; mv {path}.next {path}"
        call(["docker", "exec", "-i", name, "sh", "-ec", script], data)
        return {"ok": True}
    if kind == "crash":
        match = request["match_id"]
        if not UUID.fullmatch(match) or not UUID.fullmatch(run_id):
            raise ValueError("crash_scope")
        state = operator("verify_snapshot", run_id, "source", expected)["snapshot"]
        own = next(row for row in state["matches"] if row["id"] == match)
        if own["status"] != "running" or own["outcome"] is not None or own["financial_receipt"] is not None:
            raise ValueError("not_unfinished_owned_match")
        active = json.loads(postgres("SELECT COALESCE(json_agg(id ORDER BY id),'[]'::json) FROM matches WHERE status NOT IN ('settled','refunded')"))
        if active != [match]:
            raise ValueError("unowned_nonterminal_match")
        allowed = request.get("allowed_runs", [run_id])
        if not 1 <= len(allowed) <= 2 or any(not UUID.fullmatch(i) for i in allowed) or run_id not in allowed:
            raise ValueError("waiting_scope")
        emails = [f"acceptance-{name}-{i}@example.test" for i in allowed for name in ["owner", "one", "two"]]
        literals = ",".join("'" + value + "'" for value in emails)  # fixed grammar only
        foreign = postgres(f"SELECT count(*) FROM room_participations p JOIN users u ON u.id=p.user_id WHERE p.status='waiting' AND u.email NOT IN ({literals})")
        if foreign != "0":
            raise ValueError("unowned_waiting_participation")
        _, before = app("source", expected)
        container_id = before["id"]
        call(["docker", "kill", "--signal=KILL", container_id])
        # Docker's manual kill suppresses restart: unless-stopped. Start only
        # the immutable container ID whose ownership/artifact guards just passed.
        call(["docker", "start", container_id])
        deadline = time.monotonic() + 90
        while time.monotonic() < deadline:
            time.sleep(1)
            try:
                _, after = app("source", expected)
            except Exception:
                continue
            if after["id"] != container_id:
                raise ValueError("owned_restart_container_changed")
            # app() has rechecked the selected image and exact staging health.
            if after["started"] != before["started"] and after["health_revision"] == expected["source_revision"]:
                return {"ok": True, "before_started": before["started"], "after_started": after["started"], "health_revision": after["health_revision"]}
        raise ValueError("owned_restart_not_healthy")
    if kind == "release":
        if request["command"] not in ["start", "stop", "status", "image"]:
            raise ValueError("release_action")
        if selected() != expected["docker_image_id"]:
            raise ValueError("release_not_expected_artifact")
        output = call(["python3", "/opt/juegamuchachon/staging/release.py", request["command"]], timeout=180)
        return {"ok": True, "value": output.decode()}
    if kind == "backup":
        if selected() != expected["docker_image_id"]:
            raise ValueError("backup_not_expected_artifact")
        output = call(["python3", "/opt/juegamuchachon/backup/backup.py", "--environment", "staging"], timeout=900)
        return {"ok": True, "value": output.decode()}
    if kind == "backup_evidence":
        if selected() != expected["docker_image_id"]:
            raise ValueError("backup_not_expected_artifact")
        root = Path("/var/lib/juegamuchachon/staging/backups")
        archive = root / "latest.backup"
        stat = archive.lstat()
        if archive.is_symlink() or not archive.is_file() or stat.st_uid != 0 or stat.st_mode & 0o777 != 0o600 or stat.st_size > 256 * 1024 * 1024:
            raise ValueError("backup_scope")
        digest = hashlib.sha256()
        with archive.open("rb") as stream:
            for block in iter(lambda: stream.read(65536), b""):
                digest.update(block)
        status_path = root / "status.json"
        if status_path.stat().st_size > 65536:
            raise ValueError("backup_status_bound")
        return {"ok": True, "sha256": digest.hexdigest(), "bytes": stat.st_size, "status": json.loads(status_path.read_text())}
    if kind == "restore":
        if request["command"] not in ["prepare", "restore", "start", "stop", "status", "remove"]:
            raise ValueError("restore_action")
        if request["command"] == "prepare":
            if selected() != expected["docker_image_id"]:
                raise ValueError("restore_not_expected_artifact")
        elif clone_image() != expected["docker_image_id"]:
            raise ValueError("restore_not_expected_artifact")
        call(["/opt/juegamuchachon/backup/staging-restore.sh", request["command"]], timeout=900)
        return {"ok": True}
    if kind == "clone_cleanup_storage":
        if clone_image() != expected["docker_image_id"]:
            raise ValueError("clone_not_expected_artifact")
        existing = call(["docker", "ps", "-aq", "--filter", "label=com.docker.compose.project=juegamuchachon-staging-restore"]).strip()
        if existing:
            raise ValueError("clone_containers_still_exist")
        root = Path("/var/lib/juegamuchachon/staging-restore")
        stat = root.lstat()
        if root.is_symlink() or not root.is_dir() or stat.st_uid != 0 or stat.st_mode & 0o777 != 0o700:
            raise ValueError("clone_storage_scope")
        shutil.rmtree(root)
        return {"ok": True, "removed": "isolated_staging_restore_storage"}
    if kind == "private_http":
        name, _ = app("clone", expected)
        path = request["path"]
        if not isinstance(path, str) or len(path) > 1024 or not path.startswith("/") or path.startswith("//") or any(c in path for c in '\r\n"'):
            raise ValueError("private_http_scope")
        # Existing force_ssl localhost exclusion; no forwarding-header spoof and
        # no externally routed clone host. Never follow redirects to the source.
        config = ["silent", "show-error", "include", "max-time=20", "max-filesize=131072", 'url="http://127.0.0.1:4000' + path + '"']
        cookie = request.get("cookie", "")
        if any(c in cookie for c in '\r\n"') or len(cookie) > 8192:
            raise ValueError("private_cookie_bound")
        if cookie:
            config.append('header="Cookie: ' + cookie + '"')
        if "body" in request:
            from urllib.parse import urlencode
            config.extend(['request="POST"', 'header="Content-Type: application/x-www-form-urlencoded"', 'data="' + urlencode(request["body"]) + '"'])
        raw = call(["docker", "exec", "-i", name, "curl", "--config", "-"], ("\n".join(config) + "\n").encode())
        return {"ok": True, "response": raw.decode()}
    raise ValueError("unknown_action")


if __name__ == "__main__":
    try:
        raw = sys.stdin.buffer.read(65537)
        if len(raw) > 65536:
            raise ValueError("input_bound")
        print(json.dumps(action(json.loads(raw))))
    except Exception:
        print(json.dumps({"ok": False, "error": "scoped_staging_action_failed"}))
        raise SystemExit(1)
