# T01 / #149 — native design source foundation

Scope: [approved T01](../../tickets/three-repository-separation/01-design-source-discovery-accounts.md), specification[#148](https://github.com/loldlm1/juegamuchachon/issues/148). Source-only expand step; Phoenix application files are unchanged. Approved full-resource amendment does not introduce game resources or playable previews into this web ticket. No cancelled spec132 source was selected.

## Source and review pointers

- Private source repository: [loldlm1/juegamuchachon-design](https://github.com/loldlm1/juegamuchachon-design). Creation/bootstrap and routine ticket push follow the selected hybrid execution authorization. GitHub Actions was disabled through the API before the first push; final read-back remains `enabled:false`, and visibility is private. No workflow, deployment, release/tag, source PR/final-main merge or external maintainer action was performed.
- Provenance-only source main/bootstrap: `3ac50611438232913bfae7c1844dcff2f892397e`. Source integration branch `spec/148-three-repository-separation` remains at that bootstrap until coordinator integration. Adapted code was developed in isolated `/home/admin/.codex/worktrees/spec148-t01-design` on `task/148-t01-design-source` and never merged into source main.
- Pushed source implementation: `4b5eb7c285b68565a6aede5d09057b4f446036f6`; documentation clarification/final handoff revision: **`1ed67719fc2305f768f3a85c4f5fca06859bca10`**. Use the verified final source revision, not an unpinned branch, for adoption. Independent source version **0.3.0**, inherited identity **0.2.0 A · Ilustración viva**.
- Immutable original platform review baseline: `73935f299c68518887ecb8fcfe2179e5761c1948`; initial platform task base `0b2e7949495bd190e1f0f7e46b7d7d5bb9a44277`. Before this receipt, current platform integration tip `ffbbef539ba5b8d9b910fff94e93671cfdc8bd45` was fast-forwarded into the platform task branch. Source integration remained at bootstrap and was merged/check-confirmed already up to date. No unrelated worktree or edit was changed.
- Source handoff: `docs/HANDOFF.md`; source ownership inventory: `docs/SOURCE-MAP.md`; detailed checks: `docs/T01-EVIDENCE.md`; current selected artwork inventory/provenance: `identity/assets.json`, `identity/PROVENANCE.md`. These live at the pinned source revision above.

## Delivered behavior and boundaries

Native Phoenix/HEEx preview runs on loopback port4031 without a database, platform business contexts or account/game services. Actual matching pins are Phoenix1.8.16, LiveView1.2.13, Phoenix.HTML4.4.0, Tailwind4.3.3, daisyUI5.5.20, esbuild0.25.4 and Heroicons2.2.0. Local Montserrat/OFL, selected marks/mascot masters/exports, reference lineage and the single canonical identity token system are retained; only the token font URL relocates for root Phoenix static serving. Strict TypeScript7.0.2 is a design-only dev checker; production had no separate compiler pin.

Transferable Shell/Discovery/Account/UI components accept explicit data and actions and import no fixtures. Game information accepts caller action availability/destinations; fixtures supply inactive buttons, while the sample-only notice lives in the preview wrapper. Field names can differ from DOM ids for later actual Phoenix form binding. Preview fixtures, demonstration routes and the small local TypeScript handler stay outside transferable components.

Review navigation covers catalog and information for Rebulú, ¡Qué Bolas! and unavailable Culebreo; login/register, verification request/explicit confirmation, recovery/reset, settings, username completion and new-email confirmation. Signed-out/signed-in/unverified/long context and populated/loading/error/sent/success/expired/recent-access/unavailable/empty fixtures are available as relevant. The settings layout without session is explicitly a sample, never an access-policy exception. Existing username, one terms acceptance, verification/recovery TTLs, recent access and test-chapita meanings stay truthful. Long accented names are layout stress data, not newly valid usernames.

Game art uses inert placeholders; no board, engine, HUD, audio, playable preview or admin screen was imported. Source instructions use orchestrator-selected available expertise and carry no compulsory branded-role definitions/launch mandates. No Figma, paid generation, global tool/hook/trust change or private credential operation occurred. The preview prevents all account form submission, never reads/stores those values, has no session or mutation endpoints, and uses restrictive CSP/no-store headers. Existing backend services/CSRF/access checks remain Phoenix's responsibility at T09.

## Actual verification and TDD

ECC TDD was the sole cycle, replacing delegated Matt TDD; no additional checkpoint commits or nested orchestration were used. Native HTTP RED:5 tests executed,4 intended missing-preview404 failures and1 unknown-route pass. The same target reached GREEN5/5. Independent source review then identified the transfer action interface: after correcting a test macro setup issue (not intended RED),2 focused tests failed for ignored caller action hrefs/field names and reached GREEN2/2 after the fix. Refactoring/formatting retained green.

| Actual command/check | Result |
| --- | --- |
| `mix test --cover --seed 149` | **9/9 PASS**, **97.73%** aggregate Elixir line coverage; PreviewFixtures98.61%, Account95.65%, other transferable components100%. No exclusions. Uncovered: generic ErrorHTML/generated Router.Helpers, optional Account form-help line and PreviewFixtures.views/0. Line coverage does not establish every HEEx branch or measured JS coverage. |
| `mix assets.build` | PASS after reviewed interface correction: actual Phoenix compilation and matching Tailwind/daisyUI/esbuild output. |
| `mix compile --warnings-as-errors` / `mix format --check-formatted` | PASS; no extra lint framework introduced. |
| `npm run typecheck` | PASS strict noEmit. |
| `npm run test:browser` | **4/4 PASS**, latest affected rerun8.8s, one owned Chromium worker;1280×800 and320×812 with narrow reduced motion. Keyboard skip and discovery, login/registration/recovery/settings local feedback, disabled game actions, expired proof/state recovery, long names, image/font loading, no overflow, zero POSTs, no console/page errors, no local/session storage or cookies. |
| `npm audit --audit-level=high` | PASS,0 reported vulnerabilities. |
| Direct config/provenance/security/diff checks | PASS:16 selected asset hashes and byte-identical runtime aliases; actual current local inventory paths; local Markdown/evidence links; unchanged token role values; no fixture imports in transferable components, no workflow files/private-key/token patterns; whitespace clean. Heroicons MIT notice retained. |

Initial browser setup exposed an explicit scaffold `server:false` and the first actual smoke exposed duplicate expired-reset recovery links; both were corrected. Existing Heroicons masks required CSP `img-src data:` allowance. These are retained correction evidence, not the initial intended RED. Final tests contain no skips/retries. No full backend suite was required for this source-only slice.

Executing environment observed2026-11-12: local Linux5.15.0-198-generic, exposed Ryzen9 9950X model,4 logical/available CPUs; Node24.16.0/npm11.13.0 through `/home/admin/.asdf/shims`, OTP28.5.0.8/Elixir1.20.5. Playwright1.64.1/owned headless Chromium156.0.8078.4. Shared substantial-check lock: `/home/admin/.local/state/juegamuchachon/spec-148/verification.lock`. Metadata covers this local driver; cgroup ancestry is incomplete and neither physical hardware nor capacity is inferred. These machine paths are receipts, not portable configuration.

Actual screenshots are committed in the source revision under `docs/evidence/t01-{catalog,settings}-{wide,narrow}.png`. The coordinator independently inspected wide catalog/narrow settings and corrected source boundary, finding approved identity reuse, inert placeholders, visible focus and wrapping. No additional visual direction or image generation was needed.

## Handoff and limitations

T01 is locally verified for source integration. Coordinator owns shared tracker/PR updates and integration. T02/#150 and T03/#151 may extend this foundation after source/receipt integration; T09/#157 owns real Phoenix adoption and its actual account/access/form journeys. Retained Phoenix migration inputs stay usable until their selected consumers move. Exact source version/revision adoption, final contraction and combined acceptance remain later selected tickets.

No real authentication, mail, proof consumption, account mutation, admission, finance, physical-device, sustained-performance or deployment acceptance is claimed. Source main remains provenance-only. No final target merge or original issue closure has been performed. Next action: coordinator reviews/integrates this source branch and receipt, records their exact hashes in the single execution record and unlocks dependent selected tickets.
