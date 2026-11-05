# Ticket #79 — independent merger receipt

Reviewed on 2026-11-05 in clean isolated worktree `/tmp/jm-spec76-merge-79`, branch `worker/spec76-merge-79`, against the approved [ranking/payment ticket](../../tickets/culebreo-reference-and-tuning/03-ranking-and-payments.md), [specification](../../specs/culebreo-reference-and-tuning.md) and its 12-criterion [task receipt](issue-79.md). The immutable review baseline remains `main` at `37b79f005547bb4852176cfb1f9a0a2ffeb03d07`; merger startup/current integration was `6f889e8f408e9873641f2ddb321b8d2e05d43704`.

## Differential review and integration

Candidate `bcbc4ef59b1d2e54b8cb949a573360cf609cfa0e` changes only its task receipt and two sentences in the [guide](../../architecture/culebreo-tuning-guidelines.md): the public list and X/Y share game/scope, period, eligibility, accounting source and cutoff; future delivered-Bs totals state their own delivery period and freshness. The current integration's #78 access clarification is preserved. `git merge --no-ff` produced `f8565126dd8938273e0ca252ef0a587164d34dc0` without conflicts; both the candidate and current integration are ancestors.

Independent review found no correctness, regression, acceptance or scope blocker. All signed eligible results precede the positive public filter; Y retains every eligible account once, including zero/loss totals and accounts outside visible leaders. Premio-minus-Entrada already includes the house commission, while principal withdrawals do not establish game profit. Glossary, discussion, brief, settlement/query and simulation adapter prior art agree. Current daily/global simulation behavior remains distinct from future ranking policy. Mock completion cannot establish real Bs paid; future totals require actual delivered amounts, provenance, separate reporting dates and honest pending/error/correction treatment. Costs, privacy and cash activation remain deferred.

## Actual checks

ECC `verification-loop` was applied at the approved direct-documentation seam after merging:

- `python3 /tmp/jm-spec76-validate.py /tmp/jm-spec76-merge-79`: PASS for package links/fragments, formatting/fences, observation JSON, 90 stories, 44 criteria, four publication edges, approved ticket hashes and documentation-only scope against the pinned baseline.
- Inspected the temporary #79 helper before execution; it only reads local artifacts/snapshot and reports results. `python3 /tmp/jm-spec76-issue79-verify.py /tmp/jm-spec76-merge-79`: PASS for 8 documents and 114 local links/fragments, formatting, source hash `506623fb4f9679e722938d376055b9453bcd643105f307b49d96c49499ad7f67`, and the saved issue identity/OPEN/root-dependency snapshot. This did not make a new live GitHub query.
- Independent direct recalculation of actual A–D guide rows: A `+10`, B `+50`, C `−10`, D `0`; public order B then A; X/Y `2/4`; E has no eligible settled result. Prize `98` minus entry `100` is `−2`; no game results give game net `0`; a requested `100` with delivered `95` supports `95` delivered. A separate target/heading pass resolved all 63 local links/fragments in the two candidate files.
- `git diff --check` and candidate/integration ancestry checks: PASS. The task differential is limited to the guide and task receipt; this merger adds only this review receipt. Package and whitespace checks were repeated with this receipt present.

RED/GREEN/refactor, coverage, application build/type/lint/tests and target acceptance are **N/A** for this documentation-only merge. Existing tests were read as prior art, not rerun to prove future behavior. No prose tests, framework, application changes, operational payment evidence or device/performance acceptance were added or claimed. The coordinator owns the shared execution record, combined review, tracker and PR updates; final target merge, release and deployment remain ungranted.
