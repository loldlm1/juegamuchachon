# Ticket112 — project art-director workflow

Implements [#112](https://github.com/loldlm1/juegamuchachon/issues/112) within [specification111](../../specs/project-visual-art-director.md). The [shared execution record](../spec-111.md) owns integration, runtime acceptance and GitHub/PR state. Original review baseline: `28784a19ae3674bd3dc4279b87941b34ac2dc2f6`; this worker started clean from integration `212a223a7123580adbd5ed49b093be5e15a3d69e` on `worker/spec111-112` in its isolated worktree.

## Delivered guidance and configuration

- One discoverable native [role configuration](../../../.codex/agents/juegamuchachon-art-director.toml), named `juegamuchachon-art-director`, covers direction, production guidance, critique and implementation handoff. It points to the rewritten local skill and pins neither model nor effort.
- Root [routing](../../../AGENTS.md) makes project-owned visual guidance authoritative for direct/delegated frontend/design work, excludes every ECC frontend/design skill locally (including frontend-specific accessibility), and retains other testing/security/backend support plus functional/accessibility requirements. It gives proportional role triggers and caller-selected `xhigh`/`max` policy without promising a running-agent effort switch.
- The completely rewritten [identity skill](../../../.agents/skills/juegamuchachon-identity/SKILL.md) adds practical briefs, deliberate visual choices, medium selection, actual-output critique and handoff while reusing canonical sources. Its [conditional production reference](../../../.agents/skills/juegamuchachon-identity/references/creative-production.md) preserves useful craft and production capabilities from the owner's archive/infographic, records the source fingerprints and explains adaptations. The original infographic is portable and byte-identical; the archive was inspected as text without execution or installing a competing skill.

Current marks, palette roles, Montserrat, canonical token/copy/state/inventory/provenance files and per-asset approvals remain authoritative. No application/gameplay code, dependency, artwork master/export, frozen Canvas reference, global setting, hook or model selection was changed. No new image was generated. The infographic is a process reference, not newly approved product art.

## Actual local validation — 2026-11-08

Used `skill-creator` for the substantial rewrite and `ecc:tdd-workflow` as the sole implementation/test provider, explicitly replacing delegated Matt TDD. This ticket changes guidance/configuration and copies an existing process reference; it introduces no application behavior. RED/GREEN tests, application/browser/performance suites and line/branch coverage are not applicable. No tests asserting prose were added; no ECC checkpoint commits were taken.

Applied `ecc:verification-loop` proportionally to the changed surfaces:

| Check actually performed | Result / limit |
| --- | --- |
| `python3 /home/loldlm/.codex/skills/.system/skill-creator/scripts/quick_validate.py .agents/skills/juegamuchachon-identity` | `Skill is valid!` |
| Python3 `tomllib` parse of the role | Required standalone `name`, `description`, `developer_instructions` strings present; no other keys, fixed model or reasoning override. Parsing alone proves no native invocation. |
| One-off Python3 direct resolution of Markdown links in root routing, skill and production reference | All 24 guidance links resolved from their containing files; rerun including this receipt resolved all 30 local links. |
| Source/copy byte comparison and SHA-256 inspection | Portable infographic exactly matches supplied 260,219-byte file, SHA-256 `1fc41b88fd7332e9cec690edbe52846adfd057ace8d1a7056aaa62c9918f2124`; archive and contained-skill fingerprints recorded in the production reference. |
| Direct newline/content inspection and `git diff --check` | Changed guidance/configuration uses LF with final newlines; whitespace check passed. Skill entry 958 words; conditional production reference 1,363 words. |
| Diff review and changed-guidance secret-pattern search | Scope limited to project guidance/configuration/reference/evidence; matches were explanatory token/credential vocabulary, no credential value. Canonical design/product/dependency paths have no worker diff. |
| Build/type/lint/unit/coverage | Not applicable to these instruction/configuration changes; existing technical checks remain available for later real surface/behavior changes. |

The role format follows the official [standalone custom-agent contract](https://learn.chatgpt.com/docs/agent-configuration/subagents). Installed CLI/server 0.167.0 and metadata-only exploration found supported `xhigh`/`max` for the unchanged selected model. Those observations are context, not this worker's runtime proof.

Before handoff, merged the then-current integration tip `2f9296f` (fast-forward, coordinator execution-record update) into this worker branch and reran skill, role-field, link, newline/copy and whitespace checks successfully. The worker did not edit the shared execution record.

## Required evidence still pending

**Not complete / not a dependency pass yet.** The coordinator will serialize the non-generating native smoke trial after this worker frees its child slot. It must connect actual role-selected child metadata (`agentRole` and native spawn source), loaded local instructions/skill, exposed caller effort and completed useful work on existing material. Both `xhigh` and `max` selection need exposed launch/configuration evidence. A role-shaped prompt, self-report, instruction-source path or parsed TOML alone cannot satisfy this gate. Current worker collaboration has no named-role selector; no hidden nested model session was launched.

Independent review of this substantial guidance change is also pending. The coordinator owns that review, runtime evidence, any follow-up corrections and the decision to integrate/accept #112 before starting either concept ticket. Local schema/link checks do not establish the missing required evidence. Staging/device/performance/release/deployment acceptance is outside this ticket.

Next action: run the supported serialized existing-material role/skill smoke and independent review, then append their actual evidence and resolve any finding before marking #112 accepted.
