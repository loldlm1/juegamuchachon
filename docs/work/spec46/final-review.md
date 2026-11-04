# Specification46 combined review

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

## Coordinator disposition

- **Spec P1:** required real twelve-player target acceptance remains unperformed. It keeps the PR draft and requires the separate bounded staging grant after all authorized local work and review corrections are complete.
- **Spec P2:** a fresh ECC worker, `worker/spec46-final-review-fix`, owns a bounded causal input-to-actual-Canvas measurement and its real-game evidence. No formal FPS/latency budget is being introduced. The existing local proof remains correctly attributed to its earlier helper; it does not close this measurement requirement.
- **Standards P3:** accepted as a nonblocking maintainability heuristic. There is no observed arithmetic defect or selected geometry change; the measurement correction does not need a backend refactor. This is an explicit engineering judgment, not a claim that duplication is required or that the heuristic disappeared. No follow-up story is created here.

Standards: **0 hard violations, 1 nonblocking P3 heuristic**. Spec: **2 findings, worst P1**; P2 requires local correction and P1 requires separately authorized target evidence.
