# Ticket #67 independent integration review

**PASS for ticket integration after one bounded correction.** Room selection, conditions, reservation/waiting, readiness, rejoin and release specimens satisfy the [approved ticket](../../tickets/visual-identity-package/03-rooms-and-lobby.md). No unresolved material finding remains. This is not final specification review, owner acceptance of the complete package, a main merge, issue closure or deployment.

Reviewed on 2026-11-05 in isolated branch `merge/spec64-67-review`. Worker `83a0c8c46b44e73af8616067a418ca18c2087a94` was merged normally at `4d0af1f`; current integration metadata `67d747b6f31c6642c5a454b0b063a71575db3f9e` was merged at `5351f0f`. The immutable review baseline remains `main@5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. The coordinator retains shared execution-record/GitHub ownership. The reviewer read project/domain instructions, the specification/ticket, relevant lifecycle/financial/release ADRs, the installed hybrid execution contract and ECC verification/security/TDD/browser guidance.

## Corrected finding and TDD

The original room specimen displayed financial and lobby conditions but omitted the saved gameplay rules that the current application's `rooms_live.ex` presents through `GameComponents.instructions/1` before reservation. The reviewer added the discoverable native **“Cómo se juega esta partida”** disclosure: scoring/growth, wider turns, prepaid boost, contacts, mass retention and protected reappearance. It uses player-visible Spanish, adds no acknowledgement/consent gate or mechanic, and retains the separate synthetic-source reviewer panel. Canonical copy, state, guideline and component inventories were updated.

ECC TDD was the sole implementation cycle, replacing delegated Matt TDD. The new `saved gameplay rules can be inspected before reserving an entry` browser journey ran against the valid pre-fix bundle and failed because the disclosure was absent: **1 intended failure**, not setup failure. After the HTML correction, the same target passed **1/1 in 5.1s**; the test opens the disclosure by keyboard, checks material saved conditions and confirms 500 available/0 reserved and an enabled reservation action. The minimal correction reuses existing disclosure styling; no further refactor was needed. Optional checkpoint commits were not selected.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4190 npm run test:e2e -- test/e2e/identity_rooms.spec.ts --project=chromium --timeout=15000 -g 'saved gameplay rules' --output=tmp/spec64-67-review-rules-green
```

The RED used the same command with output `tmp/spec64-67-review-rules-red`. [Worker TDD/delivery evidence](issue-67.md) remains preserved separately.

## Independent verification

The initial unchanged worker replay passed **22/22**, zero skips, 143.85s. After the correction, the final combined replay passed **23/23**, zero failures/skips, **108.98s**, from 14:54:05 to 14:55:54 UTC. Node 24.16.0, npm 11.13.0, locked Playwright 1.64.1 / Chromium 156.0.8078.4; existing ignored node_modules symlink, no dependency install. A finite process owned its loopback Python server and stopped exactly that child; port 4190 was closed afterward. The coordinator's preview on 4174 was preserved.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4190 IDENTITY_ROOMS_EVIDENCE_DIR=tmp/spec64-67-review-final-evidence/rooms IDENTITY_EVIDENCE_DIR=tmp/spec64-67-review-final-evidence/catalog npm run test:e2e -- test/e2e/identity_rooms.spec.ts test/e2e/identity_catalog.spec.ts --project=chromium --timeout=30000 --output=tmp/spec64-67-review-final-browser-4190
```

[Machine-readable final result](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/rooms-review/validation.json) retains timing, command, versions, source hash and measured coverage. Rooms repeat **73/74 executed nested V8 function/block ranges, 98.65%; 25/25 functions**, above the applicable 80% target. This is not line/branch/byte coverage. The uncovered range is the long participant-name alternative in this coverage session; the independent layout journeys render that alternative. HTML/CSS/assets/docs have no invented coverage percentage.

| Check | Actual result |
| --- | --- |
| Static runtime/build | PASS: real files served and exercised; no bundle build step exists. |
| Syntax/types/lint | PASS: both JavaScript files pass `node --check`; actual Playwright TypeScript collection/execution and full immutable-baseline `git diff --check` pass. No bundle-specific type/lint script exists. |
| Runner isolation | PASS: without IDENTITY_REVIEW, all 12 room tests skip; opt-in without BASE_URL exits 1 during collection with the explicit error. No application startup. |
| Conditions/source arithmetic | PASS: pure `SnakeSteeringProfile.quote/freeze/schedule` evaluation with entry 100, fee 15%, capacity 4 and duration 300s returns release 0.2.0, speed 90/boost 150, cost 1 per 250ms and protection 2000ms. Prize rows are 120/50, 121/86/48 and 122/98/75/45; commission 30/45/60 restores totals 200/300/400. No application/database was started. |
| Inventory/links | PASS: all 19 accepted asset bytes/SHA256 hashes and inventory records remain unchanged; room/canonical-document relative paths and retained JSON resolve/parse. Original worker files/captures are preserved. |
| Security/scope | PASS: fixed local fixtures only, same-origin GET assets, no browser/request/HTTP errors or write requests. No credentials, storage, game transport, account/payment operation or external runtime dependency is introduced. Fixed innerHTML contains source-controlled markup; displayed names use textContent. Application, financial, game/release, dependency and deployment sources are unchanged. |

## Rendered and input observations

The reviewer inspected retained normal 320px list, portrait conditions, landscape countdown and desktop started layouts, then the corrected expanded-rules/prize-table captures at [320×812](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms-review/rules-and-payout-320x812.png), [390×844](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms-review/rules-and-payout-390x844.png), [844×390](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms-review/rules-and-payout-844x390.png) and [1280×800](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms-review/rules-and-payout-1280x800.png). Long names wrap; the narrow prize row wraps within its cell; vertical scrolling is intentional. The disclosure keeps lengthy rules optional while remaining discoverable before reservation. Text/non-color status, available/reserved/committed balances and separate inspection/reservation actions remain clear.

The final four layout journeys open both disclosures and verify page width, visible control geometry (at least 44px), trial clickability, focus, reduced motion and rendered contrast. New rules summary/body samples measure **16.18:1 / 9.88:1** in the retained [contrast records](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/rooms-review/contrast-rules-320x812.json). Existing shared focus/control colors remain unchanged.

Supplemental final-browser checks pass the actual 320px Tab order: return to rooms → gameplay rules → payout → reservation; Enter opens the rules with visible text. Emulated touch taps at 390×844 and 844×390 open rules, reserve, toggle Listo and release to 500/0. Both also verify native modal background focus isolation, Escape and rejoin-trigger focus restoration, with no browser errors or off-origin/write requests.

Competition remains explicitly pending #68, as allowed by #67. This is a local design specimen, not live admission/timing/finance or gameplay verification. Opera, physical tablet/phone, rendering performance, new sample artwork approval and whole-package acceptance remain separate. Target acceptance is not applicable to this local-only ticket. Next action: the coordinator integrates this reviewed branch, preserves parallel #66 work and continues the selected ticket graph on PR #75.
