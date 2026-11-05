# Issue 77 — public-reference findings receipt

[Ticket #77](https://github.com/loldlm1/juegamuchachon/issues/77), under [specification #76](../../specs/culebreo-reference-and-tuning.md). Reconciled on 2026-11-05 against the fetched issue and its empty comment list. Review baseline: `main` at `37b79f005547bb4852176cfb1f9a0a2ffeb03d07`; worker started clean at integration commit `59856fc89ed31effe25d11f9ad5d52a3c8d2a212`.

The accepted [study](../../research/culebreo-gusania.md) and [portable observation summary](../../research/culebreo-gusania-evidence.json) already satisfy this ticket. Both are preserved byte-for-byte; this receipt is the only ticket change. The [discussion](../../plans/culebreo-reference-discussion.md#initial-public-reference-evidence) retains the initial landing capture and [Q10 acceptance](../../plans/culebreo-reference-discussion.md#research-stage-acceptance). Those prior research and acceptance results are historical; the checks below are fresh reconciliation evidence, not new live research.

| Acceptance criterion | Preserved evidence and current review |
| --- | --- |
| 1. Dated sources and evidence classes | Study “Research boundary and method,” “Published competitive rules versus project rules” and “Candidate technical investigations”; discussion “Initial public-reference evidence.” The public landing/rules references are dated 2026-11-05. Observed client behavior, publisher claims, recommendations and owner-selected project decisions remain distinct. |
| 2. Account-free gameplay and input actors | Study “Observed free gameplay”; summary observations `ev_5c867b…` and `ev_0bb70a…`. Free-room amount zero, transient game identity, pointer/held-Space exploration, result/collision feedback and retry are retained. REA observes; the supplementary Playwright run performs continuous inputs and two retries. |
| 3. Ineffective first boost probe and desktop notice | The first run's Space press followed death and cannot establish active boost. The lightweight notice appeared in desktop Chromium despite referring to a phone; its trigger, cause and transferable threshold remain unknown. |
| 4. Background alternatives | Discussion “Initial public-reference evidence” records automatic free-room viewing and scene updates. Study “Adult-tone direction and next design artifacts” distinguishes network-driven viewing, original captured footage, local simulation and a competitive spectator view. No design or service is selected or created. |
| 5. Different economic and recovery rules | Study's reference/project comparison separates collision-money transfers, in-play cash-out and restart credits from earned mass, finite Partidas, locked rosters, terminal settlement and saved-result/full-refund recovery. Existing platform financial boundaries remain governing. |
| 6. Explicit unknowns | Study and discussion keep hidden server authority, collision geometry/ordering, enforcement, bank delivery, human/bot population, indefinite worlds, late entry and performance acceptance unverified. Public client logic, payment claims and rules do not establish those properties. |
| 7. Portable evidence and limits | Summary identities, dates, scenario environment/browser, actions, steps, digests, passive capture window and completeness/filtering metadata match the retained exports. Passive attachment has no prior network activity or retained WebSocket connections/frames; no-truncation does not mean full traffic coverage. Raw paths remain temporary outside Git, without a durable replay/archive guarantee. |
| 8. Actual validation and bounded scope | Fresh direct checks below cover relevant local reader links/fragments, JSON and retained evidence consistency. No reference account, paid play, private access, cloning, load test, new live observation, application change or production asset was needed. |

## Direct checks

Checks ran from `/tmp/jm-spec76-issue77` on 2026-11-05. A temporary one-off Python artifact audit was used; no test framework, prose assertions or raw logs were added.

- Snapshot identity: the study is 14,593 UTF-8 bytes, SHA-256 `feed7713cb6dbedb6246b35bc4acedbcfe3a11e4db0afd9ca55e12ea15b60846`; the summary is 7,124 bytes, SHA-256 `d90b85422eb5af373f667fadcff7cbe42407f2961d03bf3e9447878a4d46f85a`. Both match the published Q10 snapshot metadata and embedded content in the fetched parent-issue comments.
- `python3 -m json.tool docs/research/culebreo-gusania-evidence.json > /dev/null`: exit 0. `python3 /tmp/jm-spec76-issue77-check.py`: PASS for both summary Evidence IDs plus the landing ID in all three available temporary exports; scenario environment/browser/actions/steps/start/digests, free join and boundary result; death before Space; passive HUD/window/completeness; and initial network-driven viewing. The passive source confirms no prior network activity or retained WebSocket connections.
- The same audit passed **46 local reader links, including 4 fragments**, balanced fences, trailing-whitespace and final-newline checks across this receipt, study, discussion, specification and ticket. It inventoried 21 external links without claiming network reachability.
- `git diff --check` and `git diff --cached --check`: exit 0.
- `git merge --no-edit spec/76-culebreo-reference`: fast-forwarded from startup to `3c7ad05fffa1c21a2c0fe1b9c2b3434decd18c12`; the affected direct audit and JSON/whitespace checks were rerun successfully on the reconciled tree. Shared discussion/index/manifest/execution-record changes came from the coordinator; this worker changes only this receipt.

RED/GREEN and code coverage are **not applicable**: this documentation-only ticket preserves accepted sources and records direct artifact/semantic review, as approved in the specification's Testing Decisions. No application build, behavioral test, browser journey, performance or physical-device check was run or claimed.

## Limits and handoff

The three temporary REA exports were available for this review; their future availability is not guaranteed. The supplementary Playwright three-life operator output and original unauthenticated rules-fetch response are not separate retained artifacts in this ticket, so their prior reported results were not independently replayed or re-fetched. No raw capture or credentials are committed. Public URL reachability and external payment/server claims were not revalidated. Existing observation limits remain intact; no unresolved documentation gap was found.

The coordinator owns the shared execution record, independent combined review, integration PR and tracker state. This receipt does not close #77 or claim the whole specification accepted or merged.
