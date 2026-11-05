# Published visual identity package tickets

Status: the owner approved all ten slices under explicitly selected `mattpocock-skills:to-tickets`. Children **#65–#74** are published under [specification #64](https://github.com/loldlm1/juegamuchachon/issues/64) with `ready-for-agent` and the 15 approved native blocking edges. Primary and independent live verification passed. The parent's content and state are preserved.

This divides the agreed local visual package into **10 demoable slices**, covering all **126 source stories** with **15 direct blocking edges**. It does not add application integration, live financial/account actions, game mechanics or a release. Review-time T-keys are retained beside their actual canonical GitHub issue numbers below.

## Published slices and direct blockers

| Key | GitHub issue | Approved source body | Direct blockers | Independently reviewable result |
| --- | --- | --- | --- | --- |
| T01 | [#65](https://github.com/loldlm1/juegamuchachon/issues/65) | [Approve the platform identity through a working welcome/catalog](01-brand-and-catalog.md) | None | Real mascot/Culebreo cover, editable brand marks, canonical token/guideline seed, local font, catalog copy/states and browser evidence; representative owner approval. |
| T02 | [#66](https://github.com/loldlm1/juegamuchachon/issues/66) | [Review Culebreo through the complete Práctica journey](02-culebreo-practice.md) | [#65](https://github.com/loldlm1/juegamuchachon/issues/65) | Readable gameplay kit in instructions/active/completed/error practice specimens, relevant controls, copy and future-item/skin guidance. |
| T03 | [#67](https://github.com/loldlm1/juegamuchachon/issues/67) | [Review choosing a room and reserving a place](03-rooms-and-lobby.md) | [#65](https://github.com/loldlm1/juegamuchachon/issues/65) | Room selection, offered conditions and lobby/reservation/rejoin/cancel states with accurate synthetic amounts and actions. |
| T04 | [#68](https://github.com/loldlm1/juegamuchachon/issues/68) | [Review the complete competitive presentation](04-competitive-presentation.md) | [#66](https://github.com/loldlm1/juegamuchachon/issues/66) | Immersive connecting/active/reconnecting/end specimens with contextual menu, controls and truthful continued-play wording. |
| T05 | [#69](https://github.com/loldlm1/juegamuchachon/issues/69) | [Understand results and rankings without misleading financial cues](05-results-and-rankings.md) | [#65](https://github.com/loldlm1/juegamuchachon/issues/65) | Ties, entry/prize/net outcomes, pending/refund receipts and daily/weekly ranking examples. |
| T06 | [#70](https://github.com/loldlm1/juegamuchachon/issues/70) | [Review account access, verification and recovery](06-account-access.md) | [#65](https://github.com/loldlm1/juegamuchachon/issues/65) | Registration/login/settings and verification/recovery/username variants preserving ADR 0008, with accessible local forms and feedback. |
| T07 | [#71](https://github.com/loldlm1/juegamuchachon/issues/71) | [Review chapitas and activity across operation outcomes](07-chapitas-and-activity.md) | [#65](https://github.com/loldlm1/juegamuchachon/issues/65) | Available/reserved summaries, simulated forms/activity and validation/pending/completed/failed states. |
| T08 | [#72](https://github.com/loldlm1/juegamuchachon/issues/72) | [Give the two future-game concepts finished catalog identities](08-future-game-catalog.md) | [#65](https://github.com/loldlm1/juegamuchachon/issues/65) | Real Corredera/Pinta la Zona catalog art, optimized exports and clearly conceptual/unavailable responsive cards. |
| T09 | [#73](https://github.com/loldlm1/juegamuchachon/issues/73) | [Compare Culebreo artwork costs in matched local scenes](09-rendering-comparison.md) | [#66](https://github.com/loldlm1/juegamuchachon/issues/66) | Deterministic sparse/crowded comparisons, asset/frame evidence and separately identified browser/device gaps. |
| T10 | [#74](https://github.com/loldlm1/juegamuchachon/issues/74) | [Prove portable identity reuse and present the final package](10-portable-identity-handoff.md) | [#67](https://github.com/loldlm1/juegamuchachon/issues/67), [#68](https://github.com/loldlm1/juegamuchachon/issues/68), [#69](https://github.com/loldlm1/juegamuchachon/issues/69), [#70](https://github.com/loldlm1/juegamuchachon/issues/70), [#71](https://github.com/loldlm1/juegamuchachon/issues/71), [#72](https://github.com/loldlm1/juegamuchachon/issues/72), [#73](https://github.com/loldlm1/juegamuchachon/issues/73) | Complete local navigation/inventories, portable sources, thin identity skill, web/game reuse demonstrations and revision-linked acceptance packet. |

## Dependency graph

```mermaid
flowchart TD
    T01["T01 / #65: approved brand + catalog"]
    T02["T02 / #66: Culebreo practice"]
    T03["T03 / #67: rooms + lobby"]
    T04["T04 / #68: competition"]
    T05["T05 / #69: results + rankings"]
    T06["T06 / #70: accounts"]
    T07["T07 / #71: chapitas + activity"]
    T08["T08 / #72: future-game cards"]
    T09["T09 / #73: rendering comparison"]
    T10["T10 / #74: portable skill + accepted handoff"]
    T01 --> T02
    T01 --> T03
    T01 --> T05
    T01 --> T06
    T01 --> T07
    T01 --> T08
    T02 --> T04
    T02 --> T09
    T03 --> T10
    T04 --> T10
    T05 --> T10
    T06 --> T10
    T07 --> T10
    T08 --> T10
    T09 --> T10
```

The initial frontier is [#65 / T01](https://github.com/loldlm1/juegamuchachon/issues/65). After its visible identity sample is approved, #66/#67/#69/#70/#71/#72 can proceed independently. #68 and #73 need the actual Culebreo gameplay artwork from #66; neither needs every web mockup. #74 joins all branches. There are no transitive/redundant direct edges.

## Why these slices

- T01 is a complete visible tracer, not a separate asset, token, tooling or documentation foundation. It supplies real detailed artwork, editable simple graphics, warm copy, a local catalog, source/export/provenance records and rendered/browser proof. It owns the specification's existing representative guideline/mascot/sample approval gate. Subsequent work builds from that approved identity.
- The running application already has an external-base Playwright option suitable for a loopback static server. No application prefactor, new backend/API/schema slice or new testing framework is necessary to make this package possible.
- Every visible slice owns its relevant copy inventory, meaningful state matrix, source/export records, responsive/accessibility review and focused browser evidence. These are not deferred to a horizontal final copy/polish/test ticket.
- Rooms, results/rankings, accounts, chapitas/activity and future-game cards can be reviewed with synthetic data and the common identity. They do not genuinely require completed competitive gameplay mockups. T04 can demonstrate connection/end states before T03/T05 finish; the assembled handoff later reconciles navigation.
- T02 keeps the actual gameplay kit with a complete Práctica visual journey and its crowded readability checks. Future pictured items and head/body-skin compatibility remain labeled guidance, not implemented abilities or a cosmetic library. T09 measures those actual art choices without a whole-game acceptance claim.
- T05 joins result receipts and rankings because they share readable placement/data and net-outcome semantics. T07 owns the distinct balance/operation journey; the two coordinate shared amount/status components without a false blocker.
- T10 completes actual reusable identity routing and verifies portability with the assembled inventory, rather than publishing a skill that points to unfinished content. It includes the parent-required final human review; earlier slices must already have their relevant checks and representative approval evidence.

## Acceptance and scope boundaries

All tickets inherit the parent specification, glossary, approved references, current ADRs and confirmed local review-bundle seam. The package uses minimal standalone HTML/CSS/presentation JavaScript and the existing pinned browser tools, without starting Phoenix/PostgreSQL or exercising deployed accounts.

The owner approved the discussion and selected ticket drafting; that is not approval of unseen artwork. T01 includes an early representative guideline/mascot/catalog checkpoint, preserving the parent's master-before-variants rule. T02 presents the representative gameplay sample and records feedback/pending approval; that pending review does not stop T04/T09 from using completed artwork. Actual representative guideline/game-sample approval is required before T10 finalizes the identity skill. Persist exact reviewed revisions and outstanding human feedback; do not treat elapsed time or a generated image as approval.

Keep the single terms checkbox and current verification access boundaries from ADR 0008. Preserve points versus chapitas, room selection versus reservation, available versus reserved amounts, premio versus net benefit, partial recovery versus refund and requested versus completed simulated operations. Current chapitas remain free/nonredeemable, with no later monetary conversion.

T09 records relative art cost under a reproducible matched protocol. Actual older-desktop Opera and physical SM-T725 Chrome results remain separate from automated Chromium and emulation. Missing phone identifiers/results and inaccessible targets are explicit pending evidence. No invented regression tolerance, guaranteed 60 FPS, new twelve-player performance gate, network/server diagnosis or production readiness claim is added.

Each approved ticket has acceptance criteria sufficient for its own observable result. The final target/owner-review packet must identify any unresolved regressions or required evidence and keep that acceptance work open rather than silently claim full completion. This does not block unrelated local design progress.

No application source, runtime naming/routes/releases, mechanics, financial policy, administrator flows, staging/production configuration or deployments are changed. No paid design service, global image-model install or API fallback is silently selected. No implementation, commits, branches, PRs or execution record are created by ticket drafting/publication alone.

## Coverage and publication evidence

The [manifest](manifest.json) maps every source story to the relevant slices and captures approved local body hashes, canonical child identifiers, direct blockers and the observed pre-publication parent snapshot. Shared mappings assign repeated identity/copy/accessibility/evidence obligations to the slices that demonstrate them; they do not add features. Approved source bodies are retained unchanged as review evidence, including their historical draft sentence and textual T-key blockers. GitHub is canonical: published bodies remove that draft-only sentence and the textual blocker section, because blocking relationships are native. Any retained T-key references resolve to actual issue links.

Repository `loldlm1/juegamuchachon` and `main` at `5dd1a6a` were verified. Before publication, full parent body/comments were fetched, the body matched the local specification after newline normalization, comments were empty and no children existed. Only the requested child associations have been added; no progress comment is posted to the parent.

Independent verticality/dependency and acceptance-coverage reviews both passed after two corrections: pending T02 sample review does not delay T04/T09's use of completed artwork, while T10 still requires approval before finalizing the skill; T01/T10 explicitly cover current image-tool access and hosted-generation usage/cost boundaries. Final targeted rereviews confirmed both corrections and all ten source hashes.

Direct validation passed all ten issue templates, 126/126 story coverage, local source hashes/links/whitespace, the 15-edge acyclic/transitively reduced graph, the T01 initial frontier and a path from every branch to T10. Bodies contain no implementation paths or code snippets. No application tests, asset generation or rendering measurements have occurred in this planning stage.

## Approved ticket publication

The owner explicitly approved the concrete ten-ticket breakdown: “Amazing, that looks great. I approve them”. This satisfies the selected skill's granularity/blocker/merge-or-split approval checkpoint. Authenticated `gh` published the approved bodies in dependency order as #65–#74, with native parent #64 and the 15 native blocking links. No issue number was inferred in advance and no parent body, title, labels, comments or state was edited.

Primary and independent live verification passed all ten exact bodies/titles, sole `ready-for-agent` labels, open states, native parent links, all 15 blocker edges and all 15 reverse edges. Both verified the exact parent child set and preserved parent body/title/state/labels/comments. The [verification receipt](publication-verification.json) and manifest record those results and unchanged approved source hashes. No application tests, generation, implementation, branches, commits, PRs or deployments occurred during publication.

The initial frontier is [#65](https://github.com/loldlm1/juegamuchachon/issues/65). The owner subsequently explicitly selected `mattpocock-skills:implement-spec`; follow [execution record #64](../../work/spec-64.md) for current work, integration and acceptance. The publication record above remains historical evidence; ticket publication alone did not start implementation.
