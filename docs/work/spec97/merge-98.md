# Ticket 98 independent merge review

Disposition: **accepted for this local baseline prerequisite**. [Approved ticket](../../tickets/backend-alignment/published-bodies/01-gameplay-baseline.md), [worker receipt](issue-98.md), [portable metrics](issue-98-metrics.json), [shared execution record](../spec-97.md). This does not accept a new balance, sustainable capacity or a combined target deployment.

| Revision | Evidence |
| --- | --- |
| Immutable original review/application source | `e3fbde0dcb579cf3cadfff2155c006240542526c`; both actual successful runs identify checkout `f4e5ed3` and no application difference. |
| Integration before review | `e457a53aba77cd416cc92eb8da541f96b7e34a58`, clean `spec/97-backend-alignment`. |
| Reviewed worker | `6c10c0a` baseline tools/evidence, `5f5ed7b` integration refresh, `6241342` replay commands; scoped review correction `db6fdc1d2483c63da89f0f81282e447ce6d3975b`. |
| Local merge | `ffd6ebce97d2e00ad85e760ad984a167a7a7b1e6`, `--no-ff`; no conflicts. |

## Acceptance and provenance

The reviewer read the published ticket, parent specification criteria, project instructions, worker delta, retained private raw receipts and ECC security/verification guidance. All eight ticket criteria have applicable local evidence. The original-source real N12/300-second scene covers actual saved-offer admission, mouse/Space and typed browser input, earned growth, paid Impulso, contact, finite outcomes and exact persisted/HTTP financial readback. The additional real N2/300-second ordinary mouse/Listo growth scene supplies the missing long-geometry observations (34/26 samples); separate 60-second browser-local Práctica exits through the normal control with no competitive/financial traffic or wallet change. Source/release, conditions, environment, viewport/DPR/backing pixels, control policy, actual participant/body/food ranges, failed attempts and generator limits are recorded. Collection windows were 318.193/304.476 real seconds; summed runtime scheduling intervals were 300.118/300.011 seconds. Browser attachment follows game start (first client snapshots at 2348–9643/804–1016 game milliseconds); the 300-second game claim does not imply a full 300-second input trace for every client.

Independent Python reconstruction passed for:

- Both successful raw SHA-256/byte identities and the failed-growth raw identity/diagnostics; source/checkouts, saved contracts, direct browser/environment/finance/error fields and terminal states.
- Scene ranges, geometry-band/sample counts, sparse/crowded counts, representative samples, body-arc ranges, primary/secondary renderer observations, Práctica and curated client/concurrency summaries.
- Every runtime counter delta and all 25 histogram interval counts per run, reconstructed means and p95 bucket differences; exported cumulative maxima remain whole-collector values rather than subtracted maxima.
- All 24 main-table numerical ceilings, using the stated rounding/regression policy, plus Práctica ceilings and overrun/skip fractions. CPU/control/ACK paths use the original `renderer_input_histograms`; local observer CPU is a distinct metric. N2 uses the worst applicable renderer, including its 3.262 ms event→send ceiling from the secondary renderer. The worker receipt now names these exact paths.

The portable packet is bounded at 127673 bytes. Inspection found no credential/token/email/cookie/CSRF/private account, room or match identifiers; owned run UUIDs identify measurement provenance. Private raw receipts/manifests were not copied into Git. No application files under `lib`, `assets`, `config`, `priv`, `mix.exs` or `mix.lock` differ from the immutable source.

## Findings resolved through ECC TDD

Review found two related launcher weaknesses: inherited alternate harness flags could activate the clock/initializer/internal fixture before operator execution, and `.env.dev` could override the selected database/port/cohort after the wrapper's early guard. The narrow correction resolves the existing trusted flat development defaults before validating effective selections, rejects conflicting database/port/UUID and rejects either alternate harness. Existing `bin/e2e-mix`, application/target/TLS/cgroup gates, ordinary runtime timeout and owned manifest/financial/terminal cleanup boundaries remain unchanged.

`node --test test/benchmark/culebreo_local_guard.test.mjs` uses temporary synthetic checkouts and a stub launcher, never the operator's real defaults or database. Actual first RED: three unsafe groups failed while the ordinary group passed; GREEN 4/4 after the target/harness correction. Added cohort-redirection RED: one intended failure/four passed; GREEN 5/5 after the UUID guard. The ordinary success and matching-default paths continue to reach the stub. These are ordinary scoped fix commits, with no extra checkpoint commits.

Documentation also distinguishes observed earned score from submitted body-point counts and names the numerical budget provenance. No tuning constant or saved rule changed.

## Postmerge verification

Executed at merge `ffd6ebc`:

| Check | Actual result |
| --- | --- |
| Node native affected suite/coverage, the eight files in the worker receipt's command | **27/27 PASS**, zero skipped/failed; 47.10 seconds. **95.65% lines /80.85% branches /92.59% functions**. New measurement/policy modules have 100% lines and 85.71/83.33/93.55% branches. |
| `ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted deployment/benchmark/culebreo-growth-verify.exs` | PASS. Mix incidentally rebuilt cached locked Ecto/dependents and emitted dependency deprecation/undefined-function warnings; exit 0, no lock/source change. |
| `bash -n deployment/benchmark/culebreo-local.sh` | PASS. |
| `node --check` for the four new `.mjs` scripts | PASS. |
| `python3 -m json.tool docs/work/spec97/issue-98-metrics.json` | PASS. |
| `git diff e3fbde0dcb579cf3cadfff2155c006240542526c HEAD --exit-code -- lib assets config priv mix.exs mix.lock` | PASS, empty application diff. |
| `git diff e457a53 HEAD --check` and scoped security/diff review | PASS. |
| Target acceptance | Local baseline accepted from the retained original-source actual runs; combined staging/physical acceptance NOT PERFORMED and intentionally deferred. |

The Node denominator excludes the CLI orchestration, Bash wrapper and read-only Elixir financial verifier. Actual browser/runtime/readback runs exercise the CLI/verifier; synthetic subprocess tests exercise the Bash guards. No coverage percentage is invented for those files. Imported unchanged parsers retain their existing uncovered branches. Owned application/assets build and actual browser/runtime/financial evidence are retained from the worker's baseline setup; no global backend rerun was needed for this tools/evidence merge, and ticket 99's isolated coverage run was left intact. No expensive actual scene was repeated during this review.

## Retained limits and next frontier

N12 is overloaded on this shared local generator: 83.465% overruns and 5.804% skipped recipients. Five initial failed requests remain unattributed; ten followup HTTP 202→abort fetches remain unexpected because the reused sanitizer does not identify owned HTTP paths. These are recorded failures, not a zero-failure or durability pass. The measured 8–37 body-point and up-to-277-food envelope, 34/26 long samples and observed sparse/crowded scenes establish this bounded baseline, not maximum-body/capacity coverage. General accepted-state→draw, GPU/physical presentation and one-way latency remain unavailable. Práctica natural 300-second completion was not measured. Historical clock-accelerated/N12/Opera evidence retains its own attribution.

The local prerequisite for tickets **104, 105 and 106 is available**. Experiments must keep these fixed budgets, compare matched original/candidate profiles, retain failures and extend original-source ordinary workloads before claiming an expanded resource envelope. Start with the approved 1 point/500 ms Impulso experiment; no final balance is preaccepted. Coordinator publication/review and remaining ticket integration are next. All issues stay open; no push, GitHub write, SMTP, credential reset, staging/production action or final target-branch merge occurred here.
