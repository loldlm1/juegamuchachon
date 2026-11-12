# Local agent setup audit — 2026-11-11

Initial requested scope: verify existing agent readiness and repair missing local setup. Starting checkout: clean `main`, `7eb833f6aa853ddde1766cf6b606f893e059ca26`, `/home/admin/juegamuchachon`. GitHub confirms PR129 merged to that commit. These are observed VPS results, not machine-specific rules or proof of another machine's setup. Historical specification receipts remain unchanged. At the initial handoff, no commit, push, release or deployment had been performed; the later restart/portability follow-up is recorded below.

## Current surface

The existing setup is usable: root instructions, tracker/domain/triage conventions, glossary/ADRs, specification records, project identity/Pixi skills, native art-director/Pixi-engineer roles, installed Matt/ECC workflows, authenticated GitHub access, PostgreSQL and Playwright Chromium. All five configured triage labels exist. The compatibility companion reports `current`, with no changes or unresolved choices. Native Codex0.167.0 strict configuration parsing passes. Existing hook/trust settings were left intact.

Repairs completed:

- Restored the application dependency tree with `npm ci --ignore-scripts --no-fund`; missing `pixi.js@8.14.1` is now installed. `npm ls --depth=0` passes; the lockfile is unchanged. The install audit reports zero application dependency vulnerabilities.
- Installed the absent external Pixi MCP cache outside Git at the documented per-operator location, exact revision `b85340fd652788a9d4b98e6b10e3e5a9f7e228ec`. Compared the reviewed lock SHA256 before locked installation/build. `reviewedSource()` verifies the revision, tracked-clean source, lock and all three generated JavaScript hashes.
- Added [agent setup guidance](../agents/setup.md), linked from root instructions and README. Corrected stale README game status and made the legacy `/home/loldlm` credential-path exception conditional on that operator host. No credentials were copied, created or changed.
- Repaired the existing [catalog smoke](../../test/e2e/catalog.spec.ts): scope unavailable labels to the custom-game card and assert Culebreo's current retired/disabled state.

All executing validation commands selected the installed asdf shims with `export PATH="$HOME/.asdf/shims:$PATH"`: Node24.16.0, npm11.13.0 and the pinned Elixir/OTP. The inherited parent environment selects Node24.6.0; this session-level PATH selection does not modify shell startup files or the already-running Codex process. Substantial checks ran serially under the current operator's private `spec117/verification.lock`; backend tests used partition `_agent_setup`, browser smoke used database `juegamuchachon_e2e_agent_setup` and port4198.

| Actual check | Result |
| --- | --- |
| `bin/mix-local compile --warnings-as-errors` | PASS |
| `bin/mix-local format --check-formatted` | PASS |
| `bin/mix-local assets.build` | PASS |
| `node --test assets/js/rebulu/*.test.ts assets/js/bolas/*.test.ts` | 116 passed; zero failed/skipped |
| `MIX_TEST_PARTITION=_agent_setup bin/mix-local test test/juegamuchachon_web/culebreo_retirement_test.exs test/juegamuchachon_web/rebulu_practice_journey_test.exs test/juegamuchachon_web/bolas_practice_journey_test.exs --seed 107107` | 13 passed |
| [Pixi tooling's focused coverage command](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/docs/agents/pixi-tooling.md#focused-checks) | 25 passed; zero failed/skipped |
| `PIXI_CHROMIUM_EXECUTABLE=<installed Chromium> node --test scripts/pixi-tooling/runtime.test.mjs` | 1 passed; real120×80 Pixi scene, labelled30×24 node, seven tools, refusal/cleanup checks |
| `E2E_DATABASE=juegamuchachon_e2e_agent_setup E2E_PORT=4198 npm run test:e2e -- test/e2e/catalog.spec.ts` | Initial stale-test failure reproduced; corrected rerun1 passed |
| Changed-document links/anchors, TOML parsing, whitespace and `git diff --check` | PASS; 34 local links checked |

The catalog failure was a test locator defect, not a new application-behavior RED: the global exact text locator matched both Culebreo and the custom card. Its corrected rerun preserves the custom-card visible labels/disabled buttons and replaces the obsolete preview-login expectation with unconditional retired Culebreo assertions. No production code changed. Independent review found zero required findings across the test and four guidance documents.

## Parity

Existing installed capabilities cover the needed workflows: Matt supports discussion/coordination; ECC supports implementation TDD, testing, security and verification; project skills/roles retain visual and Pixi authority. No additional plugin, general-purpose agent framework, hook or global MCP registration was needed.

A fresh actual named-role session `01a1ca46-f61f-7881-9ac2-90a71bfc5936` independently verified its native rollout fields: `agent_role=juegamuchachon-pixi-engineer`, `model=gpt-6.1-sol`, `effort=xhigh`. Its tool catalog exposed exactly seven native Pixi tools. One native `check_connection` call without a browser returned the documented owned-browser refusal. This proves fresh native discovery, launch and fail-closed tool consumption; the positive scene check above used the existing SDK fixture, not a native model scene call. The fixture left no lease, inspection lock or disposable profile.

## Primitive-only gaps

At the initial audit, the already-open root session retained its older catalog without Pixi tools; a fresh child successfully loaded them after cache installation. New sessions must select the pinned runtime and perform any ordinary native activation review. Neither configured files nor this audit substitutes for acceptance of future game/artwork work.

Measured tooling coverage from the focused native reporter: browser-worker100% lines, browser100%, guard27.59%, proxy97.44%; combined79.29% lines. The [existing qualified receipt](../work/spec117/issue-130.md#in-flight-transport-and-readiness-correction--2026-11-10) explains the mocked guard/child-map reporting boundary. A fresh exact-source union was not computed here; no whole-source80% or whole-application coverage claim is made. Full ExUnit/Playwright suites, sustained performance and physical-device acceptance were not rerun for this setup repair. Coverage thresholds and tests were not weakened.

## Missing integrations

No required local integration remains uninstalled. There is no repository CI workflow; strict TypeScript checking remains the explicitly recorded project limitation. Adding either is separate engineering work rather than a prerequisite for the existing local agent workflow.

The retained external tool lock reports ten already-documented advisories: one critical, six high, two moderate, one low. The [reviewed pin and stdio scope](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/docs/agents/pixi-tooling.md#reviewed-external-tool-setup) remain unchanged; no automatic audit repair or safety certification is claimed. This differs from the application's zero-advisory install result.

Dedicated staging credentials are absent on this operator host and were not provisioned. Image API entitlement was not exercised and no image was generated. These capabilities require their existing task-specific authorization; neither is needed for local development. Staging/production acceptance is not applicable to this local audit.

## Initial handoff

The initial next action was to start a fresh Codex session rooted in this checkout with the pinned toolchain selected as described in [setup](../agents/setup.md), then continue the existing scoped workflow. At that handoff, repository changes remained local and uncommitted for review.

## Restart and portable-machine follow-up

The owner restarted the session and explicitly requested verification, portable instructions for desktop/VPS cooperation, and a commit/push/new PR for these changes. The follow-up branch is `chore/portable-agent-setup`, retaining the original `7eb833f6aa853ddde1766cf6b606f893e059ca26` review baseline. This grant does not include a main merge or deployment.

Active guidance now resolves checkout/toolchain/Codex/private-state locations from the executing operator's environment, including `ASDF_DATA_DIR` when using asdf. It contains no named-user home paths. Shared task/PR/execution records and branch publication ownership coordinate source work between machines; caches, browser profiles, leases and local validation remain per machine. Existing private state locations are preserved. One same-host specification lock is shared across worktrees, with an explicit warning that local locks cannot serialize another host. Staging operations use one selected operator and authoritative TOTP state across machines; source-work permission grants no secret-copying or provisioning authority.

Restart verification establishes the previously missing parent-session activation:

- All seven native Pixi tool descriptors are exposed in the restarted root session. Native calls before and after the owned browser return the expected no-lease refusal.
- Four successful **parent-session native calls** (`check_connection`, `get_app_info`, `find_nodes`, `get_node`) inspected one owned existing-style real-Pixi fixture. The connection reports `connected:true`, `pixiAppFound:true`, stage/renderer/ticker present. The actual WebGL renderer/screen is120×80; `tooling-piece` at path`0/0` has bounds`10,12,30,24`.
- The configured project Pixi engineer actually launched as that native role with `gpt-6.1-sol` and effective `xhigh`, confirmed from allowlisted rollout metadata for session `01a1ca51-8d75-7941-a039-1fc9ee98d8a3`.
- Reviewed cache/source/build checks pass; strict Codex configuration validation exits0. In this CLI version, strict startup output contains `appServerVersion`/`configRequirements` only; native `codex mcp get` separately resolves the seven-tool project configuration.
- The installed Chromium headless-shell path was resolved from the current Playwright registry, without hard-coding a browser revision. One owned browser launch succeeded. Helper/browser/server termination, empty lease/inspection-lock/profile state, free9418 and verification-lock release were confirmed before other workloads. No credentials, gameplay or competitive routes were used.

`pixiVersion` and optional `worldAlpha` remain null observations. Actual app dependency remains locked to Pixi8.14.1. No performance, physical-device, owner-acceptance or other-machine execution claim follows from these VPS observations. The inherited shell still selects Node24.6.0 unless its version manager is activated; check commands explicitly selected pinned Node24.16.0/npm11.13.0 through `${ASDF_DATA_DIR:-$HOME/.asdf}/shims`. The portable guide tells operators to activate the actual toolchain before launching Codex so new MCP processes inherit it; no global shell/auth/trust setting was changed.

Fresh restart checks all passed, serialized after fixture cleanup under the current machine's existing verification lock:

| Actual follow-up check | Result |
| --- | --- |
| `npm ls --depth=0` | PASS; all locked direct dependencies installed |
| `bin/mix-local compile --warnings-as-errors`, `format --check-formatted`, `assets.build` | PASS |
| `node --test assets/js/rebulu/*.test.ts assets/js/bolas/*.test.ts test/benchmark/staging_agent.test.mjs` | 122 passed; zero failed/skipped; includes six synthetic private-path/credential/lock boundary cases |
| `MIX_TEST_PARTITION=_agent_restart bin/mix-local test test/juegamuchachon_web/culebreo_retirement_test.exs test/juegamuchachon_web/rebulu_practice_journey_test.exs test/juegamuchachon_web/bolas_practice_journey_test.exs --seed 107107` | 13 passed |
| `E2E_DATABASE=juegamuchachon_e2e_agent_restart E2E_PORT=4198 npm run test:e2e -- test/e2e/catalog.spec.ts` | 1 passed; owned local database/server/browser |

These are136 fresh focused tests plus the separate native scene calls. The unchanged tooling suite's earlier25 tests/SDK fixture and measured coverage remain the initial audit's evidence, not new restart runs. Strict TypeScript, full-suite coverage, CI and external dependency advisories retain the stated limits; no new production code or dependency was introduced.

Independent read-only review of the active guidance and catalog-test diff found zero required findings, including credential-helper/lock consistency and46 local paths/anchors. The accompanying PR owns the current publication/review state; historical audit observations above remain scoped to their original handoff.
