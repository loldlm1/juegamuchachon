# Ticket #69 — results and rankings evidence

Status: local implementation, source reconciliation and required focused verification complete; ready for independent integration review. The coordinator owns independent integration, shared GitHub and full-specification acceptance. No main merge, issue closure, release or deployment is claimed.

Scope: [approved ticket](../../tickets/visual-identity-package/05-results-and-rankings.md), [specification](../../specs/visual-identity-package.md) and [execution record](../spec-64.md). Worker `worker/spec64-69-results`, worktree `tmp/agent-worktrees/spec64-69-results`, starting integration `64b53be`. Original review baseline remains immutable `main@5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. The owner explicitly selected implement-spec; routine task commits/local merges are authorized, extra ECC checkpoint commits were not opted in. Root alone updates shared GitHub.

## Implementation and source meaning

[results.html](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/results.html), [ranking.html](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/ranking.html), [results.css](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/results.css) and [results.js](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/results.js) reuse the accepted identity, font, mascot and marks unchanged. No new graphic/variant or export is needed. The catalog Ranking action reaches the actual local master, retaining account/practice/room behavior. Canonical guide/copy/state/README/asset records have labeled #69 extensions. Competition now uses native `results.html?state=pending` links from its ended dialog/menu/context. The link explicitly opens a later synthetic moment with a saved result still pending settlement; clock closure and consultation do not establish or settle it. Settled/review/refund examples remain independent reviewer states. No application, backend, dependency, CI, account, balance or financial rule changes are included.

Source review: `lib/juegamuchachon/games/snake_adaptive_profile.ex` allocation/distribution, `snake_steering_profile.ex` unchanged financial delegates, `settlements.ex` once-only receipt and own-result authorization, `recovery.ex` full interruption refund, `rankings.ex`, `Money`, `match_result_live.ex`, `ranking_live.ex`, glossary and ADR0005/0008/0010/0011. The static fixture is not real authentication or permission. Unverified signed-in users may browse/practice, while competition/financial access follows ADR0008. A failed display query does not prove a failed financial operation.

Results distinguish exact entrada, premio, beneficio neto and refund. Positive/zero/loss have symbols, signed figures and words. Partial recovery is not profit or an interruption refund. Pending/review show unconfirmed amounts; consultation retains pending and cannot fake settlement. Full interruption refund has entry restored, prize not applicable, neutral zero net and no commission. Source `Recovery` records prize0/net0/refund=entry; the display says no prize rather than implying an award. A valid saved outcome is preserved for once-only settlement instead of also refunding; unfinished interrupted partial matches do not resume.

Ranking shows ten top rows, tied places1,2,2,4, and the synthetic viewer at12 outside the top ten. It uses settled accumulated net, excluding recargas/retiros/practice and refunded gains, never balance/gross awards. The daily fixed fixture is05/11/2026, weekly02/11/2026–08/11/2026; America/Caracas, Monday start, match finished-at period after settlement. The own position becomes an explicit no-settled-matches explanation for an empty period. Data loading/error/unavailable/empty/partial/recovered states are separate from financial outcomes. Long prose explains existing meaning without inventing terms or repeated consent.

## Arithmetic proof

Actual standalone source evaluation, without Phoenix or PostgreSQL:

```sh
elixir -r lib/juegamuchachon/games/snake_adaptive_profile.ex -e 'alias Juegamuchachon.Games.SnakeAdaptiveProfile, as: P; IO.inspect(P.quote(%{entry_minor: 10000, fee_basis_points: 0, max_players: 2}), label: "allowed_zero_fee_offer"); for {fee,n} <- [{1500,4},{0,2}], do: IO.inspect({fee,n,P.schedule(%{"entry_minor" => 10000,"fee_basis_points" => fee,"precision_minor" => 100},n)})'
```

Actual outputs: zero-fee quote `{:ok,...entry_minor10000,fee_basis_points0,max_players2}`; four-person15% `[12200,9800,7500,4500]` minor units; two-person0% `[14100,5900]`. The focused load emits expected warnings for uninvoked profile methods whose modules were not loaded. It exits0 and is a direct source evaluation, not an application test.

- Four entradas100 = bote400; commission60, prize pool340; prizes122/98/75/45 sum340; net22/−2/−25/−55.
- Second/third tie pools98+75=173 and divides into86.50 each; places1,2,2,4; tied net−13.50. Commission remains60 once.
- Independent valid zero-fee two-person tie shares both occupied awards141+59=200; each receives100, net0. This is explicitly a different preserved offer, not an impossible zero outcome under the15% four-person schedule.
- Refund restores each100 in full (400 total), no prize or commission, net0; it is not counted as a gain.

Long figures also use actual allowed source evaluation:

```sh
elixir -r lib/juegamuchachon/games/snake_adaptive_profile.ex -e 'alias Juegamuchachon.Games.SnakeAdaptiveProfile, as: P; IO.inspect(P.quote(%{entry_minor: 750000000000, fee_basis_points: 1500, max_players: 4}), label: "long_offer"); IO.inspect(P.schedule(%{"entry_minor"=>750000000000,"fee_basis_points"=>1500,"precision_minor"=>100},4), label: "long_schedule")'
```

`quote` returnsok; schedule is `[915000000000,734567901200,562932098800,337500000000]` minor units. Entrada7,500,000,000 chapitas; bote30,000,000,000; commission4,500,000,000; pool25,500,000,000. These are exact awards, not proportional scaling of the small rounded schedule. Long second/third tie shares12,975,000,000 into6,487,500,000 each. All fixture arithmetic/display uses BigInt integer hundredths, avoiding floating point and preserving the source's arbitrary-integer ranking totals. Ranking period totals can include multiple settled matches; for example220 =10 positive22 results. The remaining source-valid net amounts are repeats of−2/−25/−55 or the zero-fee tie; weekly totals can include additional valid results.

## TDD and local verification

`ecc:tdd-workflow` is the sole cycle, explicitly replacing implement-spec's delegated Matt TDD. Focused installed ECC e2e/accessibility/security/verification guidance is applied. Actual detector resolves npm from manifest/lock; existing locked Playwright1.64.1 and Chromium are reused via an ignored node_modules symlink, with no installation.

Intended RED, actually executed:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4195 npm run test:e2e -- test/e2e/identity_results.spec.ts --project=chromium -g 'catalog Ranking' --timeout=15000 --output=tmp/spec64-69-red
```

1 failed: valid catalog loaded, existing Ranking clicked, expected `Ranking de ganancias` heading absent because the old action showed its placeholder dialog. Test6.7s, invocation15.1588s. This is missing navigation behavior, not a broken server/dependency setup. The finite detached launcher stopped only its own Python4195 child afterward. Extra RED/GREEN checkpoint commits were not requested; this evidence is preserved in the ordinary scoped delivery commit.

The suite requires both `IDENTITY_REVIEW=1` and `BASE_URL`; without the flag it skips, and enabled without BASE_URL throws before application startup. It exercises receipt arithmetic/meaning, tie/zero, pending/review/refund, each data state and recovery, daily/weekly/own/empty ranking, five long-content layouts, keyboard/focus/touch, contrast, local-only GET behavior and measured V8 coverage. Browser assertions and screenshot observations are recorded separately below.

First complete GREEN after correcting semantic select locators and the catalog detail-view wait:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4195 IDENTITY_RESULTS_EVIDENCE_DIR=design/identity/evidence/results IDENTITY_EVIDENCE_DIR=tmp/spec64-69-catalog-regression npm run test:e2e -- test/e2e/identity_results.spec.ts test/e2e/identity_catalog.spec.ts --project=chromium --timeout=30000 --output=tmp/spec64-69-green2
```

24 passed, zero failed/skipped;125.6522s elapsed, start2026-11-05T16:05:20.716488Z. An earlier stopped broad attempt had11 passing cases and harness timeouts from exact nested-label selection and a preexisting catalog hashchange race; it is not feature RED or complete evidence. Semantic combobox roles fixed the new select selectors. The catalog coverage wait now explicitly requires the detail h1, rather than also accepting the existing catalog h3.

The initial coverage output47/57 ranges82.46%,14/17 functions82.35% represented the final ranking compilation only: same-URL navigation replaced the earlier receipt record. It is not claimed as combined shared-script coverage. The final measurement uses separate receipt/ranking sessions and unions identical source offsets, retaining both raw records.

Actual320px screenshot inspection then found a split final decimal digit in the long summary. A new focused RED ran `identity_results.spec.ts -g 'at 320x812' --timeout=30000 --output=tmp/spec64-69-readability-red`:1 failed,8.0779s invocation; measured2.01058 text lines versus required<1.1. The large figure size and narrow standings were refined without changing financial amounts. Final affected GREEN and integration reconciliation are recorded below.

## Final integration and verification

Merged accepted integration batch `7121d51d0c47e87cee1f2d28717d3cb3312a33b1` at worker merge `c628063`, preserving all #68/#72/#73 canonical sections, 39 exact asset records and their actual per-asset approval fields. [Independent batch evidence](merge-68-72-73.md) remains separate. Merged latest integration metadata `14554a7f3ee88272cc380c7396e861416f29b427` at `dc475ff`; its only change was the shared execution record, so the source checks were unaffected. The worker never edited that shared record.

A focused integration RED ran `identity_results.spec.ts -g 'competition end opens' --timeout=30000 --output=tmp/spec64-69-competition-red`: one intended failure, 14.5787s invocation; the old link retained `competition.html`. Native anchors now open the real pending receipt and the old scroll interceptor/provisional promise are removed. Existing competition journey assertions now check the actual pending receipt; its separate coverage session dismisses the ended panel and stays in the competition document.

Final integrated affected GREEN:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4195 IDENTITY_RESULTS_EVIDENCE_DIR=design/identity/evidence/results IDENTITY_EVIDENCE_DIR=tmp/spec64-69-final-catalog IDENTITY_COMPETITION_EVIDENCE_DIR=tmp/spec64-69-final-competition npm run test:e2e -- test/e2e/identity_results.spec.ts test/e2e/identity_catalog.spec.ts test/e2e/identity_competition.spec.ts --project=chromium --grep 'identity_results|catalog navigation presents|catalog demonstrations|competition keeps connection|competitive local controls' --timeout=30000 --output=tmp/spec64-69-final
```

**18 passed, zero failed/skipped**, 87.9692s elapsed; start 2026-11-05T16:24:52.890754Z. This comprises all 14 result/ranking cases plus the two affected catalog and two competition journey/coverage cases. Node v24.16.0, npm 11.13.0, locked Playwright 1.64.1, Chromium 156.0.8078.4. Per-test 60s budgets apply only to multi-viewport/screenshot and multi-state coverage journeys; assertions were retained.

A further actual screenshot inspection found the narrow ranking's largest amount could split its final decimal digit. The focused 320px numeric-text-range RED failed as intended, 10.8102s invocation. Ranking rows now reuse the narrow labeled-row master rather than shrink financial text. The final refinement reran all result/ranking journeys:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4195 IDENTITY_RESULTS_EVIDENCE_DIR=design/identity/evidence/results npm run test:e2e -- test/e2e/identity_results.spec.ts --project=chromium --timeout=30000 --output=tmp/spec64-69-ranking-green
```

**14 passed, zero failed/skipped**, 57.1911s elapsed; start 2026-11-05T16:30:50.890915Z. Both the complete long receipt net and every displayed ranking amount now retain their hundredths on one line at all five measured widths. [Machine-readable validation](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/results/validation.json) retains the commands/timing and REDs; the first complete 24-case run remains separately retained in [initial validation](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/results/initial-validation.json). Each finite launcher owns its loopback server, stops exactly that child and exits; port4195 was confirmed closed after final work. Root4174/lab4193 and the owner's Opera were untouched.

| Guarantee | Test/evidence | Result |
| --- | --- | --- |
| Catalog → ranking and competition end → explicitly later pending receipt | `identity_results.spec.ts`, affected catalog/competition journeys | PASS; consultation retains unconfirmed prize/net. |
| Entrada/premio/net, positive prize with loss, occupied tie awards and valid zero-fee tie | Receipt arithmetic/tie/zero journeys | PASS; exact source-derived integer hundredths. |
| Pending/review/refund, no settled standings or fabricated financial resolution | Financial-state journey | PASS; full refund is distinct, neutral net0/no commission. |
| Data loading/error/unavailable/empty/partial/recovered plus next actions | Both data masters | PASS; display recovery never settles a result. |
| Daily/weekly Caracas periods, shared positions, ten first rows, own12 and empty own period | Ranking journey | PASS; settled net rather than balance/gross awards. |
| 320×812,375×812,390×844,844×390,1280×800; long names, exact large amounts and prose | Five layout journeys; 18 retained screenshots | PASS; no horizontal/cell overflow, 44px controls, intact financial figures. |
| Keyboard skip/main, native disclosure, logical focus/recovery, touch period selection, status association and non-color meaning | Keyboard/touch/state journey | PASS. |
| Local assets/font, same-origin GET-only requests and zero HTTP/request/browser errors | Local-effects journey and scoped source review | PASS; no persistence/credentials/API machinery. |
| Normal opt-out / missing BASE_URL | Actual guard commands | `IDENTITY_REVIEW=0 BASE_URL=...` →14 skipped, exit0; enabled missing BASE_URL with `--list` →explicit guard failure, exit1 before app/browser launch. |

Final [shared-script coverage](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/results/coverage.json): **140/154 observed unique V8 function/block offsets, 90.91%; 18/18 functions, 100%**. Separate receipt/ranking sessions retain both raw records and assert source equality before matching offsets. This is not line, branch or byte coverage. The 14 zero-counter observed offsets include each compiled document's inactive counterpart (some differently bounded ranges overlap code exercised by the other document); they are conservatively retained rather than mislabeled as precise logical branch gaps. The valid initial-state query branch is exercised in the ordinary tied/pending journeys rather than this coverage session's invalid-query fallback. CSS/prose/fonts/art have no manufactured percentage. The earlier ranking-only82.46% record is explicitly historical, not combined coverage.

Affected existing-script coverage: [catalog](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/results/catalog-regression-coverage.json) 61/72 ranges84.72%,20/21 functions; future-route branches are covered by the accepted #72 batch, while cross-document Ranking is covered by its journey. [Competition](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/results/competition-regression-coverage.json) 55/58 ranges94.83%,19/19 functions. The new executable specimen and affected scripts meet the80% target.

## Actual rendered observations and scoped review

Inspected actual final captures include the [320px result receipt](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/results/results-long-320x812.png), [320px ranking](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/results/ranking-long-320x812.png), [375px ranking](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/results/ranking-long-375x812.png), [390px pending receipt](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/results/receipt-pending-390x844.png), [844px landscape receipt](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/results/results-long-844x390.png), [1280px receipt](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/results/results-long-1280x800.png) and [empty weekly ranking](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/results/ranking-empty-1280.png). The narrow paired rows make long amounts readable, the summary no longer isolates a decimal digit, and long names/prose wrap into intended vertical scrolling. Desktop/landscape retain readable table columns and separated pot/own-result regions. Empty period and empty own position remain visible together. Pending and refund wording/figures remain clearly distinct. Resetting screenshot scroll removes an earlier fixed skip-link capture artifact; these final captures show the intended hidden unfocused skip link. These are actual image observations, separate from browser geometry assertions.

The 46 measured text pairs range from8.59:1 to18.22:1. Keyboard focus measured15.26:1 and the control border3.31:1; raw status/contrast records are retained beside captures. Signed values, explicit benefit/loss/zero words, tie positions and pending/refund symbols preserve meaning independently of color. The unchanged mascot/marks preserve their accepted proportions; no new artwork is claimed.

Applicable ECC verification: all three changed executable scripts pass `node --check`; Playwright transpilation/execution and `git diff --check` pass. There is no standalone build/type/lint script for this bundle, so nonexistent scripts and unrelated application/database tests were not invented. [Static verification](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/results/static-verification.json) confirms all39 inventory sizes/hashes and source/approval records are unchanged from integrated assets, and every local resource/link in the changed HTML resolves. Scoped review found no fetch/write/storage/credential/payment integration, no arbitrary HTML injection (displayed data uses `textContent`), and allowlisted synthetic query states only. No secret material was accessed or recorded. Source arithmetic, preserved account/financial boundaries and all approved ticket criteria were reviewed; independent merger review is the next gate.

## Limits and next action

The specimen is a local design demonstration, not a working game/financial client. Chromium layouts do not establish Opera or physical-device behavior, live financial authorization/settlement, server timing or whole-package acceptance. Account/chapita utilities belong to later selected tickets; bounded explanations preserve access meaning without dead links. No terms policy or new mechanics is introduced. Local target acceptance is not applicable; actual Opera/physical-device and whole-package acceptance remain separate. Next action: independently review/integrate this scoped worker on the existing specification branch/PR, then continue the remaining selected tickets. No final merge/release/deployment authorization is inferred.
