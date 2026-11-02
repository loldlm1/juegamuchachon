## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 53, 54, 55, 56, 57. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Let ordinary success/info notices disappear after five seconds while keeping errors and connection state readable and usable.

## Acceptance criteria

- [ ] Ordinary success and information notices dismiss after five seconds and remain manually dismissible.
- [ ] Pause dismissal while the notice is hovered or focused so reading or using it is not interrupted.
- [ ] Keep field validation inline and retain actionable failures and connection/server status while relevant; reconnection updates status appropriately.
- [ ] Timers and connected-page lifecycle do not duplicate notices, remove a newer message unexpectedly or leak behavior after navigation.
- [ ] Preserve keyboard-accessible controls and understandable assistive-technology feedback.
- [ ] Use meaningful browser checks for timing, hover/focus, dismiss action, page/connection lifecycle and persistent error behavior; preserve existing message/authorization semantics.

## Blocked by

None (can start immediately).

