# #59 — independent local integration evidence

The reviewed implementation and local evidence are integrated, and the affected
checks below pass. **This does not accept all of #59 or make spec #46 ready.**
The final Spec review requires a bounded attributable client-visible response
measurement before a target grant; actual twelve-player staging acceptance also
remains **NOT PERFORMED**. Both findings are open at this revision.

## Source, authority and review

- Immutable whole-spec baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `a08cbaa7cc2ea251d32c6d00782d7449204813c6`.
- Clean pushed primary: `worker/spec46-issue59` at
  `8d588cbafa6e83a4b3c923fd25fff73cfcee11df`.
- Conflict-free normal no-ff merge:
  `b67d75f5abb0e8c96b34ed84e9b20e4378eddeca`.
- Before this evidence-only file, the complete tracked merged tree equals the
  reviewed worker tree. The coordinator's shared `docs/work/spec-46.md` is
  unchanged from the pre-merge integration.

Read the project instructions, installed hybrid execution/recovery contract,
[approved ticket13](../../tickets/snake-primitive/13-real-game-staging-acceptance.md),
[specification](../../specs/snake-primitive.md), glossary/game standard/relevant
ADRs, [worker evidence](issue-59.md), [owner packet](issue-59-owner.md), complete
45-file ticket diff and prior resolved boundary/security audits. Applied ECC
security-review and verification-loop. The owner's Nov3 hybrid execution and
Nov4 continuation authorize ordinary task commits/local integration; root alone
owns the shared record/GitHub. No final main merge, target action, deployment,
release, SMTP, production or cash operation was performed.

The fixed cohort reader independently checks all48 expected operation identities,
kinds, amounts/currency/parents, every ledger leg/account, saved-score tie awards,
owner receipts/net ranking/wallets and exact pool/house conservation. Scoped
cleanup retains ownership on foreign/waiting participation, nonterminal matches,
pending payments or held balances. Platform authority and financial boundaries
remain intact.

The bridges retain strict fixed command/UUID/artifact checks. The target-only
entry requires ordinary existing-owner UI setup and runs the established exact
policy before dummy actor creation; it reads no owner credential state and adds
no public authentication, override or deployment path. The finite60s preparation
budget applies only before Repo starts in a fresh private `snake_prepare` eval
VM; existing Repo/Supervisor names deny first. The running application and
five-second game caller remain unchanged. Correlated per-socket leave replies
remain separate from exact topic/ref/sequence input ACKs; unknown/duplicate empty
replies still fail.

The merger found the preserved browser heading mismatch during preliminary
review. Fresh ECC fix `ee277ab` retained the full journey and produced actual
intended **RED1 → GREEN1**; its [evidence](browser-heading-fix.md) and exact
test-only correction are included. No implementation was silently changed by
this merger. Added-line secret-pattern scanning and manual changed-boundary
review found no material new security issue; this does not resolve the separate
measurement/acceptance gaps below.

## Fresh affected checks at the merged revision

The coordinator granted exclusive checkout/build ownership after the actual
timed workload ended. Commands used existing `bin/mix-local`, private `.env.dev`,
Node24.16.0, `ERL_FLAGS='+S 4:4'` and unique PostgreSQL partition
`MIX_TEST_PARTITION=spec46_merge59_20261104` on the existing local service.
No raw `.envrc` or target credential source was read or executed.

| Check | Actual result |
| --- | --- |
| Test/dev `compile --warnings-as-errors` | Both PASS;9.245s/9.431s commands. |
| Fixed cohort, existing operator and eight related public suites, seed590059 | **60/60 PASS**,37.0s suite/44.843s command. |
| `format --check-formatted`; full `assets.build` | PASS;4.354s/5.796s commands. |
| `node --test --experimental-test-coverage assets/js/browser_storage.test.ts assets/js/snake/*.test.ts` | **82/82 PASS**,7.584s;95.44% lines/91.01% branches/87.85% functions. |
| `node --test test/benchmark/*.test.mjs` | **59/59 PASS**,16.353s command; no failures/skips/cancellations. |
| `python3 -m unittest discover -s test/benchmark -p '*_test.py'` | **30/30 PASS**,0.422s suite/0.947s command. |
| Relevant existing forward/release/compatibility operator suites | **106/106 PASS**,80.661s suite/81.331s command. |
| Changed Python AST and affected JS/TS syntax | PASS;4Python and8JS/TS files. |
| Whole-baseline whitespace and exact worker-tree equality | PASS. |

The60-test ExUnit command selected `snake_cohort_test.exs` and `operator_test.exs`
under `test/juegamuchachon/benchmarks/`, plus these complete suites under
`test/juegamuchachon_web/`: `snake_availability_rendering_test.exs`,
`snake_practice_journey_test.exs`, `snake_duel_journey_test.exs`,
`per_game_settings_test.exs`, `staging_catalog_test.exs`,
`controllers/page_controller_test.exs`, `admin_mode_draining_test.exs` and
`rooms_journey_test.exs`. It exercises actual PostgreSQL and authenticated public
routes alongside the independent readback/cleanup regressions.

Operators ran `python3 -m unittest test_spec46_forward test_spec27_forward
test_staging_release test_release_compatibility test_pending_owner_compatibility`
with `PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=test/operations:.`. No standalone
semantic TypeScript checker or JS linter is configured; syntax/bundling are not
reported as semantic type checking. The existing unmatched e2e-helper loader
warning remains.

The first bounded runner recorded four zero exits, then its session disappeared
during assets without a captured exit result; the exact termination cause is
unknown. Its results and asset output are preserved as an interrupted attempt,
not PASS. Process inspection found no remaining runner/build process. The resumed
runner was actively awaited, reran assets and every remaining check, and captured
all required zero exits. No successful check was needlessly repeated and no
assertion, timeout, game rule or threshold was weakened.

Raw commands/results and interruption evidence are retained privately under
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/merge59/`, especially
`affected-results.json`, `run-affected-checks.py`, `run-remaining-checks.py`,
`attempt1-interruption.json` and the named per-check logs. The heavy-check window
was released after actual completion.

## Exact artifact, packet and coverage attribution

Independently executed actual archive/loaded-image/local-policy checks pass,
exit0/5.71s, using pinned committed32 release/compatibility inputs. They revalidate
source990, image`sha256:ea8cc1f9b5d18365ad214b6d400976ad9dfdbeab28c61475f02d24a83b357b4a`,
config`sha256:7d9b795a8b6eeeac7be2f42ac8ebde2984198207395d5e8d6486cb55bfe989f1`,
archive`65198d0150fd2c8ea4d987e1663ef33384969f0dac9f730d268217591485ba4d`,
47,120,164bytes, schema27, source/scope/platform and the separate old re-export.
Historical start/rollback/restore/confirm/defensive-backend denials, new-image
resolution and unchanged local selection bytes pass. These are explicitly local
operator fixtures, not target history mutations.

Clean final-source `compatibility.prepare(..., spec46_forward=True)` reproduces
[format4 admission](issue-59-compatibility.json) exactly: four artifact records,
27 migration hashes, original baseline and evidence SHA256
`6271ebef606ebffbf7ac2f0b49e442fa7b92eacd1887e1a0132fdcc4ee6ee4ef`.
The first inspection correctly rejected the public0644 evidence path; unchanged
bytes copied to a private0600 operator input then passed. No guard was bypassed.

Committed artifact/policy/rehearsal/analysis equal the raw or independently
reproduced reports. Baseline client aggregates/histograms/population summaries
and raw hashes reconcile. Re-running pinned32 numeric analysis exactly reproduces
the primary report:180 outer samples/149 strict inner samples. The existing
687.52s actual-image rehearsal, helper32/image990, includes preserved old59023
auth/MFA/sessions/history/fractional retries, ordinary drain/restart, packaged
Práctica, real N12/300000ms outcome, all12 saved terminal outcomes, exact
120000=102000+18000 accounting, owner result/wallet/weekly reads, accepted unchanged
original join replay, numeric analysis and normal scoped cleanup. No second game
or target run was executed by this merger. Both earlier failed rehearsals remain
FAILED; the second preparation cause remains unknown.

Direct Git comparison confirms application/build inputs990→final worker→merge
are equal. Full-covered backend sourcea64295e→image990 changes exactly the six
reviewed rendering files, retaining separate3+51 public checks and the actual
saved-duel browser correction. The source-attributed full result remains
**732/732,90.61%**, original N12 catch-up4.155276s under the unchanged5s caller;
it is not a new full run of every final file. Source-attributed full operators
remain **163/163,1160/1400=82.86%** across seven modules; configure-defaults66% and
verify46% remain inherited gaps, with no Python branch measurement. Fresh client
coverage includes entry `snake/index.ts`67.57% and browser/worker boot/animation
gaps. Separate helper/browser/ExUnit/operator denominators are never combined.

Dependency/tool inputs still exactly equal the original baseline. Inspected
same-day audit evidence reports npm0 known vulnerabilities and Hex no retired or
advisory packages; this merger did not query the feeds again. No dependency or
lockfile changed. Detailed hashes and independent outputs are in
`artifact990-review-summary.json`, `final-packet-check.json`,
`final-admission-independent.json` and `security-final.json` in the private merger
directory.

## Open final-review findings and next action

The coordinator's fresh combined review atb67 reports **0 hard Standards
violations**, one nonblockingP3 geometry-duplication heuristic, and two Spec
findings. **P2:** event→send/matching ACK and visible Canvas draws do not supply
an attributable client-visible response measurement. A fresh ECC worker must add
bounded response/usability evidence locally and carry it into the target run;
no formal FPS/latency budget is introduced. **P1:** required actual twelve-player
staging acceptance is still missing and needs a separate bounded grant after
the local correction/review packet is complete.

The local generator shared a nearly saturated host with the capped application:
69.96/74.20ms mean draw intervals,667/673ms mean ACK RTT,2s p95 bucket,187 update
overruns and8213 skipped snapshot recipients are retained limits. Canvas JS
completion, document/viewport visibility, causal response and physical-device
display latency remain distinct. This local evidence establishes no staging
capacity or complete responsive-play acceptance.

Next: independently review/integrate the approved local response-measurement
correction and repeat its affected proof/checks, then reassess the concrete
target packet and applicable grant. #59/spec46 remain open and the PR remains a
draft. No target acceptance, readiness, final merge or issue closure is claimed.
