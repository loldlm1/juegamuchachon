# T06/#123 — participant-only Rebulú live standings

## Scope and implementation

Selected [T06](../../tickets/pixi-puzzle-game-adaptations/06-rebulu-live-standings.md), all nine criteria, after accepted T05 at `54864704d56fcfd1b4e1ca1cc4b0c6494bb3a265`. Original spec review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`; integration is `spec/117-pixi-puzzle-adaptations`, draft PR129. Worker branch `worker/spec117-issue123`. Routine scoped commits/task push are authorized by the selected hybrid execution; no main merge, release, deployment or hosted preview.

Used `ecc:tdd-workflow` as the sole implementation cycle, explicitly replacing delegated Matt TDD, with security review and the verification loop. The retained actual art director's [exact native production prompt](standings-direction.md) and project identity skill govern the DOM treatment. No ECC frontend/design skill, new dependency, raster/audio generation or MCP trial.

`Games.Rebulu.Standings` is a pure projection of frozen public labels, current authoritative scores and the saved contract. It reuses `RebuluProfile.ranked` and `Contracts.distribution`, including saved count/entry/fee/precision, occupied-position ties and residual cents. It never invents a terminal outcome or calls financial/ranking readers. Session loads labels once, caches one common projection, personalizes only the own marker, and orders complete updates by a shared revision independent of the owner's sequence/elapsed clock. Rebulú transport-byte telemetry measures the actual merged recipient object; legacy geometry accounting remains unchanged.

Both live Session and saved `GameRuntime` terminal reads remove raw outcome/receipt sources from the Rebulú wire shape. Only a valid durable outcome confirms the final clock; interrupted/refunded/corrupt evidence supplies no invented shared money. Saved reads reauthorize after the bounded label query as well as before reading. Channel routes retain current recipient authorization; a safe Rebulú-only `access: denied` notification clears presentation before a known denial closes the channel. Stored outcomes, final result certification and legacy Snake protocol are preserved.

The competitive native view has the directed quiet sheet, all frozen rows, own marker/summary, signed exact cents, distinct provisional prize/net, saved entry and explicit non-crediting explanation. Narrow rows retain native table roles/headers and complete names. Section links move focus without animation. A strict bounded client accepts complete snapshots atomically, rejects stale revisions/late ACKs/resyncs, retains only a last complete same-room snapshot during reconnection and clears retained rows/summary on known denial/disposal. Unchanged status text does not repeatedly mutate polite live regions.

## Acceptance evidence map

| Criterion | Actual seam |
| --- | --- |
| 1 · complete own-identified authoritative rows | Actual HTTP/LiveView/Channel action updates both participants' projected rows; all safe row keys and own flags pinned. Browser owns a six-participant actual game. |
| 2 · shared ranks and stable ties | Independent pure expectations include all-zero ties, partial ties, competition ranks and ascending saved-ID residual order; native display fixtures retain 1,1,1,4,5,6. |
| 3 · exact saved financial policy | Independent 2–6 schedules, fractional fee, partial/all-zero ties and residual cents; actual unchanged-score projection agrees with persisted settlement. |
| 4 · provisional meaning and no credit/ranking effect | Wallet/operation/ledger/participation facts unchanged across projection/input reads; actual accumulated ranking excludes live projection; hot-query guard forbids financial/ranking work. Spanish labels remain provisional at saved close. |
| 5 · coherent bounded freshness | Existing 250ms snapshot cadence; common cached score projection plus global revision. Node cases reject equal-own-sequence/time stale ACK/resync and incomplete rows. |
| 6 · current exact-room authority | Running/queued view, subscription, input and delivery; periodic and queued terminal denial; post-Session saved view/subscribe; foreign/cross-room/public/expired/revoked controls. Terminal label-query revocation is deterministically synchronized. |
| 7 · public allowlist/private board | Shared rows contain only username, score, rank, prize_minor, net_minor, own. Own board/sequence/causal frames remain private. Both terminal raw sources are absent, including corrupt-outcome control. |
| 8 · focused real journey/native view | One actual six-player game/one Pixi scene/one legal action plus explicit browser-only incoming display fixtures. Final actual projection and real saved result are checked separately. Native capture result recorded below. |
| 9 · meaningful verification | Actual RED/GREEN, current source-bound coverage, focused compatible regressions, strict types, compilation/assets/format/diff/security review. Final results below. |

## RED/GREEN and environment

All substantive checks use the shared `verification.lock`, Erlang `+S 4:4`, test partition `_spec117_i123`, seed123117 and existing PostgreSQL at127.0.0.1:55476. Trusted `bin/mix-local`/`bin/e2e-server` alone load the ignored private development configuration. Every PostgreSQL log is private0600. Exact logs, manifests and commands are under `/home/loldlm/.local/state/juegamuchachon/spec117/issue123/`; no authenticated mailbox/log or credential is committed.

- Intended projection RED: three tests fail with the absent `Standings.prepare/3`; initial runtime RED then fails its exact root-key assertion because standings/revision are missing. Initial pure+journey GREEN:12/12.
- Intended privacy RED: known-denial test receives no `access` event. Deterministic terminal query RED pauses a real saved label read, revokes the session, then observes the erroneous successful terminal reply. Post-projection reauthorization and denial signaling produce17/17 GREEN, including both view and subscribe query waits.
- Client RED/GREEN: missing standings module, equal-revision ACK selection, repeated status mutation (four writes versus two meaningful states), and terminal-unknown text. Final current Node selection16/16 PASS.
- Initial final server selection51/51 PASS,69.9s;164-file before/after source manifests equal. Subsequent coverage selection's deliberately corrupt outcome was concurrently refunded by recovery, correctly redacted by production; its overly strict test expectation was a setup error, not product RED. That failed export is excluded. The corruption-reader test now isolates recovery under the fixture's restored application configuration.
- First browser attempt stops in HTML lobby setup before Pixi: the sixth connected participant correctly starts the full room, while the test still expected Ready. Corrected that expectation; this is setup evidence, not a native game failure. A metadata role typo and private wrapper offset error are retained as tooling setup failures, not product evidence.

## Verification and coverage

Current final selections: **51/51 PASS**, then **34/34 PASS** with nine ordinary line-selection exclusions,40.9s. Each selection has equal164-file before/after manifests. The first successful export qualifies unchanged production sources; the later successful export qualifies formatted GameHTML/Layouts and the expanded Channel selection. The failed32/33 export is excluded. No source-line, function, branch or cross-layer unions are used.

| Module | Current source lines | Accepted export | SHA256 |
| --- | --- | --- | --- |
| `Games.Rebulu.Standings` | 29/30 = 96.67% | `spec117-i123-final` | `6c6a85a8a8c17ade81bd8c4f8969434b6f9d798760bae6aacd26bdd1a35aa756` |
| `GameRuntime` | 79/93 = 84.95% | `spec117-i123-final` | `69429960de827fd84d82c356253a9ec48c236e1bcf0a802641b873fff7003f4d` |
| `GameRuntime.Session` | 184/218 = 84.40% | `spec117-i123-final` | `8749ca4f8aadb3c7acdb858115a94f4f5891694a945a05bb389c3e6577155de3` |
| `JuegamuchachonWeb.GameChannel` | 84/101 = 83.17% | `spec117-i123-reviewed` | `05fec21e5e8e00f6a364f7e7c80c2756c47d5fe7b26dd3e99fce3e5562491d0d` |
| `JuegamuchachonWeb.GameHTML` | 33/37 = 89.19% | `spec117-i123-reviewed` | `f4677316be1e4dbcc605e6be15e413c9571dff839a7a4dde2789d3ef1f37fde9` |
| `JuegamuchachonWeb.Layouts` | 23/26 = 88.46% | `spec117-i123-reviewed` | `af40ab8fc373a595e522d640143089c4fddd64f8414cdcc3b298050bff862540` |

Full covered/uncovered line sets and frozen/current hashes are in private `coverage-qualified.json`, with successful raw exports retained in the owned worktree's ignored `cover/`. Remaining BEAM gaps are defensive failure/unavailability, benchmark/legacy paths, connection limits, terminal race fallbacks and unsupported/unused template branches; GameHTML's generated module metadata line1 remains uncovered. This measures actual BEAM source lines, not whole-application or exhaustive branch coverage. The pure projector's sole uncovered line73 is the non-map saved-label fallback.

Current Node24.16.0 native V8 source-line report: `competitive.ts` **173/187=92.51%**,86.08% branches/85.42% functions; `standings.ts` **77/77=100%**,100% branches/functions. Both source manifests match before/after and current bytes: competitive `7a176c32c3814b49833722ed6136ca30ce56b22b3fcde09df4a6b386d82e560e`; standings `d680d128ec92e4c73c9a3db8242b147984de863d8c5145a124df91fdd3718e13`. Competitive gaps15–20,29–33,185–187 cover lazy imports, defensive nested frames and startup registration. No default100, stale browser export or cross-layer union qualifies these modules.

```sh
# First successful BEAM export: these eight focused files, seed123117, --cover
bin/mix-local test test/juegamuchachon/games/rebulu_live_standings_test.exs \
 test/juegamuchachon_web/rebulu_authoritative_journey_test.exs \
 test/juegamuchachon/{game_runtime,game_runtime_status}_test.exs \
 test/juegamuchachon_web/{snake_finite_stop_journey,snake_finite_close_wire,snake_viewport_rendering,participant_standings}_test.exs \
 --seed 123117 --cover --export-coverage spec117-i123-final
# Successful current follow-up after formatting and the bounded coverage gap
bin/mix-local test test/juegamuchachon_web/rebulu_authoritative_journey_test.exs \
 test/juegamuchachon_web/game_transport_test.exs \
 test/juegamuchachon_web/game_diagnostics_test.exs:200 \
 --seed 123117 --cover --export-coverage spec117-i123-reviewed
node --test --experimental-test-coverage \
 --test-coverage-include=assets/js/rebulu/competitive.ts \
 --test-coverage-include=assets/js/rebulu/standings.ts \
 assets/js/rebulu/standings.test.ts assets/js/rebulu/competitive.test.ts
```

Test/development `compile --warnings-as-errors`, existing `assets.build`, scoped nine-file `format --check-formatted`, and `git diff --check`: **PASS**. Strict TypeScript5.9.3 production and E2E checks: **PASS**, using the existing offline compiler, actual Pixi/WebGPU types and cached Node types; no dependency/lockfile change. The earlier E2E explicit-type-root setup error is excluded. Focused security review finds no added unsafe HTML sink, browser storage, random authority, timer-finance loop or credential; exact shared allowlist and post-wait authority are exercised above. Private `security-review.json` records the six-file pattern scan with zero findings.

## Native output and remaining review

The final shortened browser case is **1/1 PASS**. Six actual eligible accounts reserve/connect through real HTML lobbies; only the primary mounts Pixi and performs one legal native action. Actual score changes the own row from a six-way zero tie to first; its actual live projection agrees with the real saved result: prize124,00 and net+24,00. The browser-only incoming fixtures exercise own-last/top-three-tie/own-first, fractional cents, stale/reconnect and denied presentation; they never reach a server or wallet. Known denial clears every row and the own summary, then the existing independently authorized own-result action proves the actual controlled finite finish and settlement. This case does **not** claim the removed synthetic remount/return journey; T07 owns the actual recovery journey.

The preceding attempt had already executed the four display checks but exhausted120s during the inherited synthetic pagehide/pageshow navigation/remount. Retain `browser-partial-timeout.log` as partial evidence, not a complete PASS or a proved slowdown cause. The final case removes that unrelated lifecycle repeat, has an explicit180s bound and uses no native full-duration wait or sustained campaign.

The actual director approved one focused existing-direction correction after viewing the preliminary320 capture: narrow native caption `display:block;width:100%`, preserving copy/font/padding/semantics. The final actual-caption/table widths are equal at every captured size; actual ARIA caption/columnheader/rowheader relationships survive reflow. Pre-correction captures remain separate in private `browser-display-review/`. Corrected final PNGs, measured evidence and a full source/artifact hash manifest are in `browser-display-final/`; current CSS SHA256 `211e2dcaf88e91908080e2da0686f2f25bf418aee8476367aa2174999749aa76`.

| Capture | Layer | Actual viewport | Full document | Minimum measured text contrast |
| --- | --- | --- | --- | --- |
| `390-zero-tie` | actual authoritative | 390×844 | 390×2832 | 8.59:1 |
| `320-controlled-last-focus` | controlled presentation | 320×844 | 320×2755 | 8.59:1 |
| `844-controlled-fractional-tie` | controlled presentation | 844×390 | 844×1984 | 14.07:1 |
| `1280-controlled-first` | controlled presentation | 1280×800 | 1280×1270 | 14.07:1 |

All four have six reachable rows, complete public names/signs/cents, a complete contained7×9 canvas, readable14px-or-larger table text,44px-or-larger existing play actions, no horizontal page overflow/nested scroll panel, no table animations and actual reduced-motion emulation. Section links move focus in normal flow; the320 capture retains the visible3px heading focus. Viewports are not full-document dimensions. Actual renderer: ANGLE/Vulkan SwiftShader (Subzero), Chromium on the local Linux host with Node24.16.0 and four available CPUs. This is functional desktop/headless rendering evidence, not a physical-device or native-performance result.

```sh
ERL_FLAGS='+S 4:4' E2E_REBULU=1 \
 E2E_DATABASE=juegamuchachon_e2e_spec117_i123 E2E_PORT=4123 \
 node_modules/.bin/playwright test test/e2e/rebulu_authoritative.spec.ts \
 --project=chromium --workers=1
```

The actual named director `/root/spec117_standings_output` independently confirms **focused visual PASS**, personally viewing corrected320/390 output and verifying artifact/CSS hashes. Its [unaltered output report](standings-output-review.md) retains the original finding, approved correction and final confirmation; the coordinator's [observed native launch/follow-up receipt](standings-output-director-launch.json) records the actual project role/current model/`xhigh` launch. No visual finding remains. Final root integration/security/acceptance review remains a separate gate; these local checks do not mark T06 integrated/accepted or unlock T07.

No whole-app, physical-device, native three-minute scheduling/capacity, expanded player load, later artwork/binding or deployment claim. T07 remains dependent on root's independent integration and acceptance of this candidate.


## Candidate handoff

Merged the actual current integration tip `4255f9feaff67f9d14668c713b1ab5bd38fd2ba1` by fast-forward before the task commit. Its changes were documentation/manifest only. All six qualified BEAM sources and the final browser CSS/JS/template manifest still match current bytes; current E2E strict types and diff checks pass. All nine T06 criteria have scoped local implementation/evidence and the actual director's focused visual PASS. Next: root performs fresh independent integration/review and affected acceptance checks, updates its shared execution record/manifest/GitHub, then decides whether T07 is unlocked. No main merge, release or deployment.

## Session-revocation correction

The independent review subsequently rejected the candidate's real logout/reset cache-clearing path; the earlier local handoff above is historical and does not establish acceptance. The [focused correction receipt](issue-123-revocation.md) records socket-level failed-reauth handling, a data-free exact-room/original-user authorization probe, fresh RED/GREEN/current-source coverage and one actual logout/reconnect native case. It preserves ordinary unknown network loss, known-denial invalidation and the existing terminal-view boundary. Root still owns fresh independent integration review and T06 acceptance; T07 is not unlocked by this worker receipt.
