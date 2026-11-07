# Ticket 107: finite-close wire reason

This narrow diagnostic checkpoint proves one prospective framework path. It does **not** identify the historical candidate `OTHER` or original `unavailable`, change any quality gate, or establish ticket107 acceptance. The [standard-cost pair](issue-107-standard-cost-pair.md), every earlier failure and the pending owner response-definition decision retain their meanings.

The worker started from frozen `b0dcebe2b3e36052d31852a85e40be18b7679319`, merged coordinator documentation at `c1213ae775ce6a6b63555c3bad935cc553cf176f` through worker merge `d4760c50a5e6efed1d9a41762fbdff990b551a9e`, and confirmed the current integration remained up to date before final verification. Immutable review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. Frozen current/original worktrees were untouched. The separate0.5.2 display/version work is outside this worker.

## Actual component wire proof

`SnakeFiniteCloseWireTest` uses verified owned test actors, real PostgreSQL, ordinary HTTP funding/admission, LiveView match start and authorized game HTTP access. It invokes actual `GameSocket.connect/1`, `init/1`, `handle_in/2` and `handle_info/2` with the production Phoenix V2 JSON serializer and real GameChannel processes. It proves:

- A joined running valid input receives its correlated successful sequence ACK and advances the authoritative sequence. A duplicate sequence receives exact `sequence` rejection.
- The existing controlled functional clock reaches the actual saved300000ms deadline outcome. The Channel emits its ordinary terminal snapshot and `phx_close`; the socket's existing debug callback reports no joined topics.
- A subsequent Phoenix heartbeat succeeds on that same live socket. One bounded otherwise-valid next input then produces the actual encoded envelope below, with no financial mutation or outcome replacement. The valid result settles once with20000gross=3000fee+17000poolminor.

```json
[null,"5","game:<owned saved match>","phx_reply",{"status":"error","response":{"reason":"unmatched topic"}}]
```

The topic placeholder replaces the test's generated identifier; the join ref, request ref, event, status and complete response shape are asserted against actual serializer output. No fabricated channel stop, reply or socket transport state supplies the outcome. The fixture consumes at most64transport messages within a one-second deadline for each awaited frame.

This is socket-callback/component wire evidence, not a TCP/native WebSocket handshake, real-time300s workload, physical-device result, or reconstruction of either historical rejection. No application, GameChannel, GameRuntime, transport, financial policy or game release source changed.

## ECC RED/GREEN and bounded diagnostic change

`ecc:tdd-workflow` alone replaced delegated Matt TDD. No additional RED checkpoint commit was selected. First, the unchanged framework/application characterization passed1/1 (3.4s). Only then the diagnostic test target executed: **18tests,14PASS,4intendedFAIL**. Failures were exactly the old decoder/native `other` instead of `unmatched_topic`, the absent fixed counter and the omitted final-projection key. Setup failures are not counted as RED.

The minimal GREEN changes exactly three existing helper lines: exact full-string `unmatched topic` maps to safe enum `unmatched_topic`; the bounded observer adds its fixed counter; final replay projection explicitly permits that counter. The same diagnostic target then passed **18/18** (10.764s). Unknown, missing, object, private and similarly prefixed strings remain `other`; literal `unmatched_topic` is not accepted as a raw wire reason.

Native and injected observer controls retain both terminal orderings, original/feedback0.5/feedback0.5.1 selections, wrong topic/ref/lifecycle isolation, duplicate replies, late ACKs, expiry,16events/4pending/5000ms limits, detached snapshots, secret exclusion and unchanged ACK histograms/input-accounting populations. Terminal timing does not turn an unknown rejection into a known cause or a finished exception. No thresholds, clocks, controllers or workload policies change.

## Verification

Actual runner: Node24.16.0 native tests with concurrency1; installed ECC package-manager detector selected npm from `package.json`/lockfile. Mix uses the existing `bin/mix-local`, private `.env.dev`, `ERL_FLAGS='+S 4:4'`, pinned PostgreSQL127.0.0.1:55476 and approved `MIX_TEST_PARTITION=spec97_issue107`. Dependencies/node modules were reused; this worker owns its build output. No dependency or lockfile change occurred.

| Check actually run | Result |
| --- | --- |
| `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_issue107 bin/mix-local test test/juegamuchachon_web/snake_finite_close_wire_test.exs` | Characterization1/1; final formatted source rerun1/1,3.3s |
| `node --test --test-concurrency=1 test/benchmark/snake_protocol.test.mjs test/benchmark/snake_observer.test.mjs test/benchmark/culebreo_candidate_policy.test.mjs` | Intended RED14/18, then same target GREEN18/18 |
| `node --test --test-concurrency=1 --experimental-test-coverage --test-coverage-include=deployment/benchmark/snake-protocol.mjs --test-coverage-include=deployment/benchmark/culebreo-replay-policy.mjs test/benchmark/snake_protocol.test.mjs test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/culebreo_browser_environment.test.mjs` | Separate18/18 PASS,1.444s; decoder100%lines/88.04%branches/100%functions, replay policy100%/92.31%/100%; combined100%/89.58%/100% |
| `ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local format test/juegamuchachon_web/snake_finite_close_wire_test.exs` and matching `format --check-formatted` | PASS |
| `ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local compile --warnings-as-errors` | PASS |
| `git diff --check`; focused security/diff review | PASS; exact allowlist only, no raw reason/frame/identity retention, unchanged authorization/financial source |

Coverage is scoped to the two imported diagnostic modules; browser-evaluated `snake-observer.mjs` has functional assertions but no measured coverage percentage here. Full application/backend/client coverage and combined review remain coordinator/#109 gates. No standalone TypeScript check is configured or claimed.

An initial setup/test invocation's tool wrapper omitted its completion output; the recorded characterization was rerun and no result was inferred from the missing output. A formatter invoked without `MIX_ENV=test` unnecessarily started development dependency compilation. Its exact owned formatter BEAM received SIGTERM; that command chain eventually exited1 at its unformatted-file check. The subsequent cached test-environment formatting/check/compile passed. Neither setup event is intended RED or a product regression.

Private0600 logs under the existing0700 operator state directory retain these SHA256 identities; no raw private artifacts enter Git:

| Log | Bytes | SHA256 |
| --- | ---: | --- |
| `wire-characterization-01.log` | 179 | `ad6a3085b0d8153ce6b52a81830f322d28d951c060dae1dacc3a01d7d93b77c9` |
| `wire-diagnostic-red-01.log` | 7831 | `43649ab8e6e99138afe13bc1e6d40c1e41a77a2d5ec4cff1389081c10ae010ea` |
| `wire-diagnostic-green-01.log` | 2929 | `a809f3d32ecbf2874284f857bdea7261660c2633730a4d604b16ee1371a49df6` |
| `wire-diagnostic-coverage-01.log` | 4112 | `bd1c3382795d05caf515216f891009874c403b1a3dd10258e1a6d1750668beb3` |
| `wire-characterization-final.log` | 179 | `3968acf626e5289e1ac147fcf753af062f0402380db653215b0a96822857ff9e` |

The sole-heavy lease serialized all execution. Test sandbox cleanup restored owned actors/state, every command/browser exited, and no app server or measured cohort was started. Existing PostgreSQL/container/volume, unrelated services and human-QA cohorts remain preserved. Next: coordinator combines this diagnostic checkpoint with the separate display patch and independently reviews the functional result before selecting any further quality measurement. Historical unknowns, strict response gate and fixed caps hash `0d1f418ed9c2635c7a6bb1611fd444454a0d0e51aebcbfb37bbf27471f853c18` remain binding.


The separate [display checkpoint](issue-107-display-patch.md) later merged this source and explicitly binds the current saved-contract wire fixture to0.5.2. Its combined16-case pass and final1-case pass are attributed there; all earlier23c76a results above retain their original revision and meaning.
