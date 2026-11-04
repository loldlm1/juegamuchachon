# Specification46 combined review

Current disposition after correction: **P2 is locally closed; P1 required staging acceptance remains open.** The original reports are retained below; current closure follows them.

Immutable baseline `fca48744c6aab723843178d94300b40856eb6285`; reviewed integration `b67d75f5abb0e8c96b34ed84e9b20e4378eddeca`. Two fresh independent read-only agents applied Matt’s `code-review` skill in parallel. Their reports are retained separately below; later test evidence is in [merge59](merge-59.md).

## Standards

Reviewed `b67d75f5abb0e8c96b34ed84e9b20e4378eddeca` against immutable baseline `fca48744c6aab723843178d94300b40856eb6285` with `git diff fca48744c6aab723843178d94300b40856eb6285...b67d75f5abb0e8c96b34ed84e9b20e4378eddeca` and the supplied full commit/path lists.

No documented-standard violations identified in the inspected source. The fixed readers, independent release identity, saved conditions, aggregate admission gate, server-authoritative outcomes, platform settlement/recovery, exact monetary arithmetic, per-game settings/statistics and browser-local Práctica follow the applicable project rules. The operational packet explicitly keeps real staging acceptance **NOT PERFORMED** and requires a separate target grant.

- **[P3] Possible Duplicated Code — judgement call, nonblocking:** `lib/juegamuchachon/games/snake.ex:361` and `lib/juegamuchachon/games/snake_comeback.ex:316` introduce identical point-to-segment distance implementations: `if dx * dx + dy * dy == 0` followed by the same clamped projection and square-root expression. Pickup geometry uses the private copy; return safety and `SnakeContact` use the exported copy. A correction to this shared arithmetic now needs two edits and can drift between pickup and safety/contact calculations. Consider one pure geometry helper reused by these backend callers. This is a Fowler-baseline heuristic, not a hard rule breach; it concerns shared arithmetic, not intentionally preserved saved-contract readers or the separate browser-local mechanics.

Read-only review of source and evidence attribution; no tests, builds, browsers, network calls, package installs, repository changes or target actions performed. Recorded local checks do not establish target acceptance.

Standards: **0 hard violations; 1 nonblocking P3 heuristic.**

## Spec

Pinned baseline: `fca48744c6aab723843178d94300b40856eb6285`.
Reviewed revision: `b67d75f5abb0e8c96b34ed84e9b20e4378eddeca`.
Comparison: `git diff fca48744c6aab723843178d94300b40856eb6285...b67d75f5abb0e8c96b34ed84e9b20e4378eddeca`; supplied nonempty changed-path and complete commit inventories retained. Read-only source/document inspection; no tests, builds, browser/network/target activity or repository/GitHub mutations.

1. **P1 — Required target acceptance remains missing.** Approved T13:15 requires “Run the actual twelve-active-player game … on an identifiable staging artifact under applicable operational authorization”; T13:20 explicitly says “required missing staging evidence blocks readiness” (`docs/tickets/snake-primitive/13-real-game-staging-acceptance.md`). `docs/work/spec46/issue-59-owner.md:3–5` states target acceptance is NOT PERFORMED. The executable target driver initializes the same unperformed status (`deployment/acceptance/snake-staging.mjs:13`); the successful recorded run is local. Retain draft status until the separately authorized target run and its required readbacks/measurements pass. This is an unsatisfied acceptance requirement, not authorization to deploy.

2. **P2 — The input-response measurement is incomplete even before the target run.** Approved spec:129 requires “client frame timing and input response measured separately from server work and delivery/RTT”; spec:170 requires the baseline “with client frame timing/input response” (`docs/specs/snake-primitive.md`). `deployment/benchmark/snake-observer.mjs:58` unconditionally reports both input-to-visible and state-to-render response unavailable; its measured event→send and event→matching ACK stop at transport/acceptance. The workload checks visible draw counts (`deployment/acceptance/snake-workload.mjs:103`) and can return success at line116 without a client-visible response observation. The packet accurately discloses this (`docs/work/spec46/issue-59-owner.md:43–48`), but disclosure does not supply the selected measurement or establish basic responsive play. Add a bounded attributable client response measurement/usability observation and carry it into target evidence. No formal FPS or latency budget is imposed.

No additional concrete mechanics/economics mismatch or unrequested product scope was established in the inspected implementation. Two Spec findings; worst severity P1.

## Original coordinator disposition

- **Spec P1:** required real twelve-player target acceptance remains unperformed. It keeps the PR draft and requires the separate bounded staging grant after all authorized local work and review corrections are complete.
- **Spec P2:** a fresh ECC worker, `worker/spec46-final-review-fix`, owns a bounded causal input-to-actual-Canvas measurement and its real-game evidence. No formal FPS/latency budget is being introduced. The existing local proof remains correctly attributed to its earlier helper; it does not close this measurement requirement.
- **Standards P3:** accepted as a nonblocking maintainability heuristic. There is no observed arithmetic defect or selected geometry change; the measurement correction does not need a backend refactor. This is an explicit engineering judgment, not a claim that duplication is required or that the heuristic disappeared. No follow-up story is created here.

Standards: **0 hard violations, 1 nonblocking P3 heuristic**. Spec: **2 findings, worst P1**; P2 requires local correction and P1 requires separately authorized target evidence.

## Local closure after independent integration

Correction merge `517e7eb2dc76e4c0079516b624e0d9a3bcc707b9`, independent evidence `05de9f99cdd6afc84aafe34249d49807d2df8ee8`; immutable baseline remains unchanged. [Independent integration/checks](merge-final-review-fix.md) bind the measured helperf9, image990, raw receipts and successful463.25s response-only proof. Both material merger findings were fixed in fresh ECC workers and verified. All later changes are tests/evidence; application/build inputs remain exact990.

### Standards closure

No hard documented-standard violation remains. The original nonblocking P3 geometry-duplication heuristic remains accepted for the recorded reason; it was not silently refactored or declared absent. Private diagnostic creation now preserves occupied files/symlinks with exclusive creation and exact permissions; the portable fixture preserves every assertion. Source/security/coverage and actual restrictive/default-umask checks are recorded in the independent evidence.

### Fresh Spec closure

Fresh independent Spec closure review, read-only, using the selected native Matt code-review axis. Immutable baseline `fca48744c6aab723843178d94300b40856eb6285`; reviewed worker `f082865d4e21df25adc57b2b9399b1b2c81bc7ad`. Independently confirmed merge `517e7eb2dc76e4c0079516b624e0d9a3bcc707b9` has an identical tree. Original cumulative findings remain the starting point (`docs/work/spec46/final-review.md:23–27`).

- **P2 locally CLOSED.** Spec:129 requires “client frame timing and input response measured separately from server work and delivery/RTT”; T13:17 repeats that distinction. `deployment/benchmark/snake-visible.mjs:28–75` now requires a previously accepted/drawn false baseline, actual boost event, matching accepted command, later paid own boost, real own halo/label draw and changed visible pixels. `snake-observer.mjs:12–18,58–72` binds socket lifecycle and actual Canvas completion; `snake-workload.mjs:48–52,134` rejects a run without qualified samples from both renderers. I inspected production-renderer alignment, adversarial coverage source and actual raw receipts; all five raw hashes/lengths match the committed equality packet. The same N12/300s local run reports desktop1 at1202.4ms and touch2, mean1847.6ms/max1962.9ms, separately from frame/RTT/server metrics. Tiny samples, observer overhead, headless emulation and saturated shared local host are disclosed; no physical-display or formal-latency claim is made. Helpers equal measured `f9bc51830eb9616f050e5becc4d138157e4a14db`; application/build inputs equal image990. New response-only evidence is correctly separate from inherited preservation proof.
- **P1 remains OPEN and is the only required Spec blocker.** T13:15 requires “on an identifiable staging artifact under applicable operational authorization”; T13:20 says “required missing staging evidence blocks readiness.” `docs/work/spec46/issue-59-owner.md:3–7,120–153` still accurately records target acceptance NOT PERFORMED and a separately bounded grant. Local success cannot close it. Keep PR60/#46/#59 open/draft pending authorized target proof.

No additional concrete wrong, partial or unrequested requirement was established in the correction. Accepted nonblocking Standards P3 remains unchanged. No tests/build/browser/network/container/GitHub writes performed. Evidence pointers: `final-review-fixes.md:162–235`, `final-review-source-equality.json`, `final-review-rehearsal.json`, `issue-59-owner.md:27–100`; raw `final-review-fix/touch/` and independent `merge-final-review-fix/raw-proof-independent.json`.

Current summary: **Standards0 hard violations/1 accepted nonblocking P3. Spec1 required open P1 target finding; P2 resolved locally.** Target evidence remains mandatory; local success grants no deployment, final merge or readiness.
