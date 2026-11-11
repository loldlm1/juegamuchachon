# T11 / #128 — focused return investigation

**Blocked, not an acceptance candidate.** Continuation of [the original T11 receipt](issue-128.md) from pushed `c9413271897062c1ab4759abbd0e633d62ae859c`. No production code changed. The historical `connecting` cause remains unknown; the smaller actual return passed. The single subsequent combined attempt failed before competition at Bolas practice Start. No browser retry followed.

Root owns the shared execution record, GitHub, integration/acceptance and all-twelve Standards/Spec review. This worker owns only `worker/spec117-issue128-return`. Current integration metadata `c6a99428cd7a199dd366f8a9f0e2f1cb7d2267f0` was merged; original review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`. No final main merge, release, deployment or hosted preview occurred.

## Investigation and checks

ECC `tdd-workflow` remains the sole implementation cycle, replacing delegated Matt TDD. No product regression RED occurred and no speculative client fix was made. These diagnostic seams were GREEN on their first valid selection; they are not relabelled RED/GREEN. The original ranking/clock RED/GREEN and accepted coverage remain in the original receipt.

| Actual target | Result |
| --- | --- |
| Pure actual `Bolas.own_snapshot` + shared standings, JSON roundtrip into current `validOwnState`/`validShotAction` | Four valid snapshots at0/260/30260/108917ms, including lost state with301 balls. |
| `bolas_authoritative_journey_test.exs:432`, seed117128/max-cases1 |1/1 PASS,11 excluded,10.1s. Actual Channel shot→close→normal room link→30260ms rejoin; same points/queue/financial facts; opening/played/returned JSON accepted by the actual Node validator. First line420 selection ran the preceding access case; preserved as a selection precondition only. |
| `node --test assets/js/bolas/competitive.test.ts assets/js/rebulu/standings.test.ts` |20/20 PASS,0 failed,0.909s. Plain functional run, no newly measured coverage. |
| `bolas_return.spec.ts`, owned paired-clock database/port,90s case/5s return |1/1 PASS; displayed case1.3min, total2.1min including startup. Actual native Exit/open-game, canvas, sequence1, two rows, points/queue and frozen entries passed.100 received own states,0 rejected by the validator;56 arrived during the return phase. Metadata evaluation reached its3-second bound: no renderer claim. This narrow case did not establish exact new-connection board/power binding. |
| `combined_games.spec.ts`, same isolated harness, unchanged180s whole bound |FAIL, displayed case1.1min. Rebulú practice restart/exit completed. Bolas `#bolas-start` click at line95:42 exhausted5000ms after Playwright found the button visible/enabled/stable, scrolled and began the click. Competition/return/result/ranking were not reached. No second attempt. |
| Selected Mix format, Playwright collection, diff checks |PASS after correcting one trailing-keyword layout missed in the first format report; its failed check is retained. Existing trusted native startup ran assets.build. Production modules, locks and dependency tree are unchanged; prior test/dev warnings-as-errors evidence is reused. Strict standalone TypeScript remains unavailable. |

The combined harness now caps primary-page actions at5s and navigation at10s, records bounded operations, identifies a fresh returning WebSocket/frame, compares actual rendered ball labels/coordinates and freeze text with the exact authoritative revision/elapsed state, and checks the saved runtime start in the frozen proof. It defers ancillary source-map/HTTP archives until after critical financial checks while retaining raw V8 before Exit. The new return/result assertions were **not reached** by the final failed combined run. Its phase file ends at `exit-observation:#rebulu-exit`: practice Start lacks a phase marker, so the precise failure source is the recorded Playwright call log above. Competition-only final diagnostics did not run for that practice failure.

## Current ten-criterion matrix

| AC | Current evidence and limit |
| --- | --- |
|1 · roster/admission |PASS within the original focused persisted2–6-player scope; inherited unchanged. No sustained capacity claim. |
|2 · private provisional standings |PASS within original exact financial/privacy scope plus current20 Node checks; inherited authority cases unchanged. |
|3 · return/recovery/private authority |PARTIAL. Actual ordinary Channel/JSON and short native return pass; original earned timer/board/seat/clock/recovery/refund/privacy proof remains. Complete combined new-connection rendered board/power/start proof is still absent. |
|4 · independent settled rankings |PASS within original focused persisted/LiveView scope; canonical scope, signed aggregation, periods, private own/cache and exclusions unchanged. Native combined result/ranking not reached. |
|5 · coexistence/settings/rooms |PASS within original focused persisted and exact-source accepted platform scope. |
|6 · Culebreo coexistence |PASS within original retirement/history scope; no legacy campaign reopened. |
|7 · combined actual browser |BLOCKED by the final Bolas practice Start click timeout. Narrow return PASS does not substitute for this journey. |
|8 · checks/source/roles/coverage |PARTIAL. Focused checks and source rebinding pass; required complete native evidence and strict typing remain absent. |
|9 · truthful forward handoff |PASS within original scope. Standalone local frontend/artwork/assets remain next, then reviewed Phoenix/frontend/backend binding; sustained/full-duration/physical-device acceptance remains separate. |
|10 · deployment boundary |PASS. No deployment/hosted preview/final merge/release; later binding/local checks and separate authorization remain mandatory. |

## Source, coverage, runtime and cleanup

Private evidence is under `/home/loldlm/.local/state/juegamuchachon/spec117/issue128/return-correction/`: `commands.md`, `dto-probe-summary.json`, `channel-wire.{log,status}`, `node-current.{log,status}`, `native-return/`, `combined-final.{log,status}`, `combined-final/partial-binding.json`, `source-rebinding.json` and `cleanup.json`. Prior failures remain untouched in the original task directory. Private directories/files retain0700/0600 permissions.

All226 sources in the previous frozen manifest match current bytes. Original whole-module coverage is reused, not re-executed or unioned: Rankings136/137 (99.27%, missing28); RankingLive100/101 (99.01%, missing227); competitive.ts139/151 (92.05%, missing15–23/149–151); shared standings77/77. Original accepted T10 qualifications/gaps remain. The final failed combined capture binds one actual Rebulú runtime entry/map to18 current owned source files, with **zero native acceptance coverage**, no current CSS archive or fetched-JS equality claim. The narrow PASS's separately fetched app bundle also maps18 current owned sources; it has no V8 execution-source equality claim. Production competitive SHA256 remains `ed5d7507000237875f216136d77350a939d8a5ea9e0e22f64308f371c6ee08e4`.

Actual fresh native role evidence retained by root: `juegamuchachon-pixi-engineer`, `gpt-6.1-sol`, effective `max`, child `01a1c774-0ac2-7dc0-9b10-a252c2e3244b`. Project Pixi/identity guidance was applied directly; no recursive agent, excluded ECC skill or MCP trial was used. No new visual direction was requested. This is runtime role evidence, not owner acceptance. Official Pixi index/Application guidance was consulted; Pixi8.14.1/source pins/notices remain unchanged.

The test driver remains Node24.16.0/npm11.13.0/Elixir1.20.5/OTP28, the existing Linux/AMD A8 four-CPU host and `ERL_FLAGS='+S4:4'`; private environment receipts retain incomplete cgroup/database/browser limits. The narrow browser reports156.0.8078.4. Controlled clocks and these functional observations prove no native performance or slowdown cause. Final cleanup confirms4128 free, zero owned test processes and current-user Playwright temporary profiles, and the exact0600 owned clock removed. No process was killed; existing PostgreSQL container/databases and unrelated identities remain intact.

**Next action:** root continues a smaller practice Start event/scene-initialization characterization using the exact click failure, then determines the next permitted verification. No further whole journey or product fix is implied by this handoff.
