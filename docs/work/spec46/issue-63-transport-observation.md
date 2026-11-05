# Issue63: paired TCP observation preparation

Scope: Root-authorized read-only preparation for the new midgame delivery investigation under61/spec46/PR60. Original review baseline remains `fca48744c6aab723843178d94300b40856eb6285`. Worker `worker/spec63-transport-observation` began at accepted root `cc1a8812ac63cbcc6d2397d63b12fb854298aed0` and normally merged docs-only `003cbc5`. Root owns GitHub, canonical evidence, target/SSH/credentials and the next faithful N12. This record claims local fixture verification only. No capture, target command, app/dependency/build, resource-cap, network, MTU, compression, timeout or acceptance-gate change is performed.

The private helpers and fixtures are outside Git in `/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue63-transport/`, files0600 and directories0700. The original902 helper remains unchanged. Exact frozen bytes:

| File | SHA256 |
| --- | --- |
| `tcp_numeric.py` and identical standalone `observe.py` | `f38f2d82777d12c8d81bf502eaaeed589ca45682c4dd8143a8dee5f5ed8a44f2` |
| `driver_observe.py` | `e2a6d53d76eb984c99dbb41ed032c3abebff8f9aaba614dfa1eac3c48a1d24dc` |
| Adapted legacy `test_tcp_numeric.py` | `0d57490e0303283fe6cf5c24fc5fcd245363806a4fb5c058fa88a6e1c25ca348` |
| New `test_paired_transport.py` | `e21cd6674086656b62a620d9c3242dd03712e8fb85c93bf07ac0962389885508` |

The target helper pins source `a3c3afc0d47c325880185205b33cde8fa239c73b`, app image `sha256:cbea88775163d70e515eede0393be53d678f756ab9f2b39681dbb0f263c8e534`, configured app UID10002:10002, actual loaded app image, and the existing pinned gateway/UID10001:10001. Existing exact name/project/service, running/PID/start-time and pinned network-namespace-FD guards remain. It reads established app listening4000 and gateway listening443 sockets. These are aggregate listening lanes; the helper does not assert that every socket belongs to a measured player or isolate an individual WebSocket. Initial/final Docker identity checks and per-query namespace markers fail closed if scope changes.

The driver companion performs no DNS lookup, HTTP request or TCP connection. At collection Root supplies the already TLS-verified fixed staging peer and the actual Node PID. Its passive `ss` query filters that exact destination and HTTPS port in the kernel. Process metadata stays only in memory long enough to select same-UID browser executables descended from the pinned Node in the same host network namespace. It removes owner/process/address data before numeric aggregation and rechecks identities after the query. Unowned sockets are excluded with a numeric count; missing/ambiguous ownership fails closed. A timeout-wrapper PID is rejected. Root's caller must first resolve the exact `snake-staging.mjs` Node child, pin its PID/start/executable/command, and revalidate it before the deferred start. Run the local companion as the Node's ordinary owner, without sudo.

Both collectors configure at most30seconds,2Hz and60 samples; each command/output report is bounded to128KiB and256 socket rows. Child stderr is discarded; only numeric aggregates, fixed metadata and typed error codes leave the helpers. No IP, port, PID, process name, raw error/stdout, headers, payload or credentials appear in reports. The driver also disables bytecode writes. Each result includes helper-entry, actual-ready and sample wall-clock timestamps plus monotonic elapsed/sample durations. Scope setup and SSH launch delay are outside any claim of exact marker coverage; app/gateway queries are sequential and paired hosts are not read at precisely the same instant.

Metrics include send/receive queues, unacknowledged packets, retransmission counters, TCP RTT, bytes acknowledged, delivery-rate estimates and optional windows. Missing optional values remain null with explicit sample counts. Installed Linux TCP UAPI identifies `snd_wnd` as the peer's scaled advertised receive window and `rcv_wnd` as the local one. The installed `ss` manual identifies `rcv_space` as local receive-buffer autotuning space; it is labelled separately. RTT is a TCP estimator, not application ACK or visible-response latency. Counter sums across changing socket sets cannot establish exact byte deltas, bandwidth capacity, packet loss or cause.

ECC intended RED/GREEN: two new metric tests failed on absent fields and unchecked invalid metric tokens. Three driver-scope tests failed because the companion module was absent. The smallest changes added typed optional parsing and scoped process/socket selection. All15 legacy privacy/resource tests remain, with only actuala3/configured-UID fixture metadata adapted; new fixtures cover invalid/missing metrics, exact source/loaded-image/UID, owned versus foreign sockets, missing/malformed owner data, process names containing fake numeric fields, empty socket sets, PID reuse, root/namespace ownership, fixed CLI errors, deadlines and output bounds.

Final command, executed only against local synthetic fixtures and owned child-process tests:

```text
python3 -m trace --count --file paired.coverage --module unittest test_tcp_numeric test_paired_transport
```

Result:28/28 PASS,2.384seconds, exit0. Native executable-line coverage: target helper241/281=85.77%; driver companion135/144=93.75%. Successful actual root/namespace/Node collection and some rare process/error branches remain unexecuted. Syntax checks pass for all frozen helpers/fixtures. A synthetic full60-sample/two-lane report with all optional fields populated occupies120763bytes against131072. Parsing256 synthetic sockets took49.814ms on this host. Oversized reports return a fixed `output_limit`; no raw data is dumped. All owned fixture processes closed, and private `validation.json` retains the preparation results.

Root-only invocation shapes after independent acceptance:

```text
# Target: execute the exact frozen standalone bytes through Root's existing
# strict SSH transport, invoking main with these separate arguments:
main(['--observe', '--seconds', '30'])

# Generator host, same owner as the validated baseline Node:
python3 driver_observe.py --observe --seconds 30 --driver-pid ACTUAL_NODE_PID --peer-address VERIFIED_TLS_PEER
```

Root proposes to start both near measurement+190seconds, covering the observed approximately200-second degradation with a30-second window, an outer45-second bound and exclusive private bounded output. The deferred launch must be canceled if the baseline ends first; actual-ready timestamps determine coverage. The supplemental observations do not alter any existing gate or justify another workload by themselves. Phase: frozen preparation and local verification complete; independent privacy/scope/resource acceptance and Root's actual paired capture remain pending. No actual transport result or diagnosed CPU/capacity/network cause is claimed.
