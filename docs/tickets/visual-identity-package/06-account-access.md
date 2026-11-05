## Parent

[Visual identity package specification #64](https://github.com/loldlm1/juegamuchachon/issues/64).

Source user stories: 62, 65, 67, 82–85, 89–101. Inherits the parent specification, glossary, current ADRs and confirmed standalone-browser testing seam. Draft for breakdown approval; no child issue has been created.

## What to build

Let a reviewer explore the proposed registration, login, verification, recovery and account-settings presentation using one coherent family of local form/state demonstrations. Deliver inviting Spanish wording, clear feedback and accessible interaction together while preserving the current account/consent boundary.

## Acceptance criteria

- [ ] Reuse the approved brand, navigation, typography and form/notice components for registration, login, account settings and incomplete-username variants.
- [ ] Include field validation/error, disabled/submitting, sent, expired and confirmed specimens where appropriate. Clearly distinguish verification messages, login actions and password-reset purposes rather than suggesting a verification link signs the player in or resets a password.
- [ ] Preserve ADR 0008/current registration: one terms checkbox, no separate adult declaration or identity disclaimer, and no newly repeated consent prompts. Preserve the actual account-accepted terms meaning rather than imply automatic acceptance of a later version.
- [ ] Represent unverified players' ability to sign in, browse and use Práctica, with verification required for existing competitive/financial actions. Do not add a new age gate, account requirement or mail-outage exception.
- [ ] Extend the current/context/proposed/meaning copy inventory with warm labels, supporting paragraphs, field guidance and status/recovery messages that match the actual actions.
- [ ] Use synthetic identities and local state controls only. Demonstration forms must not register accounts, send mail, acquire credentials, verify real inboxes or access deployed systems.
- [ ] Extend the family/state inventory and browser checks for the selected variants. Verify label/error associations, retained representative input, logical keyboard/focus behavior, usable touch controls and meaningful status feedback.
- [ ] Inspect narrow, portrait, landscape and desktop rendering with long names/emails and Spanish copy, readable contrast, non-color error signals and applicable reduced decorative motion. Retain screenshots/observations without real private account data.
- [ ] Keep the canonical asset/component sources, export records and local font/notices coherent with the first slice; do not produce an unrelated account design system or change application authentication.

## Blocked by

- T01 — Approve the platform identity through a working welcome/catalog.
