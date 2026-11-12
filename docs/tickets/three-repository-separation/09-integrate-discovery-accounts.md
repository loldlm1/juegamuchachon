## Parent

Part of [#148 — Separate Phoenix, web design and Pixi games into three private versioned repositories](https://github.com/loldlm1/juegamuchachon/issues/148).

## What to build

Let real visitors and account holders use the separately maintained web shell, discovery and account presentation in Phoenix. This explicitly selected design/Phoenix integration transfers the reviewed native modules and binds the existing routes, forms, errors and access policy without changing account business rules or importing preview behavior.

## Acceptance criteria

- [ ] Phoenix records and consumes an exact design release/revision, using reproducible source/assets without a sibling checkout or automatic latest adoption. Keep source publication and actual application adoption distinct.
- [ ] Transfer the reviewed shell, navigation, catalog/game-information and account presentation with minimal translation. Real data, verified routes, forms/events, validation errors and existing authorization remain Phoenix-owned; fixture identities, preview state controls and demonstration mutation handlers are absent from the application.
- [ ] Signed-out/in, unverified/eligible, unavailable and current-participation states remain truthful. Current registration/login/recovery/confirmation/settings semantics and private session/CSRF protections are retained, with no new identity, mail service, provider or credential configuration.
- [ ] Existing gameplay entries, independent mode availability, administrator routes and Culebreo's unavailable status remain correct. Source extraction does not expose administrator presentation or game implementations through the design project.
- [ ] Selected tokens, fonts, icons and web assets load through the platform build. Keyboard/focus, realistic narrow/wide layout, applicable reduced motion and relevant hook/navigation disposal survive the real LiveView lifecycle.
- [ ] Existing affected HTTP/LiveView account/discovery journeys and a short actual browser flow pass, including appropriate invalid/unauthorized cases. Compilation/build and applicable type/format checks pass without a new general regression campaign.
- [ ] The bidirectional handoff records source/adopted versions, actual data/action reconciliation, evidence and any remaining counterpart work. Transferable fixes are made in design and consumed explicitly; integration-specific bindings remain Phoenix-owned.
- [ ] Switch these consumers only after verified replacement. Stop independently editing superseded source copies, preserving their lineage and still-needed migration inputs until final contraction. No backend mechanics, financial policy or deployment is changed.

## Blocked by

- T01 — Establish private design source, discovery and account previews.
