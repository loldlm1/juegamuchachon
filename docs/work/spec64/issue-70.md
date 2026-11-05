# Ticket 70 — account access and recovery presentation

Approved [ticket](../../tickets/visual-identity-package/06-account-access.md), [specification](../../specs/visual-identity-package.md), [execution record](../spec-64.md), [ADR 0008](../../adr/0008-registration-verification-and-consent.md). Worker `worker/spec64-70-account` began at integration `14554a7f3ee88272cc380c7396e861416f29b427`; immutable original main baseline remains `5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. Metadata-only integration updates `c893733` and latest `d28929767a119b4e3417af02aa19fc820c04268c` are reconciled; the latter changes only the shared execution record, so it does not alter tested runtime bytes.

The original explicit implementation grant authorizes routine scoped task commits and local integration; root alone writes shared GitHub/execution state. No final main merge, release or deployment is authorized. `ecc:tdd-workflow` is the sole implementation cycle, replacing delegated Matt TDD; ECC frontend/e2e/security/verification guidance supports it. Extra checkpoint commits are not selected. The actual npm package-manager detector resolved package.json/lock to existing npm11.13.0; pinned Playwright1.64.1/Chromium156.0.8078.4 remain unchanged.

Scope is local registration/login, verification/resend, recovery/reset, settings and incomplete-username specimens; preserved full-name catalog information links to the actual specimen. It reuses the accepted #65 wordmark/mascot, canonical tokens and local Montserrat. No new artwork, application route/authentication, account/session, database, credential, mail, storage, dependency or lockfile change occurs. Fields have no form names, use synthetic defaults and never leave the browser. URL parameters are allowlisted demonstrations, never authentication.

## Journey guarantees and source meaning

| Guarantee | Browser target / actual source |
| --- | --- |
| Existing catalog entry opens actual login; verified/unverified long-name profile remains visible | `identity_account.spec.ts` catalog action; existing `catalog.js` dialog retained with a new local link |
| Registration has one terms checkbox, retained representative input, associated error descriptions, first-error focus and native terms dialog | Registration journey; `User.registration_changeset/3`, `declarations_changeset/2`, current registration render and ADR0008 |
| Public name is3–20 ASCII letters/digits/underscore and immutable once set; incomplete account does not repeat consent | Username journey; `User.username_changeset/2`, `UsernameController/HTML` |
| New passwords are12–72 graphemes/max72 UTF-8bytes, NUL excluded; confirmation matches; no new complexity rule | Password boundary journey; `User.validate_password/2`. Normal legacy login accepts existing nonempty password up to72bytes, without a new12-character login minimum |
| Unverified can sign in/browse/Práctica; existing competition/room/financial gating remains | Login/verification journeys; router, `UserSessionController`, verification HTML and ADR0008 |
| Verification/resend/invalid/expired/confirmed are separate from login/reset; link alone does not confirm | Verification journey; `EmailVerificationController/HTML`, explicit confirmation with account-password session where applicable;7-day single-use meaning |
| Recovery uses generic request feedback and the previously verified address;15-minute single-use reset, old sessions close, normal login follows | Recovery/reset journeys; `PasswordResetController/HTML` and ADR0008 |
| Settings preserve current email until explicit confirmation with recent access; immutable username and actual accepted version/date differ from latest reference | Settings journey; current settings LiveView, `User.declarations_complete?/1` and ADR0008. Earlier version2026-10-01/date are labeled synthetic metadata, not a claim of a published historical document; current reference remains2026-11-02 |
| Fixed submitting disables actions and sets aria-busy; errors are text/symbol plus associated field state | Submitting, layout and validation journeys; no active request, timer or availability service is simulated |
| Layout/keyboard/touch/contrast/reduced motion fit320/375/390portrait,844landscape,1280desktop | Five rendered checks and two separate touch contexts; local emulation only |
| No browser faults, off-origin requests, nonGET writes, cookies or storage; newJS meets80% target | Safety journey; each document captured separately, identical-source V8 offset union |

Canonical [copy inventory](../../../design/identity/COPY.md), [states](../../../design/identity/STATES.md), [guide](../../../design/identity/GUIDELINES.md) and [component inventory](../../../design/identity/assets.json) append labeled #70 sections without replacing prior families. Current/context/proposed/meaning entries preserve actual rules and feedback, including one-minute/hour/day mail limits, previous valid link survival and the absence of a mail-outage access exception. Prior verification is not revoked by link expiry/mail failure. No separate adult declaration, identity disclaimer, age gate or repeated consent is added.

## Actual RED / GREEN

The first test ran against valid existing catalog source before implementation. At `2026-11-05T16:29:16Z` (run end), it reached catalog HTTP200 and the existing Entrar dialog, then failed on the missing **Explorar acceso** link after the deliberate3000ms locator timeout. Runner1 failed,12.28s wall. This is the intended missing behavior RED, not a404 or broken setup. [Retained RED](../../../design/identity/evidence/account/red.json) records it.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4197 npm run test:e2e -- test/e2e/identity_account.spec.ts --project=chromium --timeout=15000 --output=tmp/spec64-70-red-output
```

After implementation, the same existing entry reached the new login; the extended profile half initially used an exact nested-label selector that included option text. It was corrected to the repository's established role/combobox query. That first broad attempt was deliberately stopped after2 unrelated behavior cases passed; it is not reported as GREEN. A subsequent7-case replay passed5 and exposed2 overbroad assertions counting the separate reviewer “Texto largo” checkbox as consent. Those assertions were correctly scoped to their player panel. No product behavior was weakened for these test corrections.

Initial behavior evidence: registration and password-boundary 2 passed; corrected catalog/login/recovery/settings/submitting 5 passed; verification/username 2 passed on rerun. The initial geometry/security batch passed 8/8, zero skips/failures, 72.30s wall, ending 16:38:50Z. All 15 initial distinct account cases passed before independent review; their logs and initial coverage remain retained. The minimal shared treatment did not warrant another design abstraction.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4197 IDENTITY_ACCOUNT_EVIDENCE_DIR=tmp/spec64-70-geometry-coverage-evidence npm run test:e2e -- test/e2e/identity_account.spec.ts --grep 'readable|union|verification resend|incomplete username' --project=chromium --timeout=60000 --output=tmp/spec64-70-geometry-coverage-output
```

Finite Python launchers own the4197 static server and exact test child via `Popen(start_new_session=True)`, terminate only those children in `finally`, and close the server after each run. Root4174 and the owner's Opera/desktop remain untouched. No browser/server or watcher remains active between windows.

The independent read-only subagent found three concrete issues: selecting validation with valid fields could show an error summary without an indicated field; changing an unverified account's email left the confirmed destination unverified; and identifiers used UTF-16 units instead of the application's UTF-8 byte ceiling. Direct source follow-through also found that email registration should retain Ecto's grapheme limit separately from identifier bytes. Four focused repros each ran and failed for their intended behavior, ending 16:47:20Z; the smallest corrections passed 4/4, ending 16:47:55Z. `Accounts.get_user_by_identifier/1` and `update_user_email/2`, plus installed Ecto `validate_length/3`, substantiate those distinctions. No source policy was invented.

The same invalid-summary repro was then extended to direct fixture URLs; it failed at the intended visible summary at 16:48:42Z. Validation normalization now lives in `renderState`, so form submission, reviewer selection and initial URL state share the same truthful behavior. Valid retained data returns to ready state; invalid data gets associated field errors. The complete final run verifies this refactor and all four other fixes.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4197 npm run test:e2e -- test/e2e/identity_account.spec.ts --grep 'review validation|explicit new-email|login identifier enforces|registration email uses' --project=chromium --timeout=60000
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4197 IDENTITY_ACCOUNT_EVIDENCE_DIR=tmp/spec64-70-final-green-evidence npm run test:e2e -- test/e2e/identity_account.spec.ts test/e2e/identity_catalog.spec.ts test/e2e/identity_future_catalog.spec.ts --project=chromium --timeout=60000 --output=tmp/spec64-70-final-green-output
```

Final shared replay: **39/39 passed**, zero failures/skips, **338.51s wall**, ending **2026-11-05T16:54:42Z**. It includes all **19 account**, **11 catalog** and **9 future-concept** cases. The explicit coverage/state-capture case has a finite 120s test budget; it completed in 58.9s. No runtime request/timer or watcher is added. The owned server/test child closed normally. [Validation record](../../../design/identity/evidence/account/validation.json), [final log](../../../design/identity/evidence/account/final-test.log), [source checks/hashes](../../../design/identity/evidence/account/source-validation.json), [coverage](../../../design/identity/evidence/account/coverage.json) and [browser safety](../../../design/identity/evidence/account/browser-safety.json) preserve actual evidence. Retained logs trim trailing whitespace only; result text and timings are unchanged.

## Validation and limits

Current source is GREEN and all scoped local checks pass. Initial independent source findings are resolved with actual RED/GREEN; independent coordinator utility integration review, connected utility navigation and complete-package/target acceptance remain separate.

| Phase | Actual evidence |
| --- | --- |
| Runtime/build | Static HTML/CSS/ES module served and exercised; no standalone build script exists. Phoenix/DB build is outside this isolated change. |
| Syntax/lint/types | `node --check` account/catalog modules and `git diff --check` pass. Playwright parses/transpiles and executes test TypeScript; no separate static type check or standalone lint script is configured. |
| Behavior/coverage | Final 39/39, including 19 account cases. New `account.js`: **74/88 observed V8 function/block offsets, 84.09%, 21/21 functions**. Seven per-document captures use identical source strings and union matching offsets; resetOnNavigation alone is not relied on. Earlier source's 74/86, 86.05%, 22/22 metric remains in `initial-coverage.json`. |
| Guard isolation | Current no-opt-in run with inert BASE_URL skips 19/19; explicit opt-in without BASE_URL fails during collection with the required message. These are guard checks, not behavior RED/GREEN. |
| Source/assets/links |39/39 unchanged inventory assetSHA256 records; unique HTML IDs, resolved label/error references and local relative links; no named form input or new raster. |
| Security | Browser safety: zero page/console/request/HTTP faults, off-origin requests or nonGET requests; storage/cookies empty. Source scan finds no network/storage/logging/innerHTML/eval path. No credentials or deployed systems were acquired/accessed. |
| Human/target | Account composition and complete-package acceptance remain separate. Actual Opera/physical SM-T725/phone account checks are not performed or implied. |

The V8 percentage is an executed function/block-offset measure, not statement, branch, line or byte coverage. It unions exact matching source offsets conservatively; changing V8 nested-range shapes can leave observed zero-count subranges even when the relevant route is exercised elsewhere. The 14 observed unhit offsets remain retained, including initial parameter alternatives, conditional long/unverified/older-term rendering and conditional view/validation branches. Corresponding behaviors have separate browser assertions. No coverage is invented for CSS/HTML/docs/art.

Rendered text samples at all five sizes measure **8.49:1–18.22:1**; input border **4.28:1** against its fill and focus **13.55:1** against the adjacent form surface. Long saved name/email and accepted/reference terms wrap, controls meet 44px+ targets, terms open at their visible focused heading in short landscape, Escape/touch close restores focus, and reduced-motion mode has zero animations. The 28 retained screenshots include the five-size registration-error/settings-long/terms sets and representative login, verification, recovery, reset, settings and incomplete-name states. Inspected narrow/desktop registration/settings, short-landscape terms, expired verification, invalid username and recent-access settings. Screenshots are observations, not full accessibility or brand acceptance. An earlier fullPage capture exposed a fixed offscreen skip-link compositing artifact after scrolling; final captures deliberately scroll to the top first and are clean.

The exact portable routes are `account.html?view=login`, `?view=register`, `?view=verification`, `?view=recovery`, `?view=reset`, `?view=settings` and `?view=username`. Optional `state` is a per-view status; `state=login`/`verification` are not routes. Account fixture values are `verified`, `unverified`, `older-terms`; `long=1` is layout stress. #71's eventual actual chapita destination uses `chapitas.html?account=signed-in`. Coordinator utility integration will connect verified settings to that actual page and preserve both catalog links (`account-sample`, `chapitas-sample`) while keeping unverified financial gating. This worker does not add a missing-page link before the destination exists.

Next action: coordinator independently reviews/integrates this clean local branch with the remaining utilities, then verifies assembled navigation. Do not merge main, close issues, release or deploy. Whole-package owner acceptance and physical targets remain separate; root's existing publication-transport evidence is preserved by the metadata reconciliation.
