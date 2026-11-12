## Parent

Part of [#148 — Separate Phoenix, web design and Pixi games into three private versioned repositories](https://github.com/loldlm1/juegamuchachon/issues/148).

## What to build

Let a maintainer open the private juegamuchachon-design project and review the shared player-facing web shell, discovery and account journeys using the same presentation stack as Phoenix. Deliver usable HEEx fixture previews and a versioned source handoff without changing the running platform. This is the expand step: existing Phoenix-consumed sources remain usable until their selected integrations replace them. All applicable requirements of the parent apply.

## Acceptance criteria

- [ ] The private design repository has traceable source lineage, independent release identity, portable setup and actual local commands. Credentials, dependency caches and private browser state are excluded; unrelated work and cancelled design proposals are not imported or overwritten.
- [ ] A minimal Phoenix/HEEx shell renders transferable function components using fixture data, matching the selected production Tailwind, daisyUI, TypeScript, esbuild, fonts, icons and theme. It needs no database, platform business contexts or live account/game services.
- [ ] A reviewer can navigate catalog/game information and account access, confirmation/recovery and settings examples, including signed-out, signed-in, unavailable, loading, error and populated states as relevant. Examples do not imply real authentication, mail or mutation.
- [ ] Transferable components accept explicit data and actions; preview fixtures and demonstration handlers stay outside them. Spanish copy and existing access/financial meanings remain truthful, with realistic long content, keyboard/focus and applicable reduced-motion behavior.
- [ ] Approved shared web brand sources, exports and provenance remain identifiable. Game-specific asset references use selected inputs or inert placeholders. Game boards, engines, in-game HUDs, audio, playable previews and administrator screens are absent.
- [ ] Current design material and handoff responsibilities are inventoried as the source moves. New project instructions use orchestrator-selected available expertise without copying compulsory branded roles or launch mandates. No global tooling, hook or trust change is made.
- [ ] A concise handoff identifies the source version/revision, Phoenix baseline, transferable modules/assets, expected states/actions/data, actual checks and pending application adoption. Source ownership and temporary retained migration inputs are explicit.
- [ ] Actual compilation, asset build, applicable type checks and a short narrow/wide keyboard/navigation smoke pass. No full backend regression or new visual-reinvention campaign is required, and Phoenix implementation remains unchanged by this source-only ticket.

## Blocked by

None (can start immediately).
