# Issue63: independent paired-observer acceptance

Accepted for Root's bounded prospective observation only. Review branch `worker/spec63-merge-transport-observation` starts at `003cbc5da047fc9aa09c5900813dc1d6dd3bc873` and normally fast-forwards primary `ad0ff2d146c37b15d6668b1069c88b246080f04d`. Parent46/PR60 and original review baseline `fca48744c6aab723843178d94300b40856eb6285` remain unchanged. Root owns canonical evidence, target, credentials and execution. This reviewer performed no target access, socket capture, workload, build or application change.

Reviewed private files under `/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue63-transport/`:

| Frozen source | SHA256 |
| --- | --- |
| `tcp_numeric.py`, identical `observe.py` | `f38f2d82777d12c8d81bf502eaaeed589ca45682c4dd8143a8dee5f5ed8a44f2` |
| `driver_observe.py` | `e2a6d53d76eb984c99dbb41ed032c3abebff8f9aaba614dfa1eac3c48a1d24dc` |
| Root `staging-deploy-20261104/issue63-a3c3afc/attempt-1/run-baseline.py` | `8ff9f6684800d96b5c69e2cfa7815f2f1f21f65a3a461a813ad67bd1295005ce` |

Source/security review: target scope requires exact a3/cbea source and loaded app image, staging labels/names, app UID10002 and pinned gateway/UID10001. It holds and verifies network namespace descriptors and process-start markers. Scope covers established app-listen4000 and gateway-listen443 aggregates, not individual measured WebSockets. The helper does not enforce cgroup caps; those remain a separate Root configuration check.

The driver passively queries the fixed already TLS-verified destination without opening a connection or resolving DNS. It requires an actual same-UID Node process in the host network namespace and selects only its browser descendants. PID/start metadata is checked again after collection. Endpoint, owner and process-name data stay in memory and are removed before numeric aggregation. Missing/ambiguous ownership fails closed; a timeout parent is rejected. Root's wrapper resolves the exact `snake-staging.mjs` Node child of its timeout process and pins parent/start/executable/command and namespace before deferred revalidation.

Resource/privacy review: at most30seconds,2Hz,60 samples and256 socket rows per helper, with128KiB child/report caps, bounded subprocesses, fixed error codes and discarded stderr. Missing optional metrics remain null with sample counts. No endpoints, PIDs, process names, raw errors, headers, payloads or credentials are emitted. Helper files are0600 and their directory0700. The wrapper schedules from receipt of the measurement marker plus190seconds, rechecks Node identity and both frozen source byte strings, and launches the pair with45second outer bounds. Ending the baseline before that window cancels launch. After launch, collection remains bounded rather than immediately canceled; actual ready/sample timestamps establish coverage. Sequential lanes and separate hosts are not simultaneous observations.

One concrete wrapper finding was corrected before acceptance: hashing raw stdout while saving pretty JSON produced a mismatched persisted-report hash and could expand beyond128KiB. The accepted wrapper validates then exclusively saves the exact raw bytes and hashes those bytes. Independent mocked collection confirms byte identity/hash equality; an oversized output is rejected without writing a report. Deferred driver source revalidation also prevents unnoticed source drift during the190second wait.

Fresh independent checks:

- `python3 -m unittest -q test_tcp_numeric test_paired_transport`:28/28 PASS,1.666seconds, exit0. Tests use synthetic inputs, mocked scope and harmless owned child processes; no real `ss` or target capture.
- Syntax compilation, frozen hashes, alias identity and private file/directory modes: PASS.
- Mocked wrapper raw persistence/hash and oversized-output rejection: PASS; no network access.
- Independent full60sample/two-lane populated fixture:120643bytes default JSON,112709bytes compact, below131072. Fixture values differ slightly from primary's120763byte fixture; neither is actual transport evidence.
- Primary measured native executable-line coverage: target241/281=85.77%, driver135/144=93.75%. This reviewer checked the focused suite, not a second coverage run. Actual successful namespace/socket capture and some rare process/error paths remain unexecuted.

The original bc run remains failed at terminal readback. Its26 raw expected incident cancellations, zero unexpected browser errors and zero drops do not explain the shared ACK stall. Existing fast runtime/rejoin metadata and falling gateway egress motivate this observation but prove no TCP, CPU, memory or capacity cause. Optional fields, socket-set churn, TCP RTT and cumulative counters require the limits stated in the primary record. All existing gameplay, timing, financial and zero-unexpected-error gates remain unchanged. Root's next actual paired capture and faithful N12 are separate acceptance evidence; none is claimed here.
