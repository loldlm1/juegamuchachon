# Ticket107 held-out resolution trial A1

Scope: the configured mouse-button chord report in prepared, unreleased game0.5.2; arm A uses the existing application journey. This is one prospective trial, with independent review still owning the final endpoint. It establishes client input ownership only. No efficiency, authoritative paid credit, financial correctness, sustained performance or overall ticket acceptance claim follows.

## Source, method and environment

- Frozen protocol: `6adfb81:docs/work/spec97/issue-107-heldout-resolution-protocol.md`. Product/review baseline: `02b24ecac90d4da5169e029065185045d391a19f`.
- Isolated branch `trial/spec97-a1`, worktree `/home/loldlm/elixir_projects/juegamuchachon-a1`. The worker received the observable symptom/oracles and did not inspect another trial, repair or source-audit explanation.
- Extended `test/e2e/snake_controls.spec.ts`, reusing normal registration/email confirmation, account funding, admission, authenticated opponent setup, mounted current controls, existing WebSocket observation and guarded fixture cleanup. No full-match wait was added; controlled clock advancement occurs only for terminal cleanup.
- New owned database `juegamuchachon_e2e_spec97_a1_chords`, application port4117, existing PostgreSQL127.0.0.1:55476. Only trusted `.env.dev` was copied temporarily; `.envrc` and administrator/cohort credentials were not read or changed.
- Warm locked dependencies and npm installation reused through symlinks; the existing `_build` was copied with reflink fallback. No dependency installation. New worktree, application compilation/assets, database creation/migration/seeds, browser startup and repeated setup all count in measured time. Existing helpers ran `esbuild.install --if-missing` against the reused installed binary.
- Node24.16.0; actual native Chrome156.0.8078.4, Playwright1.64.1 default cached headless launch, viewport1280×1000/DPR1. The live process path was observed as `/home/loldlm/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell`; no executable override.
- Driver host: AMD A8-3850, four logical/available CPUs, affinity0–3, kernel-visible memory7263068160bytes, kernel7.2.15-76070215-generic. Cgroup-v2 ancestors incomplete; finite CPU/memory upper bounds and installed DIMM capacity unknown. Actual renderer/GPU backend was not captured. Existing GUI/background load remained unisolated; root reported two short Node writer probes totaling under two seconds, with no competing heavy test/browser workload. These facts do not establish a slowdown cause.

## Intended RED, repair and GREEN

Native RED executed before production edits. Chrome delivered trusted `pointerdown(button0,buttons1)`, then `pointermove(button2,buttons3)`, then `pointermove(button0,buttons2)`. After primary release while secondary remained held, outgoing boost intent and mounted `aria-pressed` stayed true instead of false. The narrow case failed on that intended ARIA oracle; cleanup completed. The supplementary unit regression then produced12passed/1intendedfailed.

The minimal repair applies only to prepared0.5.2: retain the mouse pointer that began on the arena, derive mouse boost from its current configured `buttons` bit (primary1, middle4, secondary2), update on native chord `pointermove`, and clear ownership at reset/cancel/disposal. A held pointer that began outside the arena cannot acquire boost. Keyboard/native-button/touch holds remain separate sources.

Focused unit GREEN:13/13. Initial application GREEN passed38 assertion checkpoints, but independent review found that retained checkpoint samples were taken before wire polling completed: eight saved outgoing samples were stale. `green-native.json` is retained as a superseded pre-poll snapshot artifact, not38 verified final snapshots.

Review also found that the appended trial would otherwise run during the existing documented legacy controls command. The new describe now requires explicit `E2E_MOUSE_CHORDS=1`; opted-in execution retains the fail-safe owned-database/artifact guards. Discovery under the documented legacy database confirms the original test remains enabled and the trial is skipped; this was discovery, not a second execution of the legacy journey.

Both review findings changed tests/evidence only. The corrected same-case rerun passed:38/38 retained final snapshots agree with expected ARIA and outgoing intent,59 native events are trusted, and browser errors are empty. It covers both acquisition/release orders, independent keyboard ownership, secondary/middle remaps, disabled mouse binding, resize reset and native navigation disposal. Earlier evidence and the explicit correction rerun remain recorded; there were no setup failures or silent pass retries.

## Checks and limits

- Full existing selection: all25 sorted `assets/js/snake/*.test.ts` files plus `assets/js/game_diagnostics.test.ts`, Node `--test-concurrency=1`:165/165passed, zero skipped/failed. Coverage:97.37%lines,92.30%branches,91.73%functions; controls98.88/92.06/86.84. The global80% line/branch/function thresholds passed.
- Coverage options: `--experimental-test-coverage --test-coverage-include=assets/js/snake/*.ts --test-coverage-include=assets/js/game_diagnostics.ts --test-coverage-exclude=**/*.test.ts --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 --test --test-concurrency=1`; exact expanded selection is in private `commands.jsonl`.
- Existing targeted esbuild check passed: `_build/esbuild-linux-x64 assets/js/snake/controls.ts --bundle --target=es2022 --platform=browser --outfile=<private>/controls.js`. Diff whitespace check passed. No configured TypeScript checker or JavaScript lint result is claimed.
- Uncovered controls lines129–130 are the existing joystick keyboard body. Broader existing practice/worker error-path gaps remain; the report does not claim100% coverage. Backend tests and broad unrelated application journeys were not rerun for this client-only repair.
- Scoped input/privacy review: preferences still use existing validation; the repair retains bounded pointer identity/boolean state, the same outgoing shape and transport, and existing server authority. No new dependencies, credentials, SQL/API changes or secret-pattern findings in changed source/test files.
- The application arm additionally sees downstream WebSocket `input` frames. That is extra coverage beyond the common client-intent/ARIA oracle; it does not prove server-paid boost, credit, exact settlement or physical latency.

## Release compatibility

The approved protocol identifies0.5.2 as a prepared unreleased candidate, so this repair stays within that candidate identity. Explicit unit controls preserve the prior pointerdown/final-release interpretation for saved0.1.0–0.5.1 and the unspecified legacy path. The source guard leaves earlier runtime event behavior intact. There is no0.5.3 promotion, backend/default change, contract/reader/financial change or released-content rewrite. Independent review agrees that this source boundary satisfies the selected release requirement.

Root requested a post-check merge of integration`95c9726`, whose changes are documentation and benchmark report formatting. A scoped comparison against the frozen baseline confirmed identical client/backend/application harness inputs before the merge. The isolated repair remains the only client product difference; no other trial source is merged. This merge and its checks remain inside the timing interval.

## Timing, evidence and cleanup

Coordinator start:2026-11-07T15:00:51.827090+00:00 / host monotonic62023336651297ns, before worker inspection/setup. Private artifacts are under `/home/loldlm/.local/state/juegamuchachon/spec97-heldout-resolution-20261107/a1` (directory0700, files0600): `coordinator-timing.json`, `phases.jsonl`, `commands.jsonl`, all command logs, `red-native.json`, superseded `green-native.json`, corrected `review-green-native.json`, environment/path metadata, security review and `cleanup.json`.

The table records whole command intervals, including setup, waits, cleanup and failures; it is not subprocess CPU time. Gaps between commands contain inspection, authoring, diagnosis/repair, evidence review, coordination/reviewer waiting, documentation and local Git work. All gaps remain in the overall coordinator interval; these mixed activities are not separately apportioned. Root owns the final UTC/monotonic endpoint after independent review, corrections and cleanup; no total resolution or complete phase-attribution claim is made here.

| Command phase | UTC start | UTC end | Monotonic seconds | Exit |
| --- | --- | --- | ---: | ---: |
| red | 2026-11-07T15:04:18.071057+00:00 | 2026-11-07T15:06:52.355878+00:00 | 154.284858 | 1 |
| unit-red | 2026-11-07T15:07:46.343710+00:00 | 2026-11-07T15:07:47.958162+00:00 | 1.614460 | 1 |
| unit-green | 2026-11-07T15:08:19.626379+00:00 | 2026-11-07T15:08:20.980737+00:00 | 1.354355 | 0 |
| green | 2026-11-07T15:08:34.916070+00:00 | 2026-11-07T15:10:48.794255+00:00 | 133.878205 | 0 |
| client-coverage | 2026-11-07T15:10:59.283363+00:00 | 2026-11-07T15:11:30.534615+00:00 | 31.251309 | 0 |
| controls-bundle | 2026-11-07T15:11:54.125408+00:00 | 2026-11-07T15:11:54.173620+00:00 | 0.048237 | 0 |
| diff-check | 2026-11-07T15:11:54.868179+00:00 | 2026-11-07T15:11:54.885225+00:00 | 0.017020 | 0 |
| fixture-audit | 2026-11-07T15:13:21.281089+00:00 | 2026-11-07T15:13:29.583062+00:00 | 8.301983 | 0 |
| database-cleanup | 2026-11-07T15:13:30.178071+00:00 | 2026-11-07T15:13:35.527365+00:00 | 5.349350 | 0 |
| review-green | 2026-11-07T15:15:03.371295+00:00 | 2026-11-07T15:17:11.102368+00:00 | 127.731078 | 0 |
| review-fixture-audit | 2026-11-07T15:18:07.884457+00:00 | 2026-11-07T15:18:12.869265+00:00 | 4.984792 | 0 |
| review-database-cleanup | 2026-11-07T15:18:13.241880+00:00 | 2026-11-07T15:18:16.727552+00:00 | 3.485701 | 0 |
| legacy-discovery | 2026-11-07T15:18:17.069404+00:00 | 2026-11-07T15:18:19.034922+00:00 | 1.965555 | 0 |

First cleanup audited zero synthetic fixture users and dropped the owned database; the review correction then recreated it and repeated the audit/drop. Final worker process/fixture cleanup at2026-11-07T15:19:20.964440+00:00 /63132473999406ns confirmed port4117 closed and no owned Chrome/Node/BEAM service remaining. The clock, temporary trusted environment copy and raw Playwright result directory were removed. The existing PostgreSQL service, operator identities/cohort, shared dependency caches and review worktree were preserved. Both cleanup intervals and the review rerun count toward the trial.

Phase: scoped task commit and read-only independent-review handoff. Required next action: root/reviewer verifies the final committed revision and cleanup, resolves any further findings and records the final common endpoint/timer. No external tracker write, main merge, release or deployment occurred.
