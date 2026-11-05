# Independent issue61 handshake observer acceptance

Accepted with no open findings. This accepts the bounded private observation
seam; issue61's cause, matching correction and target acceptance remain open.

Fresh reviewer branch `worker/spec61-merge-handshake-diagnostics` starts at root
`d4831f89612ec4cb158c95e79def2f5052246d60` and normally merges exact pushed
primary `f3ad687fd8860dbde29a41c6cb694b5c6037a6a7` as
`028ecc87f3ed8e983f59b324c68c1acebe3e09c4`. Original baseline remains
`fca48744c6aab723843178d94300b40856eb6285`, same issue61/spec46/draft PR60 and
existing scoped commit/push authorization. Root retains canonical, GitHub,
target and credential ownership. The reviewer authored only this record.

## Correctness, security and unchanged workload

The new CDP observers use the existing twelve pages, prepare in parallel before
final admission and before host capture, and arm at the original attachment
point. They create no application request, transport, context, player or input.
The existing two-renderer Phoenix lifecycle projection remains in place.
HTTP headers/body completion/load and WebSocket creation/handshake/error/close
are separate milestones; socket creation is never treated as handshake success.

All retained network fields are fixed path/resource/protocol/error classes,
numeric status/size/timing and local aliases. Query strings, URLs, credentials,
headers, bodies, frame contents, identifiers and raw error text are not copied.
The request maps cap at64, socket maps4 and event rings64 per page. The first
failure removes listeners synchronously before copying rings or reading DOM
predicates; repeated failures return the immutable first snapshot. Original
private first-cause exception handling remains a separate unchanged boundary.

Chromium omits its handshake-response event for a rejected upgrade. The new
projection accepts only its exact anchored HTTP-status error grammar, emitting
the numeric status and fixed `chromium_handshake_error` provenance. Other text
becomes a fixed transport-error class. A real403 therefore remains distinct
from a direct101 handshake response without retaining the error string.

The reviewer independently reproduced a provisional P2: reused redirect request
IDs kept stale room metadata after navigation to login. Primary's ECC cycle
recorded intended RED `[room,room,room]` and GREEN `[room,login,login]`. The final
code refreshes only sanitized path/type while preserving the numeric alias and
map cap. The final focused redirect regression passes; no reviewer source fix
was authored. Other intended RED evidence remains attributed to the linked
[primary record](issue-61-handshake-diagnostics.md).

Setup is bounded at750ms per page in parallel; teardown at250ms per session,
with late sessions retired and failed/unavailable operations reported. Listener
removal is synchronous. A nonresponsive detach is reported unavailable rather
than claimed successful; it cannot extend a diagnostic wait indefinitely.
Successful teardown completes before sustained play. Setup/teardown duration
and unavailable counts disclose the observer's overhead. Existing first-error
propagation and storage-failure isolation tests pass.

Direct workload diff review confirms the original5s readiness,10s first-state,
285s active-input span,300s deadline,360s capture, causal response, saved rules,
finance/UI/ranking/replay and cleanup gates remain intact. No application,
endpoint, compression, migration, configuration or limit change was introduced.

## Fresh independent verification

```sh
node --test --experimental-test-coverage --test-coverage-include=deployment/acceptance/snake-attach-diagnostics.mjs test/benchmark/snake_attach_diagnostics.test.mjs test/benchmark/snake_attach_network_browser.test.mjs test/benchmark/snake_attach.test.mjs test/benchmark/snake_capture.test.mjs test/benchmark/snake_target.test.mjs
```

Exit0: **26 passed**, no skips,5.025s. Observer coverage: **100% lines/functions,
95.28% branches**. Remaining defensive branch alternatives and actual target N12
orchestration are not exhaustively covered by this focused slice.

The genuine owned loopback HTTPS Chromium fixture independently verified200
headers/body completion/load, direct101 and strict403 error-status projection
on two renderer pages and one native page. Setup40ms, teardown36ms,0 dropped
events. The certificate exception is restricted to that fixture. Browser,
server, sockets and temporary certificate directory closed normally.

An additional independent all12 synthetic resource/privacy probe passed:
768 retained CDP events plus128 original renderer events,104658 serialized
bytes,81ms. Every map/ring cap held, all twelve sessions detached once, all
listeners retired, and injected secret/URL/error text was absent. These are
synthetic cap measurements, not gameplay/performance acceptance.

Both helper and test syntax checks and whitespace checks exited0. Direct
comparison against frozen902 verifies byte-identical application/build inputs:
`lib`, `assets`, `config`, `priv`, `rel`, Mix/package manifests/lockfiles,
`Dockerfile`, `.dockerignore` and build script. The acceptance helper files are
excluded from the image by the existing `.dockerignore`; no rebuild is needed.

| Reviewed helper | SHA256 |
| --- | --- |
| snake-attach-diagnostics.mjs | `d71eda4d220058079c85cb86945b7d8e34da41c535b1eb991211e634ec8f1b2f` |
| snake-workload.mjs | `bd32e3abb800d3897f04f409ff9638bd4a207c75c7c1e751aae5df5d3af2e616` |

No broad backend/build run, target/SSH/GitHub operation or credential access
occurred. All reviewer jobs and owned resources are closed. Root can integrate
this accepted head and run the separately authorized unchanged N12 on the
same902/4f0 artifact, correlating any failure with typed server incidents and
bounded transport evidence. Source acceptance is not a causal fix, passing
target evidence, readiness, managed confirmation or final merge authorization.
