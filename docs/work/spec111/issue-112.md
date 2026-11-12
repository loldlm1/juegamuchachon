# Ticket112 — project art-director workflow

Implements [#112](https://github.com/loldlm1/juegamuchachon/issues/112) within [specification111](../../specs/project-visual-art-director.md). The [shared execution record](../spec-111.md) owns integration, runtime acceptance and GitHub/PR state. Original review baseline: `28784a19ae3674bd3dc4279b87941b34ac2dc2f6`; this worker started clean from integration `212a223a7123580adbd5ed49b093be5e15a3d69e` on `worker/spec111-112` in its isolated worktree.

## Delivered guidance and configuration

- One discoverable native [role configuration](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/.codex/agents/juegamuchachon-art-director.toml), named `juegamuchachon-art-director`, covers direction, production guidance, critique and implementation handoff. It points to the rewritten local skill and pins neither model nor effort.
- Root [routing](../../../AGENTS.md) makes project-owned visual guidance authoritative for direct/delegated frontend/design work, excludes every ECC frontend/design skill locally (including frontend-specific accessibility), and retains other testing/security/backend support plus functional/accessibility requirements. It gives proportional role triggers and caller-selected `xhigh`/`max` policy without promising a running-agent effort switch.
- The completely rewritten [identity skill](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/.agents/skills/juegamuchachon-identity/SKILL.md) adds practical briefs, deliberate visual choices, medium selection, actual-output critique and handoff while reusing canonical sources. Its [conditional production reference](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/.agents/skills/juegamuchachon-identity/references/creative-production.md) preserves useful craft and production capabilities from the owner's archive/infographic, records the source fingerprints and explains adaptations. The original infographic is portable and byte-identical; the archive was inspected as text without execution or installing a competing skill.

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

## Native role and skill proof — PASS

The coordinator completed serialized, read-only native trials at both `xhigh` and `max` using the unchanged `gpt-6.1-sol` model. Each passing trial launched one configured `juegamuchachon-art-director` child and completed useful work on existing material without copying the role prompt or generating an image. The [portable proof](evidence/112/native-role-proof.json) retains filtered native fields, source/raw-evidence SHA-256 fingerprints, the actual useful child outputs and observation limits. Machine paths, session/thread identifiers, account data and private raw-log locations are omitted.

The evidence finalizer independently checked both raw artifacts before producing that receipt:

| Required observation | `xhigh` | `max` |
| --- | --- | --- |
| Child `agentRole` and native `source.subAgent.thread_spawn.agent_role` both identify the configured role | PASS | PASS |
| Child and native spawn source link to the actual trial parent | PASS | PASS |
| Child configured effort and native `subAgentActivity` start effort match the caller selection; current model preserved | PASS | PASS |
| Successful child reads of root `AGENTS.md` and the rewritten identity skill match the complete hashed source contents | PASS | PASS |
| Useful completed existing-material output with canonical constraints and a practical next gate | Culebreo cover critique | Identity/approval brief |

The child's successful source reads demonstrate local routing use; no ECC frontend/design skill invocation was observed. Native role metadata supplies the configured-role evidence that parsing, a role-shaped prompt or self-report could not. The first `xhigh` observer failed to retain native metadata and is excluded from the passing proof; the corrected observer captured it while the child was loaded. Configured effort and launch events are runtime metadata, not per-token execution telemetry or image-quality evidence.

The Culebreo critique inspected the existing master and 640×360 export and preserved the actual 320×180 CSS-size check as an unverified next gate after browser access was unavailable. This is a limitation of that existing-artwork critique, not a claim of new product/device acceptance. No new artwork, model migration, global configuration change or hidden concurrent trial was introduced.

## Review and integration handoff

The coordinator reported that independent merger review of candidate `4c456ae` and the raw native proof passed with no findings on 2026-11-08. That report covers the guidance/configuration and runtime artifacts; the final filtered receipt still needs merger readback. The evidence finalizer merged current integration tip `2327e4250ade3d2493c2e3b7e57291f26cf5184e` before final checks and did not edit the shared execution record.

Final direct validation passed: role fields; skill quick-validation (`Skill is valid!`); proof JSON/source hashes and privacy filter; 31 local Markdown links plus both proof artwork paths; LF/final newlines; unchanged 260,219-byte infographic fingerprint; and `git diff --check`. These checks add no application test or coverage claim.

**Native proof and candidate review pass; #112 is not yet a final integrated dependency pass.** The coordinator owns final filtered-evidence review and the integration/acceptance decision before either concept ticket starts. Staging/device/performance/release/deployment acceptance is outside this ticket. RED/GREEN tests and coverage remain not applicable to this evidence-only update.

Next action: check the filtered evidence, integrate this worker revision and record the coordinator's acceptance decision in the shared execution record.
