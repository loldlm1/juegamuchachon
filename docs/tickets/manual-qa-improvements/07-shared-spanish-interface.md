## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 50, 51, 52, 55, 57. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Provide a consistent restrained interface for catalog, account, chapita and game navigation with usable mobile forms and clear primary actions, using the existing visual foundation.

## Acceptance criteria

- [ ] Shared navigation makes catalog, account, chapitas, available games and role-appropriate administration discoverable without exposing internal deployment and transport details.
- [ ] Forms use clear Spanish labels, consistent spacing/grouping, readable inline errors and one obvious primary action where the workflow permits it.
- [ ] Representative desktop/mobile widths and keyboard interaction remain usable with labeled controls, understandable focus and readable feedback.
- [ ] Apply reusable shared patterns to existing screens; later feature slices apply them to their own new screens without creating a separate design system or final brand identity.
- [ ] Preserve normal routes, authentication, authorization and financial/game behavior while improving presentation.
- [ ] Verify representative catalog/account/wallet navigation, mobile layout, labels and field-error interaction through the existing browser seam without tests that merely assert styling implementation.

## Blocked by

None (can start immediately).

