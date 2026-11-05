#!/usr/bin/env python3
"""Off-host SSH reader; only staging-owned containers and numeric host counters."""
import argparse
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path


def cpu_delta(before, after):
    # First eight Linux fields exclude guest/guest_nice, already in user/nice.
    deltas = [max(b - a, 0) for a, b in zip(before[:8], after[:8])]
    total = sum(deltas)
    if not total:
        return None
    return {"busy_percent": sum(deltas[i] for i in (0, 1, 2, 5, 6)) * 100 / total,
            "steal_percent": deltas[7] * 100 / total,
            "iowait_percent": deltas[4] * 100 / total,
            "idle_percent": deltas[3] * 100 / total}


def numeric_pairs(text):
    return {key: int(value) for row in text.splitlines()
            if len(parts := row.split()) == 2
            for key, value in [parts] if value.isdecimal()}


def run(args):
    result = subprocess.run(args, capture_output=True, timeout=5, check=True)
    if len(result.stdout) > 131072:
        raise ValueError("capture_bound")
    return result.stdout.decode()


def container(service, task=None):
    if task:
        if not re.fullmatch(r"jm-spec46-[a-f0-9]{8}", task):
            raise ValueError("local_task_scope")
        ids = run(["docker", "ps", "-q", "--filter", "label=io.juegamuchachon.rehearsal=" + task,
                   "--filter", "name=^/" + task + "-" + service + "$"]).split()
    else:
        ids = run(["docker", "ps", "-q", "--filter", "label=com.docker.compose.project=juegamuchachon-staging",
                   "--filter", "label=com.docker.compose.service=" + service]).split()
    if len(ids) != 1 or not re.fullmatch(r"[a-f0-9]{12}", ids[0]):
        raise ValueError("one_staging_service_required")
    template = ('{"id":"{{.Id}}","loaded_image_id":"{{.Image}}","pid":{{.State.Pid}},'
                '"memory_limit_bytes":{{.HostConfig.Memory}},"nano_cpus":{{.HostConfig.NanoCpus}},'
                '"pids_limit":{{json .HostConfig.PidsLimit}}}')
    return json.loads(run(["docker", "inspect", "--format", template, ids[0]]))


def sample_container(info):
    pid = info["pid"]
    cgroup = Path("/proc", str(pid), "cgroup").read_text().split("0::", 1)[1].splitlines()[0]
    root = Path("/sys/fs/cgroup") / cgroup.lstrip("/")
    result = {"id": info["id"], "loaded_image_id": info["loaded_image_id"],
              "cpu": numeric_pairs((root / "cpu.stat").read_text()),
              "memory_current_bytes": int((root / "memory.current").read_text()),
              "memory_events": numeric_pairs((root / "memory.events").read_text())}
    for field in ["memory.peak", "pids.current"]:
        path = root / field
        result[field.replace(".", "_")] = int(path.read_text()) if path.exists() else None
    # Per-container interface cumulative counters, not JSON or TLS payload bytes.
    traffic = {}
    for line in Path("/proc", str(pid), "net/dev").read_text().splitlines()[2:]:
        iface, raw = line.split(":", 1)
        values = raw.split()
        if iface.strip() != "lo":
            traffic[iface.strip()] = {"rx_bytes": int(values[0]), "tx_bytes": int(values[8])}
    result["interface_bytes"] = traffic
    return result


def remote(seconds, run_id, task=None):
    services = {name: container(name, task) for name in ["app", "db", "gateway"]}
    expected = {"app": (536870912, 1000000000), "db": (402653184, 500000000), "gateway": (100663296, 250000000)}
    for name, info in services.items():
        if (info["memory_limit_bytes"], info["nano_cpus"]) != expected[name]:
            raise ValueError("resource_caps_mismatch")
    print(json.dumps({"schema": "jm-benchmark-host-v1", "run_id": run_id, "services": services,
                      "interval_seconds": 2, "pg_io_timing": "not enabled or modified by this reader"}), flush=True)
    previous = None
    deadline = time.monotonic() + seconds
    while time.monotonic() <= deadline:
        started = time.monotonic()
        current = [int(n) for n in Path("/proc/stat").read_text().splitlines()[0].split()[1:9]]
        memory = {key.rstrip(":"): int(value) * 1024 for key, value, *_ in
                  (row.split() for row in Path("/proc/meminfo").read_text().splitlines())}
        sample = {"at": time.time(), "host_cpu": cpu_delta(previous, current) if previous else None,
                  "mem_available_bytes": memory["MemAvailable"],
                  "swap_used_bytes": memory["SwapTotal"] - memory["SwapFree"],
                  "containers": {name: sample_container(info) for name, info in services.items()}}
        previous = current
        try:
            metrics = json.loads(run(["docker", "exec", services["app"]["id"], "cat", "/tmp/jm-benchmark-metrics.json"]))
            if metrics.get("schema") != "jm-benchmark-metrics-v1" or metrics.get("run_id") != run_id:
                raise ValueError("metric_identity_mismatch")
            sample["runtime"] = metrics
        except (subprocess.SubprocessError, ValueError, KeyError):
            sample["runtime"] = {"unavailable": True}
        # Numeric activity only. No query text, parameters, usernames or errors.
        try:
            sql = "SELECT count(*),count(*) FILTER (WHERE wait_event_type='Lock'),count(*) FILTER (WHERE state='active') FROM pg_stat_activity WHERE datname='juegamuchachon_staging';"
            values = run(["docker", "exec", services["db"]["id"], "psql", "-U", "juegamuchachon_staging", "-d", "juegamuchachon_staging", "-At", "-c", sql]).strip().split("|")
            sample["pg_activity"] = dict(zip(["connections", "lock_waits", "active"], map(int, values)))
        except (subprocess.SubprocessError, ValueError):
            sample["pg_activity"] = {"unavailable": True}
        print(json.dumps(sample, separators=(",", ":")), flush=True)
        time.sleep(max(0, 2 - (time.monotonic() - started)))


def capture_seconds(value):
    if type(value) is not int or not 1 <= value <= 360:
        raise ValueError("bounded_capture_seconds")
    return value


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--remote", action="store_true")
    parser.add_argument("--seconds", type=int, default=240)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--output")
    parser.add_argument("--identity-file")
    parser.add_argument("--local-task")
    args = parser.parse_args()
    capture_seconds(args.seconds)
    if not re.fullmatch(r"[a-f0-9-]{36}", args.run_id):
        raise SystemExit("Invalid bounded capture parameters")
    if args.local_task:
        if os.environ.get("SPEC46_LOCAL_REHEARSAL") != "1" or args.remote or not args.output:
            raise ValueError("explicit_local_capture_required")
        descriptor = os.open(args.output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(descriptor, "w") as output:
            sys.stdout = output
            remote(args.seconds, args.run_id, args.local_task)
    elif args.remote:
        remote(args.seconds, args.run_id)
    else:
        if not args.output:
            raise SystemExit("A private output file is required")
        descriptor = os.open(args.output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(descriptor, "w") as output:
            command = f"python3 - --remote --seconds {args.seconds} --run-id {args.run_id}"
            identity = []
            if args.identity_file:
                key = Path(args.identity_file).resolve(strict=True)
                if not key.is_file() or key.stat().st_mode & 0o077:
                    raise ValueError("private_identity_required")
                identity = ["-i", str(key), "-o", "IdentitiesOnly=yes"]
            result = subprocess.run(["ssh", *identity, "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes", "-o", "ForwardAgent=no", "root@82.39.186.45", command],
                                    input=Path(__file__).read_bytes(), stdout=output, stderr=subprocess.PIPE, timeout=args.seconds + 30)
            if result.returncode:
                raise SystemExit("Staging sampler failed; raw remote errors were not exported")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        raise SystemExit("Staging numeric capture failed") from None
