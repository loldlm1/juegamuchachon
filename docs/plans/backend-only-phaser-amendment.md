# Backend-only continuation and future Phaser client

On 2026-11-07 the owner instructed: “deprecate the whole snake game natively created using raw canvas, just fix the backend issues of the game, keep the behaviors and game mechanichs” for a future Phaser implementation. This changes the current scope of [specification 97](../specs/backend-alignment-and-culebreo-tuning.md), especially [ticket 107](../tickets/backend-alignment/10-measured-game-release-selection.md) and [ticket 109](../tickets/backend-alignment/12-integrated-frontend-handoff.md), on the same draft [PR110](https://github.com/loldlm1/juegamuchachon/pull/110). It is an implementation-stage owner amendment, not a claim that original acceptance passed.

## Authorized checklist

- Freeze handwritten Canvas presentation at `b246b6033d2378686a5f9a677ab91f12b7bba7a0`. Add deprecation boundaries and retain the current client as a compatibility/reference implementation. Stop further Canvas features, optimization and renderer qualification; the planned updated-current native qualification was not started.
- Continue backend correctness, compatibility, authorization, privacy, finite lifecycle, exact financial outcomes and recovery work through the existing PostgreSQL HTTP/LiveView/Channel seams. Keep authoritative mechanics, saved offers/profiles/results and independent platform/design/game/rules versions.
- Preserve renderer-neutral transport/protocol, browser-local practice mechanics, saved-frame parity fixtures and gameplay evidence for a future client. Preserve harmless own-body contact, controlled coiling, turn behavior, earned/paid Impulso credit, scoring, protection and opponent-contact rules. Deprecating presentation does not authorize changing these rules.
- Separate paid-credit server assertions from the old Canvas bridge so ordinary backend verification launches no game renderer. Keep the three original pixel cases available through explicit `legacy_canvas` inclusion; retain independent narrow geometry and pure practice/protocol checks.
- Complete applicable backend verification, security review and contributor handoff. Report actual coverage against the unchanged at-least-80% threshold, failures and limits. No failed measurement becomes PASS.

## Acceptance disposition

| Boundary | Current disposition |
| --- | --- |
| Backend rules, admission, sessions, sequences, reconnect, finality, ledger, recovery and saved readers | Active requirements. Functional journeys may advance a controlled server clock; native timing/capacity claims require actual matching workloads. |
| Server resource budgets | Active. The last extended-resource authoritative-step mean was **0.344125ms against a 0.328ms ceiling**. It remains a failed observation; renderer deprecation neither fixes nor waives it. Other workload-specific ceilings retain their original attribution. Missing strict 48-point/208-arc and 119-point/528-arc coverage prevents an extended-body capacity claim. |
| Raw Canvas drawing, mounted controls, camera, FPS, pixel and wire-arrival-to-draw qualification | Frozen legacy reference; no longer an acceptance gate for the backend-only subset by this explicit owner decision. Existing failed/unavailable observations remain failed/unavailable. Future Phaser visual/input/renderer acceptance needs its own selected work. |
| Pure local practice and transport/protocol semantics | Retain and verify relevant reusable mechanics/contract behavior. They acquire no competitive or financial authority. |
| Faster-verification follow-up Q9 | **Improvement not demonstrated.** The earlier approved total-time-to-verified-resolution criterion remains unresolved; this amendment does not infer its waiver from Canvas deprecation. Retain A1/B1 misses, timings and independent cases. Backend functional progress is not evidence that Q9 passed. |
| Frontend handoff | Deliver actual backend contracts, examples, support/deferral mapping and independent-version compatibility. Identify deprecated presentation and future Phaser work explicitly. Do not claim a delivered Phaser client or complete rendered gameplay acceptance. |
| Original parent/story completion | Keep #97/#107/#109 open and PR110 draft while required backend evidence, handoff/review or unresolved follow-up disposition is missing. Partial backend verification does not close the original parent. |

## Future client and limits

[Game client boundaries](../agents/game-clients.md) owns the source inventory and preservation contract. Phaser implementation, package installation, skills/MCP setup and optional PixiJS/Three.js integration are future work. Phaser's official skills provide engine guidance; its optional Editor MCP and hosted Game Agent MCP are separate tools, not automatic orchestration of our Codex subagents. No cloud account/subscription or global configuration is selected here.

Official references: [Phaser core scene skill](https://github.com/phaserjs/phaser/blob/master/skills/scenes/SKILL.md), [Editor MCP](https://docs.phaser.io/phaser-editor/ai/mcp-server) and [hosted Game Agent MCP](https://github.com/phaserjs/phaser-game-agent). The hosted agent uses a separate cloud workspace/account; it is not required to use the local engine. No Phaser MCP tool was configured in the executing session.

The original approved specification/ticket bodies and publication hashes remain preserved below their amendment notices and in the publication bundle. Historical receipts remain evidence for their named source/workload only. The immutable review baseline stays `e3fbde0dcb579cf3cadfff2155c006240542526c`.

No final main merge, external release, deployment, staging, SMTP/provider activation, credential reset or physical-device acceptance is authorized. Keep frontend and backend staging together. [Execution record](../work/spec-97.md) tracks the actual implementation and next action.
