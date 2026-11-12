# #90 — selected A account access and recovery

[Ticket](../../tickets/visual-identity-upgrade/07-account-access.md), spec83 stories84–87. Worker `worker/spec83-90-account` started at integration `966c0c3fd84d1f8315433682a08de060646c3ac6`; immutable review baseline remains `7397594a8fcfbec40fad067218653678ead8c799`. The owner selected A and [delegated routine design choices](owner-direction.md). Root owns shared record/tracker/PR96. No application, auth/SMTP/MFA/credential/eligibility/finance, dependency, release or deployment changes.

## Delivered scope

The existing account family now has compact direct headings, restrained approved decorative mascot, shared navy forms and a clearer action hierarchy. Mobile forms precede supporting policy context; reviewer tools are collapsed outside player content. Seven connected local views cover registration/login, verification/resend, recovery/reset/expiry, settings and name completion.

Next steps retain fictitious lookup identifiers and fixture/long selectors in memory, without copying passwords or placing inputs in URLs. Back focuses the retained view heading. Ordinary settings validation affects only its own form. Wrong-account verification preserves proof; expired change-email preserves the current address. Local name completion updates only sample public-name text. Forms send/store/authenticate nothing.

The [source-backed handoff](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/account-integration.md) maps journeys/actions/states, private/public fields, exact existing policy support, required frontend bindings, optional items, unknowns and later validation. [Sixteen source fingerprints](evidence/90/source-checks.json) match the immutable baseline; source inspection is not runtime acceptance. Single actual terms acceptance/version/date, older saved terms, public-name rules, distinct grapheme/byte limits,7-day verification/change-email,15-minute reset,20-minute recent access and existing practice/competitive/chapita gates remain intact.

## Actual TDD and checks

Used identity guidance and `ecc:tdd-workflow` as the sole implementation cycle, replacing delegated Matt TDD, with ECC browser/security/verification guidance. No extra checkpoint commits or orchestration. Installed detector resolved npm from package/lock; Node24.16.0/npm11.13.0, pinned Playwright1.64.1 and installed Chromium were reused. No static build/tsc/lint script exists.

| New behavior | Observed intended RED | Same-target GREEN |
| --- | --- | --- |
| Registration→login→recovery retains fictitious identifier/fixture, never copies password | Missing next-step link timed out. |3 focused tests passed, then full24/24. |
| Invalid settings email affects its own fields | Untouched `#settings-password-error` was unexpectedly visible. | Same3 focused tests, then full24/24. |
| Local login exposes practice/confirmation without promoting proof | Practice next-step link absent. | Same3 focused tests, then full24/24. |
| Wrong-account verification/expired email-change examples preserve proof/address | Feedback empty instead of “No se ha consumido”; state absent. |1 focused test passed, then full24/24. |

Focused commands used `node node_modules/@playwright/test/cli.js test test/e2e/identity_account.spec.ts --grep 'registration next step|invalid settings action|confirmed local access'` and separately `--grep 'wrong-account verification'`. Actual3/3 and1/1 RED→GREEN; temporary RED traces were superseded by later runs, so only these concise observed failures are claimed as durable evidence.

Final full account command used `--timeout=60000`: **24/24 PASS** ([log](evidence/90/account-final.log)),20 inherited expanded cases plus4 new cases. Password/identifier/email boundaries, generic feedback, saved terms, validation/retention, dialog focus/Escape/return, touch contexts, reduced motion and five responsive sizes pass. Updated shared account-heading expectations also pass **4/4 focused gates** ([log](evidence/90/handoff-responsive.log)).

Additional [responsive audit](evidence/90/responsive-runtime.json): **35/35** ordinary form/size combinations at320×812,375×812,390×844,844×390,1280×800;44px visible targets, no page overflow, decoded local font/images,304localGETs and zero faults/foreign/write requests. [Browser safety](evidence/90/browser-safety.json) reports zero errors/external/nonGET requests and empty storage/cookies. Existing suite separately exercises touch at390/844. [Contrast](evidence/90/contrast-390x844.json), identical across five sizes: normal text at least8.49:1 among measured pairs, input border4.28:1, focus13.55:1; essential copy at least14px.

Browser jobs acquired `/usr/bin/flock -x /tmp/jm-spec83-browser.lock` before finite `/tmp/jm-account-90-run.py` launched owned4203. Final launcher uses exact command/server child groups and `finally` cleanup. Root4174/siblings were preserved; no timing workload or persistent server.

### Coverage collection correction

Initial full runs passed23 functional/layout cases but the inherited exact-offset V8 union reported98/125=78.4%. Retaining navigation alone did not fix it: V8 can omit a nested offset whose count is represented by its enclosing range. This is collector correction, **not product RED**.

The collector retains navigations, identical source and exact function-root groups; each observed entry offset consults its most-specific emitted containing range in that function per capture. An explicit nested zero overrides an enclosing positive count. [Raw source/functions/counts](evidence/90/coverage.json) remain reviewable. Final union: **123/125 entries=98.4%,25/25 observed functions**. The long-query and unverified email-promotion offsets remain missed in this capture sequence; separate ordinary browser tests exercise them.

This is V8 function/block-entry observation coverage, **not native line/branch/byte coverage**. No native percentage or backend coverage is claimed, and no artificial model was added.

## Review, scope and remaining limits

The coordinator viewed registration390 and long-settings320 and accepted the composition under owner delegation. The worker also inspected desktop/portrait registration, narrow settings and ready registration. [Source/proof manifest](evidence/90/proof-manifest.json) identifies exact hashes. Current HTML/JS/CSS are respectively`b48b0c53d00a3646b7a4cb6ed2c05d340fc95b43e7e6b7b707da333badb46a68` / `484510d31ef7346d39e099dbee5e0b78a1d700c3a2dcda969d5bece243edad4a` / `01f922b2780af1b0aeef267e235f4ddea584379d13a3cfbfb95425092045899f`.

Curated: [login desktop](evidence/90/login-ready-1280x800.png), [ready registration390](evidence/90/register-ready-390x844.png), [errors390](evidence/90/register-errors-390x844.png), [terms landscape](evidence/90/terms-844x390.png), [long settings320](evidence/90/settings-long-320x812.png), [verification access](evidence/90/verification-reauthenticate-390x844.png), [recovery request](evidence/90/recovery-sent-390x844.png), [reset expiry](evidence/90/reset-expired-390x844.png). Review is agent review, not a claim the owner viewed unseen images.

Direct checks: syntax and `git diff --check` pass; [84unique IDs,12local HTML references,231local Markdown links](evidence/90/direct-checks.json), no forbidden network/storage/HTML-injection/log APIs, no protected changed paths. All53current asset hashes/byte lengths and39original fingerprints pass; mascot/master/export/font/TTF/OFL/source approvals remain. Owned inventories now describe #90; #70/design0.1 evidence remains historical. No duplicate controller, asset or test suite was added.

Actual auth/mail/token/session/CSRF/no-store/runtime behavior, password managers, physical SM-T725 Chrome, unspecified phone/browser and real-device touch remain unperformed. Original art-performance/Opera limits remain unchanged. Local Chromium/source evidence establishes no application/physical-target/release acceptance.

Integrated current `spec/83-visual-upgrade` at `9a30191d1038d56de65506c364e3b4481fe73e15` after scoped task commit `c95584d`. COPY/STATES boundary conflicts preserve incoming #89 text and current #90 headings; sibling asset/measurement records remain. Account HTML/JS/CSS and both test files are unchanged through this merge. Affected catalog/profile plus four account gates reran **5/5 PASS** ([postmerge log](evidence/90/postmerge.log)); syntax/direct links/assets/scope/security and the source/proof manifest pass unchanged.

Next: independent merger review of the clean worker, especially raw V8 range aggregation and source/fixture boundaries. Main merge/release/deployment remain separately unauthorized.
