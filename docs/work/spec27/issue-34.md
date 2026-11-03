# Ticket #34 — shared Spanish interface

Scope: [issue #34](https://github.com/loldlm1/juegamuchachon/issues/34), [approved ticket](../../tickets/manual-qa-improvements/07-shared-spanish-interface.md), and [specification](../../specs/manual-qa-improvements.md). The immutable specification review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker `worker/spec27-issue34` started at `87b17d2`, incorporated #42, and reconciled #40 at `c79519d` before final affected checks. The coordinator owns the shared execution record and GitHub updates.

## Changes and guarantees

- Existing role-aware navigation wraps into spaced targets, retains public usernames and normal routes, and provides a keyboard skip link and visible focus. Notices stack above content in normal document flow so they leave navigation usable at narrow widths. The five-second timer, emission identity, hover/focus pause, error persistence and reconnect lifecycle are unchanged.
- Shared inputs associate visible errors with their control through `aria-invalid` and `aria-describedby`, retain caller-provided help, and continue suppressing unused-field errors. Signup keeps one terms checkbox and one action; real correction retains other entered values. Signup, account and wallet forms use the existing components with grouped sections and Spanish labels. Wallet inputs and long operation identifiers fit narrow screens without clipping the page.
- Existing palette hues remain. Measured corrections cover filled primary controls, both notice kinds, inline validation, and resting/hovered/focused soft verification controls in light and dark themes. The dark error foreground/background pair supports both inline text and notice text; resting soft controls use normal content text while filled interaction states retain their existing primary treatment.

## Actual TDD and browser evidence

ECC `tdd-workflow` was the sole implementation cycle, with accessibility, e2e-testing, scoped security-review and verification-loop guidance. No additional checkpoint commits, dependencies, design system or branding were introduced.

| Behavior | Intended RED | GREEN |
| --- | --- | --- |
| Used-field errors, retained help, corrected state, checkbox consent | Registration suite: 6/8 pass, two failures for missing `aria-invalid`. An earlier test-helper rejection of `_unused_*` parameters was corrected to the real change-event seam and is setup failure, not RED. | Same suite 8/8; browser validates accessible descriptions, real username/terms correction and preserved email. |
| Keyboard/mobile navigation and filled primary readability | Four new browser cases failed: missing keyboard skip link at 320/375/1280 px and primary contrast below 4.5. | Final four-case browser suite passes all widths, field correction and both primary themes. |
| Readable feedback | Real notice measurements failed: info dark 3.80/light 3.49; error dark/light 4.08. The first correction exposed dark inline-error and resting soft-action contrast of 2.39 each. | Final browser checks require at least 4.5 for info/error notices, inline errors and filled/resting/hovered/focused controls in both themes. Background measurement includes transparent ancestors; all pass. |
| Notice behavior after placement change | Existing five browser journeys retained; navigation case strengthened to directly log out with the visible notice's expiry pending. | All five pass: exact expiry, independent/overlapping hover/focus pause, newer-message protection, persistent errors and real reconnect. Only palette changes followed this lifecycle pass. |

The three viewport journeys traverse catalog, ranking, account and wallet with real synthetic registration/verification, a long private email, visible-notice navigation, exact simulated recharge/history, rejected excessive decimal precision, and the available example's practice route. They assert page reflow, reachable controls, public email exclusion, player administration-link exclusion, keyboard focus and preserved balances. No global overflow clipping or discarded assertions masks layout failures.

## Local validation

Runtime: Elixir/OTP project pins, `ERL_FLAGS='+S 4:4'`, test partition `spec27_34`, Node 24.16.0/npm 11.13.0, isolated browser database `juegamuchachon_e2e_spec27_34`, port 4034, `E2E_INTERNAL_FIXTURE=1`, fake mail.

- Public account/wallet/username/reset/verification/catalog/admin-settings regression: **90/90**, exported `cover/issue34.coverdata` with the application threshold unchanged.
- Existing notice/page HTTP regression: **7/7**.
- `npm run test:e2e -- test/e2e/notices.spec.ts test/e2e/shared_interface.spec.ts`: five lifecycle cases and mobile form passed; three newly added notice contrast measurements failed as recorded above. Final affected `npm run test:e2e -- test/e2e/shared_interface.spec.ts`: **4/4**, including the additional inline/soft-state checks. Thus all nine distinct journeys pass on the final behavior; five lifecycle passes precede only palette changes.
- Assets build, development and test `compile --warnings-as-errors`, full `format --check-formatted` and `git diff --check` pass.
- After merging #40 at `c79519d`, `bin/mix-local test test/juegamuchachon_web/admin_room_settings_test.exs test/juegamuchachon_web/live/user_live/registration_test.exs test/juegamuchachon_web/live/notice_test.exs` passes **23/23**. The merged delta changes only Juegos source/tests and evidence; the four shared-interface browser journeys precede that delta, while the five lifecycle cases precede only palette changes in this ticket. Shared UI production source is unchanged after the final four-case browser pass.

The 90-test coverage command was:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec27_34 bin/mix-local test \
  test/juegamuchachon_web/live/user_live \
  test/juegamuchachon_web/wallet_journey_test.exs \
  test/juegamuchachon_web/username_journey_test.exs \
  test/juegamuchachon_web/password_reset_journey_test.exs \
  test/juegamuchachon_web/email_verification_journey_test.exs \
  test/juegamuchachon_web/staging_catalog_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  --cover --export-coverage issue34
```

The final four-case browser run briefly overlapped the separately granted #40 merger regression during a crossed scheduling handoff. The browser run completed without resource or timing failures; no assertion or timeout was weakened. Otherwise heavy phases used coordinator-owned slots.

## Coverage and final reconciliation

Imported `cover/issue34.coverdata` using Erlang `:cover.analyse(module, :coverage, :line)`. Source-line counts exclude generated line 0 and deduplicate source lines. The independent merger confirmed those counts and corrected the raw-module column using `:cover.analyse(module, :coverage, :module)`: the original column counted line-analysis rows including generated line 0, which is a different measure. The import command required the same `Mix.ensure_application!(:tools)` used by the installed Mix coverage task; its initial missing-tools attempt was an analysis setup failure, subsequently resolved. See [independent reconciliation](merge-34.md).

| Module | Source coverage | Raw module coverage |
| --- | --- | --- |
| `CoreComponents` | 101/144 (70.14%) | 105/171 (61.40%) |
| `Layouts` | 22/22 (100%) | 23/37 (62.16%) |
| `UserLive.Registration` | 35/36 (97.22%) | 35/49 (71.43%) |
| `UserLive.Login` | 22/22 (100%) | 22/34 (64.71%) |
| `UserLive.Settings` | 64/72 (88.89%) | 64/85 (75.29%) |
| `WalletLive` | 31/55 (56.36%) | 31/68 (45.59%) |

Core gaps are unused generic textarea/table/list/hidden-input/navigation-button and animation/translation helpers. Account gaps are failed delivery and defensive/revoked credential branches not selected by this focused suite. Wallet gaps are settlement/refund display and operation/status-label branches outside the selected UI journeys. Browser coverage is behavioral and is not added to these Erlang counters. The imported source modules are unchanged after the measured 90-test run; #40's postmerge 23-test check verifies the combined shared settings presentation. This is not an overall-application coverage result or a claim that every module reaches 80%; the unchanged assembled 80% application gate remains #44's responsibility.

Final source reconciliation includes #36 QR, #42 game and #40 Juegos; subsequent integration evidence-only updates through `e5aff7e` were merged after the checks. Only scoped presentation/tests and this evidence are committed. Next action: independent ticket review/integration into the existing specification branch.

## Scoped security and remaining limits

Changes are presentation and accessible metadata; authentication/authorization, consent, password/session behavior, mail limits, MFA, routes, payment handlers, amounts and game handlers are unchanged. HEEx continues escaping user/error text. Public navigation still uses `User.public_name/1`, never private email; role checks still control the administration link. Hidden CSRF and operation identities remain intact, and real simulated recharge validation still rejects invalid precision without changing balance.

Both owned browser specs disable screenshots/traces/video, keep the pinned Playwright automatic-snapshot guard enabled, clear per-error ARIA context, and sanitize failures. Only predetermined labels and numeric contrast values survive failure reporting. Inspection of failed-run artifacts found no page snapshots or enrollment/token content. The verification button is measured without sending another message.

These are representative Chromium checks and specific contrast measurements, not a full screen-reader/accessibility certification or whole-application coverage claim. No deployment, real mail, production activation, owner reset or final target-branch merge occurred. Final assembled coverage/acceptance remains #44/coordinator work.
